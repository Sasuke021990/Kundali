"""KP (Krishnamurti Paddhati): the sub-lord division of the zodiac.

Each nakshatra of 13 degrees 20 minutes divides into nine subs, in the
Vimshottari order and starting from the nakshatra's own lord, each one as wide
a share of the nakshatra as its lord's share of the 120-year cycle. That makes
243 subs, and the 249 of the KP tables: six of the 243 are cut in two by a sign
boundary, at 30, 90, 150, 210, 270 and 330 degrees. This is the division every
KP rule rests on.

`compute_kp` reads one birth in the KP way: Placidus cusps and the nine
grahas, each with its star lord and sub lord, in the KP ayanamsa. It carries
no KP rules; it is the ground the rules will stand on.
"""

from __future__ import annotations

from bisect import bisect_right
from typing import Any, NamedTuple

import ephemeris
from kundli import (
    DASHA_ORDER,
    DASHA_YEARS,
    NAKSHATRA_SPAN,
    NAKSHATRAS,
    RASHI_NAMES,
    compute_chart_at,
)

VIMSHOTTARI_TOTAL_YEARS = 120
AYANAMSA_SYSTEM = "Krishnamurti (KP)"
HOUSE_SYSTEM = "Placidus"
# Placidus has no cusps inside the polar circle, so the reading says why.
NO_PLACIDUS = "NO_PLACIDUS"


class Sub(NamedTuple):
    """One sub: where it starts and ends, and the lords it answers to."""

    start: float
    end: float
    nakshatra: str
    star_lord: str
    lord: str


def _build_subs() -> tuple[Sub, ...]:
    subs: list[Sub] = []
    for index, (name, star_lord) in enumerate(NAKSHATRAS):
        opens = index * NAKSHATRA_SPAN
        first = DASHA_ORDER.index(star_lord)
        passed = 0
        for step in range(len(DASHA_ORDER)):
            lord = DASHA_ORDER[(first + step) % len(DASHA_ORDER)]
            # Measure both edges from the nakshatra's own start, so the ninth
            # sub ends exactly where the nakshatra does.
            start = opens + NAKSHATRA_SPAN * passed / VIMSHOTTARI_TOTAL_YEARS
            passed += DASHA_YEARS[lord]
            end = opens + NAKSHATRA_SPAN * passed / VIMSHOTTARI_TOTAL_YEARS
            subs.append(Sub(start, end, name, star_lord, lord))
    return tuple(subs)


SUBS: tuple[Sub, ...] = _build_subs()
_STARTS: tuple[float, ...] = tuple(sub.start for sub in SUBS)


def sub_at(sidereal_longitude: float) -> Sub:
    """The sub a sidereal longitude falls in. An edge belongs to the sub it opens."""
    return SUBS[bisect_right(_STARTS, sidereal_longitude % 360.0) - 1]


def star_and_sub(sidereal_longitude: float) -> tuple[str, str, str]:
    """The nakshatra, its lord, and the sub lord at a sidereal longitude."""
    sub = sub_at(sidereal_longitude)
    return sub.nakshatra, sub.star_lord, sub.lord


def sub_margin_arcsec(sidereal_longitude: float) -> float:
    """How far the longitude sits from the nearer edge of its sub, in arcseconds.

    A small margin is a warning: a sub lord that close to an edge can turn over
    on a birth time a minute out, or on the engine's own arcseconds.
    """
    position = sidereal_longitude % 360.0
    sub = sub_at(position)
    return min(position - sub.start, sub.end - position) * 3600.0


def _point(sidereal_longitude: float) -> dict[str, Any]:
    """One cusp or graha: where it sits, and the lords that hold it."""
    position = sidereal_longitude % 360.0
    sign_number = int(position // 30.0) + 1
    nakshatra, star_lord, sub_lord = star_and_sub(position)
    return {
        "sidereal_longitude": round(position, 6),
        "sign": RASHI_NAMES[sign_number],
        "sign_number": sign_number,
        "degree_in_sign": round(position - (sign_number - 1) * 30.0, 6),
        "nakshatra": nakshatra,
        "star_lord": star_lord,
        "sub_lord": sub_lord,
        "sub_margin_arcsec": round(sub_margin_arcsec(position), 1),
    }


def compute_kp(
    dob: str,
    tob: str,
    *,
    latitude: float,
    longitude: float,
    timezone_name: str,
    elevation_m: float | None = None,
    utc_offset_minutes: int | None = None,
) -> dict[str, Any]:
    """Read one birth in the KP way: Placidus cusps and grahas, star and sub.

    Where Placidus has no answer, `cusps` is None and `reason_code` says
    `NO_PLACIDUS`; the grahas still carry their lords, because a graha's star
    and sub do not depend on the houses.
    """
    chart = compute_chart_at(
        dob,
        tob,
        latitude=latitude,
        longitude=longitude,
        timezone_name=timezone_name,
        elevation_m=0.0 if elevation_m is None else float(elevation_m),
        elevation_assumed=elevation_m is None,
        utc_offset_minutes=utc_offset_minutes,
    )
    julian_day = chart.birth.julian_day
    ayanamsa = ephemeris.kp_ayanamsa(julian_day)
    # The chart is Lahiri. KP sits a little behind it, so every longitude of the
    # chart moves forward by the difference between the two.
    forward = chart.ayanamsa - ayanamsa

    reason_code: str | None = None
    try:
        cusps: dict[str, dict[str, Any]] | None = {
            str(number): _point(value)
            for number, value in enumerate(
                ephemeris.placidus_cusps(julian_day, latitude, longitude, ayanamsa), start=1
            )
        }
    except ephemeris.PlacidusUndefined:
        cusps = None
        reason_code = NO_PLACIDUS

    return {
        "ayanamsa": {"system": AYANAMSA_SYSTEM, "value_deg": round(ayanamsa, 6)},
        "house_system": HOUSE_SYSTEM,
        "cusps": cusps,
        "planets": {
            planet.name: _point(planet.longitude + forward) for planet in chart.planets
        },
        "reason_code": reason_code,
    }
