from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest

from panchanga import get_daily_panchanga


def _run(case, date):
    return get_daily_panchanga(
        date,
        latitude=case["latitude"],
        longitude=case["longitude"],
        elevation_m=case["elevation_m"],
        timezone_name=case["timezone"],
    )


def test_panchanga_matches_baseline(baseline):
    cases = {c["id"]: c for c in baseline["charts"]}
    for row in baseline["panchanga"]:
        case = cases[row["id"]]
        if row["error"]:
            with pytest.raises(ValueError, match="No topocentric sunrise"):
                _run(case, row["date"])
            continue
        new = _run(case, row["date"])["daily_panchanga"]
        old = row["result"]["daily_panchanga"]
        for key in ("sunrise", "sunset", "sunrise_next"):
            delta = datetime.fromisoformat(new["solar_day"][key]) - datetime.fromisoformat(
                old["solar_day"][key]
            )
            assert abs(delta.total_seconds()) <= 60, (row["id"], key)
        # Limbs are geocentric, so they are compared with the geocentric values
        # the old engine gave at the same sunrise, not with its topocentric ones.
        for limb, index in row["geocentric_sunrise"].items():
            assert new["attributes"][limb]["index"] == index, (row["id"], row["date"], limb)


def test_date_outside_the_range_says_so(baseline):
    with pytest.raises(ValueError, match="supported ephemeris range"):
        _run(baseline["charts"][0], "1840-06-01")


def test_concurrent_requests_match_serial(baseline):
    wanted = ("gadag", "london", "newyork", "sydney")
    cases = [c for c in baseline["charts"] if c["id"] in wanted] * 8
    serial = [_run(c, "2026-10-15") for c in cases]
    with ThreadPoolExecutor(max_workers=8) as pool:
        assert list(pool.map(lambda c: _run(c, "2026-10-15"), cases)) == serial
