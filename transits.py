"""When a slow planet changes sign: the project's only ingress search.

The search walks one planet forward in five-day steps, asking the ephemeris for
every step in one array call, and marks each step that lands in a new sign.
Every such bracket is then halved 20 times, all brackets together, one array
call per round, which pins each crossing to under half a second.

A dip into the next sign that begins and ends inside one five-day step is not
seen. It needs the planet to station within about 0.05 degrees of the
boundary, and neither reference table the project holds could detect one
either, so a finer step would buy an improvement nothing can confirm.

Ketu is Rahu plus 180 degrees; both are the mean node, as in the chart.
"""

from __future__ import annotations

import math

import ephemeris
from kundli import longitude_to_rashi

SCAN_PLANETS: tuple[str, ...] = ("Jupiter", "Saturn", "Rahu", "Ketu", "Mars")
STEP_DAYS = 5.0
HALVINGS = 20
# A planet back in a sign it left this recently came back by retrograde.
MERGE_GAP_DAYS = 400.0


def _body(planet: str) -> tuple[str, float]:
    """The ephemeris body for ``planet`` and the shift to add to its longitude."""
    if planet == "Ketu":
        return "Rahu", 180.0
    return planet, 0.0


def _signs(longitudes: list[float], shift: float) -> list[int]:
    return [longitude_to_rashi(longitude + shift) for longitude in longitudes]


def sign_at(jd_ut: float, planet: str) -> int:
    """The rashi, 1 to 12, that ``planet`` occupies at ``jd_ut``."""
    body, shift = _body(planet)
    longitude, _speed = ephemeris.sidereal_position(jd_ut, body)
    return longitude_to_rashi(longitude + shift)


def sign_crossings(planet: str, start_jd: float, end_jd: float) -> list[tuple[float, int]]:
    """Every sign ``planet`` enters between ``start_jd`` and ``end_jd``.

    The first element is ``(start_jd, sign at start_jd)``. Each later one is
    the first instant in a new sign, to under half a second, and that sign.
    A retrograde return is a crossing like any other; merging is the caller's.
    """
    body, shift = _body(planet)
    steps = max(0, int(math.floor((end_jd - start_jd) / STEP_DAYS)))
    grid = [start_jd + index * STEP_DAYS for index in range(steps + 1)]
    if grid[-1] < end_jd:
        grid.append(end_jd)
    signs = _signs(ephemeris.sidereal_longitudes(grid, body), shift)

    brackets = [
        [grid[index], grid[index + 1], signs[index + 1]]
        for index in range(len(grid) - 1)
        if signs[index + 1] != signs[index]
    ]
    for _round in range(HALVINGS if brackets else 0):
        middles = [(low + high) / 2.0 for low, high, _sign in brackets]
        landed = _signs(ephemeris.sidereal_longitudes(middles, body), shift)
        for bracket, middle, sign in zip(brackets, middles, landed):
            if sign == bracket[2]:
                bracket[1] = middle
            else:
                bracket[0] = middle
    return [(start_jd, signs[0])] + [(high, sign) for _low, high, sign in brackets]
