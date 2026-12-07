"""All astronomy for the engine, built on Skyfield and JPL DE440s.

Instants are Julian days in UT. The kernel is read from ``data/de440s.bsp``;
nothing here downloads it.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from math import atan2, cos, degrees, radians, sin, tan
from pathlib import Path

from skyfield import almanac
from skyfield.api import load, load_file, wgs84
from skyfield.framelib import ecliptic_frame
from skyfield.nutationlib import iau2000a_radians, mean_obliquity

EPHEMERIS_PATH = Path(__file__).resolve().parent / "data" / "de440s.bsp"

FIRST_DATE = date(1850, 1, 1)
LAST_DATE = date(2149, 12, 31)

_J2000_JD = 2451545.0
_J2000 = datetime(2000, 1, 1, 12, tzinfo=timezone.utc)
_FIRST_JD = 2396758.5  # 1850-01-01
_LAST_JD = 2506331.5  # 2150-01-01

# Lahiri ayanamsa at J2000, in degrees. This one value fixes the sidereal zero
# point; every other date follows from precession.
AYANAMSA_J2000 = 23.857092353708822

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


class EphemerisError(ValueError):
    """An astronomical value could not be produced."""


class NoSunEventError(EphemerisError):
    """The Sun did not rise or set within the searched window."""


@lru_cache(maxsize=1)
def _load():
    if not EPHEMERIS_PATH.is_file():
        raise EphemerisError(
            f"Ephemeris file {EPHEMERIS_PATH} is missing. "
            "Run scripts/fetch_ephemeris.py to install it."
        )
    return load.timescale(), load_file(str(EPHEMERIS_PATH))


def _check_range(jd_ut: float) -> None:
    if not _FIRST_JD <= jd_ut <= _LAST_JD:
        raise EphemerisError(
            f"Julian day {jd_ut:.1f} is outside the supported ephemeris range "
            "1850-01-01 to 2150-01-01."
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
    return _ayanamsa(jd_ut)


def _centuries(jd_ut: float) -> float:
    """TT centuries from J2000."""
    timescale, _kernel = _load()
    return (float(timescale.ut1_jd(jd_ut).tt) - _J2000_JD) / 36525.0


def _ayanamsa(jd_ut: float) -> float:
    centuries = _centuries(jd_ut)
    precession_arcsec = (  # IAU 2006 general precession in longitude
        5028.796195 * centuries
        + 1.1054348 * centuries**2
        + 0.00007964 * centuries**3
    )
    return AYANAMSA_J2000 + precession_arcsec / 3600.0


def _mean_node_longitude(jd_ut: float) -> float:
    """Sidereal mean lunar node (Meeus, Astronomical Algorithms, chapter 47)."""
    centuries = _centuries(jd_ut)
    node = (
        125.0445479
        - 1934.1362891 * centuries
        + 0.0020754 * centuries**2
        + centuries**3 / 467441.0
        - centuries**4 / 60616000.0
    )
    return (node - _ayanamsa(jd_ut)) % 360.0


def _longitude(jd_ut: float, body: str) -> float:
    """Sidereal longitude, without the range check."""
    if body == "Rahu":
        return _mean_node_longitude(jd_ut)
    timescale, kernel = _load()
    moment = timescale.ut1_jd(jd_ut)
    apparent = kernel["earth"].at(moment).observe(kernel[_TARGETS[body]]).apparent()
    _latitude, longitude, _distance = apparent.frame_latlon(ecliptic_frame)
    nutation, _ = iau2000a_radians(moment)
    # Skyfield returns NumPy scalars. Callers serialise these values and compare
    # them into booleans, so hand back plain floats.
    return (float(longitude.degrees) - degrees(nutation) - _ayanamsa(jd_ut)) % 360.0


def sidereal_ascendant(jd_ut: float, latitude: float, longitude: float) -> float:
    """Return the sidereal longitude of the ascendant."""
    _check_range(jd_ut)
    timescale, _kernel = _load()
    moment = timescale.ut1_jd(jd_ut)
    nutation, obliquity_nutation = iau2000a_radians(moment)
    obliquity = radians(mean_obliquity(moment.tdb) / 3600.0) + obliquity_nutation
    ramc = radians(moment.gast * 15.0 + longitude)

    ascendant = degrees(
        atan2(
            cos(ramc),
            -(sin(ramc) * cos(obliquity) + tan(radians(latitude)) * sin(obliquity)),
        )
    )
    # Inside the polar circle the formula can return the descending point, so
    # keep the ascendant ahead of the midheaven.
    if abs(latitude) >= 90.0 - degrees(obliquity):
        midheaven = degrees(atan2(sin(ramc), cos(ramc) * cos(obliquity)))
        if (ascendant - midheaven + 180.0) % 360.0 - 180.0 < 0.0:
            ascendant += 180.0
    return (ascendant - degrees(nutation) - _ayanamsa(jd_ut)) % 360.0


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
    timescale, kernel = _load()
    observer = kernel["earth"] + wgs84.latlon(latitude, longitude, elevation_m=elevation_m)
    start = timescale.ut1_jd(start_jd)

    pressure = 1013.25 * (1.0 - 0.0065 * elevation_m / 288.0) ** 5.255
    # Horizon refraction in degrees. The textbook value is 0.5667 (34'), but the
    # engine this replaced assumed 0 C air, which refracts more. 0.612 keeps
    # published sunrise and sunset times where they were.
    refraction = 0.612 * pressure / 1013.25
    semidiameter = 0.26656 / observer.at(start).observe(kernel["sun"]).distance().au

    search = almanac.find_risings if kind == "rise" else almanac.find_settings
    times, crossed = search(
        observer,
        kernel["sun"],
        start,
        timescale.ut1_jd(start_jd + 2.0),
        horizon_degrees=-(refraction + semidiameter),
    )
    for moment, is_crossing in zip(times, crossed):
        if is_crossing:  # False marks a transit where the Sun never crossed
            return datetime_from_julian_day(moment.ut1)
    raise NoSunEventError(
        f"No sun{'rise' if kind == 'rise' else 'set'} within 48 hours of "
        f"{after.isoformat()} at latitude {latitude}, longitude {longitude}."
    )


def sidereal_position(jd_ut: float, body: str) -> tuple[float, float]:
    """Return a graha's sidereal longitude and speed in degrees per day."""
    if body not in BODIES:
        raise EphemerisError(f"Unknown body: {body!r}.")
    _check_range(jd_ut)
    before = _longitude(jd_ut - _SPEED_STEP_DAYS, body)
    after = _longitude(jd_ut + _SPEED_STEP_DAYS, body)
    moved = (after - before + 180.0) % 360.0 - 180.0
    return _longitude(jd_ut, body), moved / (2.0 * _SPEED_STEP_DAYS)
