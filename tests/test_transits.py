"""The long-range transit scan: the ingress search, stays, and the chart answer."""

import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import pytest

import ephemeris
import kundli
import transits

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / "data" / "saturn_sign_passages.json"
SWISS = Path(__file__).parent / "baseline" / "saturn_swiss.json"


def _jd(text: str) -> float:
    return ephemeris.julian_day(datetime.fromisoformat(text))


def _passages(path: Path) -> list[dict]:
    rows = json.loads(path.read_text(encoding="utf-8"))["passages"]
    return [row for row in rows if "1990" <= row["start_utc"] < "2030"]


# --- the search ------------------------------------------------------------


@pytest.mark.parametrize("first", ["kundli", "saturn_cycles", "transits"])
def test_every_module_imports_first_in_a_fresh_interpreter(first):
    code = f"import {first}; import kundli, saturn_cycles, transits"
    subprocess.run([sys.executable, "-c", code], cwd=ROOT, check=True)


def test_sign_at_puts_ketu_opposite_rahu():
    jd = _jd("2026-12-09T00:00:00+00:00")
    assert transits.sign_at(jd, "Ketu") == ((transits.sign_at(jd, "Rahu") + 5) % 12) + 1


def test_saturn_crossings_match_the_committed_de440s_table():
    passages = _passages(TABLE)
    found = transits.sign_crossings(
        "Saturn", _jd("1990-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00")
    )
    assert [sign for _jd_, sign in found[1:]] == [row["sign_number"] for row in passages]
    for (jd, _sign), row in zip(found[1:], passages):
        delta = ephemeris.datetime_from_julian_day(jd) - datetime.fromisoformat(row["start_utc"])
        assert abs(delta.total_seconds()) <= 60.0, row["start_utc"]


def test_saturn_crossings_match_the_independent_moshier_baseline():
    passages = _passages(SWISS)
    found = transits.sign_crossings(
        "Saturn", _jd("1990-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00")
    )
    assert [sign for _jd_, sign in found[1:]] == [row["sign_number"] for row in passages]
    for (jd, _sign), row in zip(found[1:], passages):
        delta = ephemeris.datetime_from_julian_day(jd) - datetime.fromisoformat(row["start_utc"])
        assert abs(delta.total_seconds()) <= 86400.0, row["start_utc"]


def test_a_crossing_is_the_first_instant_in_the_new_sign():
    found = transits.sign_crossings(
        "Mars", _jd("2027-01-01T00:00:00+00:00"), _jd("2027-07-01T00:00:00+00:00")
    )
    jd, sign = found[1]
    assert transits.sign_at(jd, "Mars") == sign
    assert transits.sign_at(jd - 1.0 / 86400.0, "Mars") != sign


# Mars in Cancer enters Leo on 2026-11-12, turns back into Cancer on 2027-03-09,
# and enters Leo again on 2027-04-26.
MARS_LOOP = ("2026-10-01T00:00:00+00:00", "2027-06-01T00:00:00+00:00")


def test_a_mars_retrograde_loop_shows_as_repeated_raw_crossings():
    found = transits.sign_crossings("Mars", _jd(MARS_LOOP[0]), _jd(MARS_LOOP[1]))
    signs = [sign for _jd_, sign in found[1:]]
    assert len(signs) > len(set(signs))


def test_sidereal_longitudes_matches_the_single_instant_call():
    instants = [_jd("2026-12-09T00:00:00+00:00"), _jd("2027-12-09T00:00:00+00:00")]
    for jd, longitude in zip(instants, ephemeris.sidereal_longitudes(instants, "Jupiter")):
        assert abs(longitude - ephemeris.sidereal_position(jd, "Jupiter")[0]) < 1e-9


def test_an_unknown_body_is_refused():
    with pytest.raises(ephemeris.EphemerisError):
        ephemeris.sidereal_longitudes([_jd("2026-12-09T00:00:00+00:00")], "Chiron")
