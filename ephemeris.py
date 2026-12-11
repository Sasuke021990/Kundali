"""All astronomy for the engine, built on Skyfield and JPL DE440s.

Instants are Julian days in UT. The kernel is read from ``data/de440s.bsp``;
nothing here downloads it.
"""

from __future__ import annotations

from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from contextvars import ContextVar
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from math import asin, atan2, cos, degrees, radians, sin, tan
from pathlib import Path

import numpy as np
from skyfield import almanac
from skyfield.api import load, load_file, wgs84
from skyfield.framelib import ICRS_to_J2000
from skyfield.functions import mxm, rot_x
from skyfield.nutationlib import iau2000a_radians, mean_obliquity
from skyfield.precessionlib import compute_precession

EPHEMERIS_PATH = Path(__file__).resolve().parent / "data" / "de440s.bsp"

FIRST_DATE = date(1850, 1, 1)
LAST_DATE = date(2149, 12, 31)

_J2000_JD = 2451545.0
_J2000 = datetime(2000, 1, 1, 12, tzinfo=timezone.utc)
_FIRST_JD = 2396758.5  # 1850-01-01
_LAST_JD = 2506331.5  # 2150-01-01
# The last local date ends, and its next sunrise falls, shortly into 2150 UT.
# The ephemeris file itself reaches three weeks further.
_END_MARGIN_DAYS = 2.0

# Lahiri ayanamsa at J2000, in degrees. This one value fixes the sidereal zero
# point; every other date follows from precession.
AYANAMSA_J2000 = 23.857092353708822

# Krishnamurti (KP) ayanamsa, for the KP module only: 22.363889 degrees at
# JD 2415020.0, carried along the same precession curve as Lahiri.
KP_ANCHOR_JD = 2415020.0
KP_ANCHOR_AYANAMSA = 22.363889

_TARGETS = {
    "Sun": "sun",
    "Moon": "moon",
    "Mars": "mars barycenter",
    "Mercury": "mercury",
    "Jupiter": "jupiter barycenter",
    "Venus": "venus",
    "Saturn": "saturn barycenter",
}
BODIES = (*_TARGETS, "Rahu")  # Rahu is the mean lunar node
_SPEED_STEP_DAYS = 0.01
_SUN_BLOCK_DAYS = 30

# Positions computed ahead for the current request, keyed by (instant, body).
_PREPARED: ContextVar[dict[tuple[float, str], tuple[float, float]]] = ContextVar(
    "prepared_positions", default={}
)


class EphemerisError(ValueError):
    """An astronomical value could not be produced."""


class PlacidusUndefined(EphemerisError):
    """Placidus has no cusps here: a cusp that never rises, or never settles."""


class EphemerisUnavailableError(RuntimeError):
    """The ephemeris file is not installed. A server fault, never bad input."""


class NoSunEventError(EphemerisError):
    """The Sun did not rise or set within the searched window."""


@lru_cache(maxsize=1)
def _load():
    if not EPHEMERIS_PATH.is_file():
        raise EphemerisUnavailableError(
            f"Ephemeris file {EPHEMERIS_PATH} is missing. "
            "Run scripts/fetch_ephemeris.py to install it."
        )
    return load.timescale(), load_file(str(EPHEMERIS_PATH))


def _check_range(jd_ut: float) -> None:
    if not _FIRST_JD <= jd_ut <= _LAST_JD + _END_MARGIN_DAYS:
        try:
            moment = f"{datetime_from_julian_day(jd_ut):%Y-%m-%d %H:%M} UTC"
        except OverflowError:
            moment = "That moment"
        raise EphemerisError(
            f"{moment} is outside the supported ephemeris range, {FIRST_DATE} to "
            f"{LAST_DATE}. The range is counted in UTC, so near either end the "
            "local date can differ by a day."
        )


def julian_day(moment: datetime) -> float:
    """Return the Julian day of a timezone-aware datetime."""
    if moment.utcoffset() is None:
        raise EphemerisError("A timezone-aware datetime is required.")
    return _J2000_JD + (moment - _J2000) / timedelta(days=1)


def datetime_from_julian_day(jd_ut: float) -> datetime:
    """Return the UTC datetime of a Julian day."""
    return _J2000 + timedelta(days=jd_ut - _J2000_JD)


def lahiri_ayanamsa(jd_ut: float) -> float:
    """Return the Lahiri ayanamsa in degrees."""
    _check_range(jd_ut)
    return _ayanamsa(_centuries(jd_ut))


def kp_ayanamsa(jd_ut: float) -> float:
    """Return the Krishnamurti (KP) ayanamsa in degrees."""
    _check_range(jd_ut)
    at_j2000 = KP_ANCHOR_AYANAMSA - _precession_degrees(_centuries(KP_ANCHOR_JD))
    return at_j2000 + _precession_degrees(_centuries(jd_ut))


def _centuries(jd_ut: float) -> float:
    """TT centuries from J2000."""
    timescale, _kernel = _load()
    return (float(timescale.ut1_jd(jd_ut).tt) - _J2000_JD) / 36525.0


def _precession_degrees(centuries):
    """IAU 2006 general precession in longitude, in degrees from J2000."""
    arcseconds = (
        5028.796195 * centuries
        + 1.1054348 * centuries**2
        + 0.00007964 * centuries**3
    )
    return arcseconds / 3600.0


def _ayanamsa(centuries):
    """Lahiri ayanamsa for a number, or an array, of TT centuries."""
    return AYANAMSA_J2000 + _precession_degrees(centuries)


def _mean_node(centuries):
    """Mean lunar node (Meeus, Astronomical Algorithms, chapter 47)."""
    return (
        125.0445479
        - 1934.1362891 * centuries
        + 0.0020754 * centuries**2
        + centuries**3 / 467441.0
        - centuries**4 / 60616000.0
    )


class _MeanEclipticOfDate:
    """Ecliptic of date, measured from the mean equinox.

    Sidereal longitudes exclude nutation, so computing in this frame avoids
    evaluating it at all.
    """

    @staticmethod
    def rotation_at(moment):
        obliquity = np.radians(mean_obliquity(moment.tdb) / 3600.0)
        return mxm(rot_x(-obliquity), mxm(compute_precession(moment.tdb), ICRS_to_J2000))


def _sidereal(jd_uts: Sequence[float], bodies: Sequence[str], *, with_speed: bool = True):
    """Longitude and speed arrays for several instants at once.

    One array call costs little more than one instant, so everything that can
    be asked for together is. Without ``with_speed`` the speed is ``None`` and
    only the instants themselves are computed.
    """
    instants = np.asarray(jd_uts, dtype=float)
    if with_speed:
        samples = np.concatenate(
            [instants, instants - _SPEED_STEP_DAYS, instants + _SPEED_STEP_DAYS]
        )
    else:
        samples = instants
    timescale, kernel = _load()
    moment = timescale.ut1_jd(samples)
    centuries = (moment.tt - _J2000_JD) / 36525.0
    ayanamsa = _ayanamsa(centuries)
    earth = kernel["earth"].at(moment) if any(body != "Rahu" for body in bodies) else None

    results = {}
    for body in bodies:
        if body == "Rahu":
            longitude = _mean_node(centuries)
        else:
            apparent = earth.observe(kernel[_TARGETS[body]]).apparent()
            longitude = apparent.frame_latlon(_MeanEclipticOfDate)[1].degrees
        sidereal = (longitude - ayanamsa) % 360.0
        if not with_speed:
            results[body] = (sidereal, None)
            continue
        now, before, after = np.split(sidereal, 3)
        moved = (after - before + 180.0) % 360.0 - 180.0
        results[body] = (now, moved / (2.0 * _SPEED_STEP_DAYS))
    return results


@contextmanager
def positions_prepared(jd_uts: Sequence[float]) -> Iterator[None]:
    """Compute every body at many instants in one pass, for this request only.

    Inside the block ``sidereal_position`` answers these instants from the
    batch. Any other instant is computed as usual.
    """
    instants = [jd for jd in jd_uts if _FIRST_JD <= jd <= _LAST_JD + _END_MARGIN_DAYS]
    table: dict[tuple[float, str], tuple[float, float]] = {}
    if instants:
        for body, (longitudes, speeds) in _sidereal(instants, BODIES).items():
            for jd, longitude, speed in zip(instants, longitudes.tolist(), speeds.tolist()):
                table[(jd, body)] = (longitude, speed)
    token = _PREPARED.set(table)
    try:
        yield
    finally:
        _PREPARED.reset(token)


def _polar_circle_degrees(obliquity: float) -> float:
    """The latitude, north or south, where the polar circle lies."""
    return 90.0 - degrees(obliquity)


def _ascendant_degrees(ramc: float, latitude: float, obliquity: float) -> float:
    """The tropical ascendant of the moment, in degrees, from the RAMC in radians."""
    ascendant = degrees(
        atan2(
            cos(ramc),
            -(sin(ramc) * cos(obliquity) + tan(radians(latitude)) * sin(obliquity)),
        )
    )
    # Inside the polar circle the formula can return the descending point, so
    # keep the ascendant ahead of the midheaven.
    if abs(latitude) >= _polar_circle_degrees(obliquity):
        midheaven = degrees(atan2(sin(ramc), cos(ramc) * cos(obliquity)))
        if (ascendant - midheaven + 180.0) % 360.0 - 180.0 < 0.0:
            ascendant += 180.0
    return ascendant


def sidereal_ascendant(jd_ut: float, latitude: float, longitude: float) -> float:
    """Return the sidereal longitude of the ascendant."""
    _check_range(jd_ut)
    timescale, _kernel = _load()
    moment = timescale.ut1_jd(jd_ut)
    nutation, obliquity_nutation = iau2000a_radians(moment)
    obliquity = radians(mean_obliquity(moment.tdb) / 3600.0) + obliquity_nutation
    ramc = radians(moment.gast * 15.0 + longitude)
    ascendant = _ascendant_degrees(ramc, latitude, obliquity)
    return (ascendant - degrees(nutation) - _ayanamsa(_centuries(jd_ut))) % 360.0


# Placidus, the house system KP uses. Cusps 11, 12, 2 and 3 each cut their own
# semi-arc into three, so each one has to be found by iteration: the share of
# the arc depends on the declination of the point the share leads to.
# The share is of the semi-diurnal arc for 11 and 12, of the semi-nocturnal arc
# for 2 and 3, written here as a base angle plus a share of the diurnal arc.
_PLACIDUS_SHARES = ((11, 0.0, 1.0 / 3.0), (12, 0.0, 2.0 / 3.0), (2, 60.0, 2.0 / 3.0), (3, 120.0, 1.0 / 3.0))
_PLACIDUS_ROUNDS = 200
_PLACIDUS_SETTLED = 1e-9


def _ecliptic_longitude(right_ascension: float, obliquity: float) -> float:
    """The ecliptic longitude, in radians, of a point of the ecliptic."""
    return atan2(sin(right_ascension), cos(right_ascension) * cos(obliquity))


def _placidus_cusp(
    ramc: float, latitude: float, obliquity: float, number: int, base: float, share: float
) -> float:
    """One intermediate Placidus cusp, in tropical degrees."""
    semi_arc = 90.0
    for _ in range(_PLACIDUS_ROUNDS):
        longitude = _ecliptic_longitude(radians(ramc + base + share * semi_arc), obliquity)
        declination = asin(sin(obliquity) * sin(longitude))
        rise = tan(radians(latitude)) * tan(declination)
        if abs(rise) > 1.0:
            raise PlacidusUndefined(
                f"house {number} neither rises nor sets at latitude {latitude}"
            )
        settled = 90.0 + degrees(asin(rise))
        if abs(settled - semi_arc) < _PLACIDUS_SETTLED:
            longitude = _ecliptic_longitude(radians(ramc + base + share * settled), obliquity)
            return degrees(longitude) % 360.0
        semi_arc = settled
    raise PlacidusUndefined(f"house {number} has not settled at latitude {latitude}")


def placidus_cusps(
    jd_ut: float, latitude: float, longitude: float, ayanamsa: float
) -> tuple[float, ...]:
    """The twelve Placidus house cusps, sidereal, houses 1 to 12 in order.

    `ayanamsa` is the one to subtract, so the caller chooses which sidereal
    zodiac the cusps are measured in.
    """
    _check_range(jd_ut)
    timescale, _kernel = _load()
    moment = timescale.ut1_jd(jd_ut)
    nutation, obliquity_nutation = iau2000a_radians(moment)
    obliquity = radians(mean_obliquity(moment.tdb) / 3600.0) + obliquity_nutation
    # Inside the polar circle a house cusp can fail to rise at all, and
    # Placidus has no houses there. Some cusps of some such births do rise, so
    # the place is refused on its latitude, not one cusp at a time.
    if abs(latitude) >= _polar_circle_degrees(obliquity):
        raise PlacidusUndefined(
            f"Placidus has no houses at latitude {latitude}, inside the polar circle."
        )
    ramc = (moment.gast * 15.0 + longitude) % 360.0
    radian_ramc = radians(ramc)

    tropical = {
        1: _ascendant_degrees(radian_ramc, latitude, obliquity) % 360.0,
        10: degrees(_ecliptic_longitude(radian_ramc, obliquity)) % 360.0,
    }
    for number, base, share in _PLACIDUS_SHARES:
        tropical[number] = _placidus_cusp(ramc, latitude, obliquity, number, base, share)
    for number in (1, 2, 3, 10, 11, 12):
        opposite = number + 6 if number < 7 else number - 6
        tropical[opposite] = (tropical[number] + 180.0) % 360.0

    behind = degrees(nutation) + ayanamsa
    return tuple((tropical[number] - behind) % 360.0 for number in range(1, 13))


@lru_cache(maxsize=2048)
def _sun_events(
    block: int,
    kind: str,
    latitude: float,
    longitude: float,
    elevation_m: float,
) -> tuple[float, ...]:
    """Julian days of every rise, or every set, in one 30-day block.

    Searching a month costs about what searching two days does, and neighbouring
    requests for the same place share the result.
    """
    first = float(block * _SUN_BLOCK_DAYS)
    last = first + _SUN_BLOCK_DAYS
    # Search a day beyond each edge, without leaving the ephemeris file.
    low = max(first - 1.0, _FIRST_JD - 1.0)
    high = min(last + 1.0, _LAST_JD + _END_MARGIN_DAYS + 3.0)
    if low >= high:
        return ()

    timescale, kernel = _load()
    observer = kernel["earth"] + wgs84.latlon(latitude, longitude, elevation_m=elevation_m)
    middle = timescale.ut1_jd((low + high) / 2.0)
    pressure = 1013.25 * (1.0 - 0.0065 * elevation_m / 288.0) ** 5.255
    # Horizon refraction in degrees. The textbook value is 0.5667 (34'), but the
    # engine this replaced assumed 0 C air, which refracts more. 0.612 keeps
    # published sunrise and sunset times where they were.
    refraction = 0.612 * pressure / 1013.25
    semidiameter = 0.26656 / observer.at(middle).observe(kernel["sun"]).distance().au

    search = almanac.find_risings if kind == "rise" else almanac.find_settings
    times, crossed = search(
        observer,
        kernel["sun"],
        timescale.ut1_jd(low),
        timescale.ut1_jd(high),
        horizon_degrees=-(refraction + float(semidiameter)),
    )
    return tuple(
        float(jd)
        for jd, is_crossing in zip(times.ut1, crossed)
        # False marks a transit where the Sun never crossed the horizon.
        if is_crossing and first - 1e-4 <= jd < last + 1e-4
    )


def sun_event(
    after: datetime,
    kind: str,
    latitude: float,
    longitude: float,
    elevation_m: float,
) -> datetime:
    """Return the first sunrise or sunset in the 48 hours after ``after``.

    This is the apparent upper limb seen from the observer's position, with
    refraction scaled by the air pressure expected at that elevation.
    """
    if kind not in ("rise", "set"):
        raise EphemerisError(f"Sun event must be 'rise' or 'set', not {kind!r}.")
    # Covers every land surface. Far outside it the pressure formula breaks down.
    if not -500.0 <= elevation_m <= 9000.0:
        raise EphemerisError(f"Elevation must be from -500 to 9000 metres, not {elevation_m}.")
    start_jd = julian_day(after)
    _check_range(start_jd)

    block = int(start_jd // _SUN_BLOCK_DAYS)
    for index in (block, block + 1):  # 48 hours cross at most one block edge
        for jd in _sun_events(index, kind, latitude, longitude, elevation_m):
            if start_jd <= jd <= start_jd + 2.0:
                return datetime_from_julian_day(jd)
    raise NoSunEventError(
        f"No sun{'rise' if kind == 'rise' else 'set'} within 48 hours of "
        f"{after.isoformat()} at latitude {latitude}, longitude {longitude}."
    )


def sidereal_position(jd_ut: float, body: str) -> tuple[float, float]:
    """Return a graha's sidereal longitude and speed in degrees per day."""
    if body not in BODIES:
        raise EphemerisError(f"Unknown body: {body!r}.")
    _check_range(jd_ut)
    ready = _PREPARED.get().get((jd_ut, body))
    if ready is not None:
        return ready
    longitudes, speeds = _sidereal([jd_ut], (body,))[body]
    return float(longitudes[0]), float(speeds[0])


def sidereal_longitudes(jd_uts: Sequence[float], body: str) -> list[float]:
    """One graha's sidereal longitudes at many instants, in one array call.

    No speeds, so a third of the work of the prepared batch, and one body
    rather than all nine. For walks that only need the sign at each step.
    """
    if body not in BODIES:
        raise EphemerisError(f"Unknown body: {body!r}.")
    for jd_ut in jd_uts:
        _check_range(jd_ut)
    if not len(jd_uts):
        return []
    return _sidereal(jd_uts, (body,), with_speed=False)[body][0].tolist()
