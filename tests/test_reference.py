"""Compare the engine with values read from Jagannatha Hora.

See ``tests/reference/README.md`` for how ``jhora.json`` is filled in.
"""

import json
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from conftest import angle_diff
from ephemeris import sun_event
from kundli import get_kundli_json, get_timing_telemetry

REFERENCE = Path(__file__).parent / "reference" / "jhora.json"
CASE_IDS = ["gadag", "hubli", "london", "newyork"]

pytestmark = pytest.mark.skipif(
    not REFERENCE.is_file(), reason="tests/reference/jhora.json not provided"
)


@pytest.fixture(params=CASE_IDS)
def case(request, baseline, offline_geocoder):
    """One birth: the program's values, and the engine's chart for it."""
    reference = json.loads(REFERENCE.read_text(encoding="utf-8"))
    expected = next(c for c in reference["cases"] if c["id"] == request.param)
    birth = next(c for c in baseline["charts"] if c["id"] == request.param)
    chart = get_kundli_json(birth["dob"], birth["tob"], request.param)
    return expected, birth, chart


def test_ayanamsa(case):
    expected, _birth, chart = case
    got = chart["metadata"]["ayanamsa"]["value_deg"]
    assert angle_diff(got, expected["ayanamsa"]) <= 0.01, (got, expected["ayanamsa"])


def test_longitudes(case):
    expected, _birth, chart = case
    lagna = chart["lagna"]
    engine = {"Lagna": (lagna["sign_number"] - 1) * 30 + lagna["degree_in_sign"]}
    engine.update({name: p["total_degree"] for name, p in chart["planets"].items()})
    mismatches = {
        name: {"engine": engine[name], "jhora": value}
        for name, value in expected["longitudes"].items()
        if angle_diff(engine[name], value) > 0.01
    }
    assert mismatches == {}


def test_sunrise_and_sunset(case):
    expected, birth, _chart = case
    zone = ZoneInfo(birth["timezone"])
    midnight = datetime.fromisoformat(birth["dob"]).replace(tzinfo=zone)
    place = (birth["latitude"], birth["longitude"], birth["elevation_m"])
    rise = sun_event(midnight, "rise", *place)
    events = {"sunrise": rise, "sunset": sun_event(rise, "set", *place)}
    for key, moment in events.items():
        wanted = datetime.fromisoformat(f"{birth['dob']}T{expected[key]}").replace(tzinfo=zone)
        assert abs((moment - wanted).total_seconds()) <= 60, (
            key,
            moment.astimezone(zone).isoformat(),
            expected[key],
        )


def test_first_mahadasha_change(case):
    expected, _birth, chart = case
    change = date.fromisoformat(expected["first_mahadasha_end"])
    lord = expected["next_mahadasha_lord"]

    def lord_on(day: date) -> str:
        return get_timing_telemetry(chart, day.isoformat(), "12:00")["active_dasha"]["mahadasha"]

    assert lord_on(change - timedelta(days=1)) != lord
    assert lord_on(change + timedelta(days=1)) == lord
