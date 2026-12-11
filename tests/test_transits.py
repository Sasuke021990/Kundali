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


# --- stays and the two walls -------------------------------------------------


def test_a_retrograde_dip_is_one_stay_whose_start_is_the_first_crossing():
    crossings = transits.sign_crossings("Mars", _jd(MARS_LOOP[0]), _jd(MARS_LOOP[1]))
    stays = transits.merge_stays(crossings)
    signs = [row["sign"] for row in stays]
    assert len(signs) == len(set(signs))
    raw = [sign for _jd_, sign in crossings[1:]]
    repeated = next(sign for sign in raw if raw.count(sign) > 1)
    first_entry = next(jd for jd, sign in crossings[1:] if sign == repeated)
    assert next(row for row in stays if row["sign"] == repeated)["start_jd"] == first_entry


def test_saturn_stays_match_the_merged_committed_table():
    import saturn_cycles

    merged = [
        row for row in saturn_cycles._merged_passages() if "1990" <= row["start"].isoformat() < "2030"
    ]
    stays = transits.merge_stays(
        transits.sign_crossings(
            "Saturn", _jd("1985-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00")
        )
    )
    for passage in merged:
        starts = [
            ephemeris.datetime_from_julian_day(row["start_jd"])
            for row in stays
            if row["sign"] == passage["sign"]
        ]
        assert any(
            abs((moment - passage["start"]).total_seconds()) <= 60.0 for moment in starts
        ), passage["start"]


def test_twelve_saturn_stays_reach_about_thirty_years():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 30)
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert wall == "YEAR_LIMIT"
    assert len(rows) == 12 and not truncated
    assert rows[0]["is_current"] and not any(row["is_current"] for row in rows[1:])
    assert all(row["end_jd"] is not None for row in rows)
    assert 27.0 <= (rows[-1]["end_jd"] - as_of) / transits.YEAR_DAYS <= 30.0


def test_every_planets_current_stay_began_within_its_budget():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 30)
    for planet in transits.SCAN_PLANETS:
        rows, _truncated = transits.planet_stays(planet, as_of, end, 2)
        assert rows[0]["start_jd"] is not None and rows[0]["start_jd"] <= as_of, planet
        assert as_of - rows[0]["start_jd"] <= transits.LONGEST_STAY_DAYS[planet], planet


def test_an_as_of_instant_on_an_ingress_is_already_in_the_new_sign():
    # Jupiter's first entry into Libra, 2028-12-26: a new stay, not a return
    # from a retrograde dip, which would belong to the stay already running.
    crossing_jd, new_sign = transits.sign_crossings(
        "Jupiter", _jd("2028-10-01T00:00:00+00:00"), _jd("2029-06-01T00:00:00+00:00")
    )[1]
    assert new_sign == 7
    end, _wall = transits.horizon(crossing_jd, 5)
    rows, _truncated = transits.planet_stays("Jupiter", crossing_jd, end, 1)
    assert rows[0]["sign"] == new_sign and rows[0]["start_jd"] == crossing_jd


def test_the_ephemeris_end_is_the_wall_that_wins_near_2149():
    as_of = _jd("2140-01-01T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 30)
    assert wall == "EPHEMERIS_END"
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert truncated and len(rows) < 12 and rows[-1]["end_jd"] is None


def test_the_year_limit_cuts_a_short_window():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 1)
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert wall == "YEAR_LIMIT" and truncated and rows[-1]["end_jd"] is None


def test_a_stay_that_began_before_1850_has_no_start():
    as_of = _jd("1850-01-03T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 5)
    rows, _truncated = transits.planet_stays("Saturn", as_of, end, 2)
    assert rows[0]["start_jd"] is None


def test_a_budget_too_small_for_the_stay_raises(monkeypatch):
    monkeypatch.setitem(transits.LONGEST_STAY_DAYS, "Saturn", 3.0)
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 5)
    with pytest.raises(ValueError, match="Saturn"):
        transits.planet_stays("Saturn", as_of, end, 2)


@pytest.mark.parametrize("planet", transits.SCAN_PLANETS)
def test_no_stay_in_1850_to_2149_outlasts_its_backward_budget(planet):
    # The backward search finds the stay in progress only if no stay is longer.
    stays = transits.merge_stays(
        transits.sign_crossings(planet, transits._FIRST_JD + 1.0, transits._WALL_JD - 1.0)
    )[1:-1]
    longest = max(row["end_jd"] - row["start_jd"] for row in stays)
    assert longest < transits.LONGEST_STAY_DAYS[planet]
