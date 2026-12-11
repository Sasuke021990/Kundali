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
from datetime import datetime, time, timedelta, timezone

import ephemeris
from kundli import longitude_to_rashi

SCAN_PLANETS: tuple[str, ...] = ("Jupiter", "Saturn", "Rahu", "Ketu", "Mars")
STEP_DAYS = 5.0
HALVINGS = 20
# The way each planet moves through the signs over a whole retrograde loop:
# forward, except the nodes, which always move backward.
_DIRECTION: dict[str, int] = {"Rahu": -1, "Ketu": -1}

MAX_STAYS = 12
MAX_YEARS = 30
YEAR_DAYS = 365.2425
# How far back to look for the start of the stay in progress: more than the
# longest stay each planet makes in 1850-2149, retrograde dips included.
LONGEST_STAY_DAYS: dict[str, float] = {
    "Saturn": 1400.0,
    "Jupiter": 500.0,
    "Rahu": 600.0,
    "Ketu": 600.0,
    "Mars": 300.0,
}

_FIRST_JD = ephemeris.julian_day(
    datetime.combine(ephemeris.FIRST_DATE, time(0, 0), tzinfo=timezone.utc)
)
# The end of the last supported day, in UTC.
_WALL_JD = ephemeris.julian_day(
    datetime.combine(ephemeris.LAST_DATE + timedelta(days=1), time(0, 0), tzinfo=timezone.utc)
)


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


def sign_crossings(
    planet: str, start_jd: float, end_jd: float, through: float | None = None
) -> list[tuple[float, int]]:
    """Every sign ``planet`` enters between ``start_jd`` and ``end_jd``.

    The first element is ``(start_jd, sign at start_jd)``. Each later one is
    the first instant in a new sign, to under half a second, and that sign.
    A retrograde return is a crossing like any other; merging is the caller's.
    ``through``, if given, is made one of the samples, so a crossing exactly
    there is reported at that instant and never after it.
    """
    body, shift = _body(planet)
    steps = max(0, int(math.floor((end_jd - start_jd) / STEP_DAYS)))
    grid = [start_jd + index * STEP_DAYS for index in range(steps + 1)]
    if grid[-1] < end_jd:
        grid.append(end_jd)
    if through is not None and start_jd < through < end_jd and through not in grid:
        grid = sorted([*grid, through])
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


def _next_sign(sign: int, planet: str) -> int:
    """The sign ``planet`` moves on to from ``sign``."""
    return ((sign - 1 + _DIRECTION.get(planet, 1)) % 12) + 1


def merge_stays(crossings: list[tuple[float, int]], planet: str) -> list[dict[str, object]]:
    """Fold ``planet``'s crossings into stays, one row per stay in a sign.

    A retrograde loop crosses one boundary three times: into the new sign,
    back into the sign it left, and into the new sign again. That is one stay
    in the new sign, starting at the first crossing; the dip back is inside it.
    So a stay begins only where the planet moves on to the next sign in its
    own direction, and every other crossing is a dip or the re-entry after
    one. Deciding by direction rather than by the crossings before it, the fold
    gives the same stays wherever the walk starts, even inside a loop. The last
    row's ``end_jd`` is ``None``: the walk ended inside it.
    """
    rows: list[dict[str, object]] = []
    for jd, sign in crossings:
        if rows:
            if sign != _next_sign(int(rows[-1]["sign"]), planet):
                continue  # a retrograde dip, or the re-entry after one
            rows[-1]["end_jd"] = jd
        rows.append({"sign": sign, "start_jd": jd, "end_jd": None})
    return rows


def horizon(as_of_jd: float, years: int) -> tuple[float, str]:
    """Where a scan from ``as_of_jd`` stops, and which wall that is.

    The year limit counts tropical years. The ephemeris wall is the end of its
    last supported day; on a tie the ephemeris is the wall named. A scan is
    never stopped before its own as-of moment.
    """
    limit = as_of_jd + years * YEAR_DAYS
    if _WALL_JD <= limit:
        return max(as_of_jd, _WALL_JD), "EPHEMERIS_END"
    return limit, "YEAR_LIMIT"


def planet_stays(
    planet: str, as_of_jd: float, horizon_jd: float, count: int
) -> tuple[list[dict[str, object]], bool]:
    """The stay ``planet`` is in at ``as_of_jd`` and the ones after it.

    Returns up to ``count`` rows and whether ``horizon_jd`` cut the answer
    short. The first row ``is_current``. Its ``start_jd`` is ``None`` only when
    the stay began before 1850; the last row's ``end_jd`` is ``None`` only when
    the horizon came first. Periods are half-open, so an as-of instant on a
    crossing is already in the new sign.

    The walk starts two of the planet's longest stays back. The first row it
    sees may be cut by that start, or be the tail of a retrograde dip, so the
    stay in progress is trusted only with a whole stay before it. Without one,
    and with 1850 not reached, the search was too short and this raises rather
    than report a later start than the true one.
    """
    if as_of_jd < _FIRST_JD:
        raise ValueError(
            f"The transit scan starts at {ephemeris.FIRST_DATE}T00:00 UTC; "
            "the as-of moment is earlier."
        )
    budget = LONGEST_STAY_DAYS[planet]
    floor = max(as_of_jd - 2.0 * budget, _FIRST_JD)
    span = count * budget
    end = min(as_of_jd + span, horizon_jd)
    while True:
        stays = merge_stays(sign_crossings(planet, floor, end, through=as_of_jd), planet)
        holding = next(
            index
            for index, row in enumerate(stays)
            if row["start_jd"] <= as_of_jd and (row["end_jd"] is None or row["end_jd"] > as_of_jd)
        )
        following = stays[holding:]
        complete = [row for row in following if row["end_jd"] is not None]
        if len(complete) >= count or end >= horizon_jd:
            break
        end = min(end + span, horizon_jd)

    start = following[0]["start_jd"]
    if floor != _FIRST_JD and holding < 2:
        raise ValueError(
            f"{planet} shows no whole stay in the {2.0 * budget:g} days before the "
            "stay in progress, more than twice its longest stay: the backward search "
            "is too short."
        )
    if start == floor:
        start = None
    truncated = len(complete) < count
    chosen = complete[:count] if not truncated else following[:count]
    return (
        [
            {
                "sign": row["sign"],
                "start_jd": start if index == 0 else row["start_jd"],
                "end_jd": row["end_jd"],
                "is_current": index == 0,
            }
            for index, row in enumerate(chosen)
        ],
        truncated,
    )
