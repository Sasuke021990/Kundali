"""KP (Krishnamurti Paddhati): the sub-lord division of the zodiac.

Each nakshatra of 13 degrees 20 minutes divides into nine subs, in the
Vimshottari order and starting from the nakshatra's own lord, each one as wide
a share of the nakshatra as its lord's share of the 120-year cycle. That makes
249 subs around the zodiac once neighbouring subs of the same lord are counted
as one, which is the division every KP rule rests on.

This module holds the division only. Nothing here reads a chart.
"""

from __future__ import annotations

from bisect import bisect_right
from typing import NamedTuple

from kundli import DASHA_ORDER, DASHA_YEARS, NAKSHATRA_SPAN, NAKSHATRAS

VIMSHOTTARI_TOTAL_YEARS = 120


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
