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
    stays = transits.merge_stays(crossings, "Mars")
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
        ),
        "Saturn",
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
        transits.sign_crossings(planet, transits._FIRST_JD + 1.0, transits._WALL_JD - 1.0),
        planet,
    )[1:-1]
    longest = max(row["end_jd"] - row["start_jd"] for row in stays)
    assert longest < transits.LONGEST_STAY_DAYS[planet]


# --- the chart-facing scan ---------------------------------------------------


@pytest.fixture
def gadag(baseline):
    # Chart 0 is the Gadag birth of 1990-04-02, in Asia/Kolkata.
    return baseline["charts"][0]["chart"]


def test_the_scan_labels_houses_the_way_the_chart_does(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", stays=2)
    lagna = int(gadag["lagna"]["sign_number"])
    moon = int(gadag["planets"]["Moon"]["sign_number"])
    for planet in answer["planets"]:
        for place in [planet["now"], *planet["stays"]]:
            assert place["house_from_lagna"] == kundli.whole_sign_house(place["sign_number"], lagna)
            assert place["house_from_moon"] == kundli.whole_sign_house(place["sign_number"], moon)
            assert place["sign"] == kundli.RASHI_NAMES[place["sign_number"]]


def test_the_default_is_all_five_planets(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", stays=1)
    assert [row["planet"] for row in answer["planets"]] == list(transits.SCAN_PLANETS)
    assert answer["stays_requested"] == 1


def test_a_planet_named_twice_answers_once_in_first_asked_order(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Mars", "Saturn", "Mars"], stays=1)
    assert [row["planet"] for row in answer["planets"]] == ["Mars", "Saturn"]


def test_boundaries_are_stamped_in_the_charts_own_zone(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=3)
    stamps = [stay["end"] for stay in answer["planets"][0]["stays"] if stay["end"]]
    assert stamps and all(stamp.endswith("+05:30") for stamp in stamps)
    assert answer["as_of"].startswith("2026-12-09T12:00:00")


def test_the_current_stay_holds_the_as_of_moment(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=2)
    current = answer["planets"][0]["stays"][0]
    assert current["is_current"] and current["start"] < answer["as_of"] < current["end"]


def test_during_a_retrograde_dip_now_names_the_sign_the_planet_is_in(gadag):
    # Jupiter enters Leo on 2026-10-31 and is back in Cancer from 2027-01-24 to
    # 2027-06-25: its stay is Leo, but on 2027-03-01 it sits in Cancer.
    answer = kundli.get_transit_scan(gadag, "2027-03-01", planets=["Jupiter"], stays=1)
    jupiter = answer["planets"][0]
    assert jupiter["stays"][0]["sign"] == "Leo"
    assert jupiter["stays"][0]["start"].startswith("2026-10-31")
    assert jupiter["now"]["sign"] == "Cancer"


def test_a_cut_short_planet_names_the_wall_it_hit(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=12, years=1)
    assert answer["planets"][0]["reason_code"] == "YEAR_LIMIT"
    assert answer["planets"][0]["stays"][-1]["end"] is None


def test_a_filled_request_has_no_reason_code(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Mars"], stays=2)
    assert answer["planets"][0]["reason_code"] is None


def test_an_as_of_date_before_birth_is_refused(gadag):
    with pytest.raises(ValueError, match="precede"):
        kundli.get_transit_scan(gadag, "1980-01-01")


def test_a_chart_without_a_usable_timezone_is_refused(gadag):
    broken = json.loads(json.dumps(gadag))
    broken["metadata"]["timezone"] = "Mars/Olympus"
    with pytest.raises(ValueError, match="IANA timezone"):
        kundli.get_transit_scan(broken, "2026-12-09")


def test_the_counts_and_the_planets_are_bounded(gadag):
    with pytest.raises(ValueError, match="from 1 to 12"):
        kundli.get_transit_scan(gadag, "2026-12-09", stays=13)
    with pytest.raises(ValueError, match="from 1 to 30"):
        kundli.get_transit_scan(gadag, "2026-12-09", years=31)
    with pytest.raises(ValueError, match="Jupiter, Saturn, Rahu, Ketu and Mars"):
        kundli.get_transit_scan(gadag, "2026-12-09", planets=["Moon"])


# --- one source for sign changes ---------------------------------------------

# Jupiter enters Leo at 12:02 IST on 2026-10-31, its first entry, after the
# forecast's 09:00 sample: the day-by-day comparison dated it 2026-11-01.
INGRESS_WINDOW = "2026-10-01"
# Three days in which none of Jupiter, Saturn, Rahu and Ketu changes sign.
QUIET_WINDOW = "2027-02-01"


def test_the_forecast_and_the_scan_name_the_same_day_for_an_ingress(gadag):
    forecast = kundli.generate_forecast_window(gadag, INGRESS_WINDOW, days=90, include_panchanga=False)
    change = next(
        row for row in forecast["major_transits"]["sign_changes"] if row["planet"] == "Jupiter"
    )
    scan = kundli.get_transit_scan(
        gadag, INGRESS_WINDOW, as_of_time="09:00", planets=["Jupiter"], stays=2
    )
    current, following = scan["planets"][0]["stays"]
    assert change["date"] == following["start"][:10] == "2026-10-31"
    assert (current["sign"], following["sign"]) == (change["from_sign"], change["to_sign"])


def test_a_quiet_window_lists_no_sign_change(gadag):
    forecast = kundli.generate_forecast_window(gadag, QUIET_WINDOW, days=3, include_panchanga=False)
    assert forecast["major_transits"]["sign_changes"] == []


def test_sign_changes_come_in_time_order_with_four_keys(gadag):
    forecast = kundli.generate_forecast_window(gadag, INGRESS_WINDOW, days=90, include_panchanga=False)
    rows = forecast["major_transits"]["sign_changes"]
    # Rahu and Ketu cross together; ties keep the forecast's own planet order.
    assert [row["planet"] for row in rows] == ["Jupiter", "Rahu", "Ketu"]
    assert [row["date"] for row in rows] == sorted(row["date"] for row in rows)
    assert all(set(row) == {"date", "planet", "from_sign", "to_sign"} for row in rows)


# --- review fixes --------------------------------------------------------------


def test_saturn_in_leo_in_september_2008_is_in_its_leo_stay():
    # The backward walk from here starts between Saturn's first entry into Leo
    # and its retrograde dip back into Cancer.
    as_of = _jd("2008-09-09T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 30)
    rows, _truncated = transits.planet_stays("Saturn", as_of, end, 2)
    assert transits.sign_at(as_of, "Saturn") == 5
    assert [row["sign"] for row in rows] == [5, 6]


def test_jupiter_in_august_2020_is_in_its_capricorn_stay():
    as_of = _jd("2020-08-22T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 30)
    rows, _truncated = transits.planet_stays("Jupiter", as_of, end, 3)
    assert [row["sign"] for row in rows] == [10, 11, 12]
    assert ephemeris.datetime_from_julian_day(rows[0]["start_jd"]).isoformat()[:7] == "2020-03"


@pytest.mark.parametrize("planet", ["Jupiter", "Saturn", "Mars"])
def test_stays_do_not_depend_on_where_the_walk_starts(planet):
    # Every as-of date must see the stays one long walk sees.
    reference = transits.merge_stays(
        transits.sign_crossings(planet, transits._FIRST_JD + 1.0, transits._WALL_JD - 1.0),
        planet,
    )[1:]
    step = {"Jupiter": 151.0, "Saturn": 151.0, "Mars": 131.0}[planet]
    first, last = ("1990", "2060") if planet == "Mars" else ("1950", "2100")
    as_of = _jd(f"{first}-01-01T00:00:00+00:00")
    stop = _jd(f"{last}-01-01T00:00:00+00:00")
    while as_of < stop:
        end, _wall = transits.horizon(as_of, 30)
        rows, _truncated = transits.planet_stays(planet, as_of, end, 2)
        index = next(
            i for i, row in enumerate(reference) if row["start_jd"] <= as_of < row["end_jd"]
        )
        expected = [(row["sign"], row["start_jd"]) for row in reference[index:index + 2]]
        got = [(row["sign"], row["start_jd"]) for row in rows]
        assert [sign for sign, _start in got] == [sign for sign, _start in expected], (
            ephemeris.datetime_from_julian_day(as_of).date()
        )
        for (_sign, start), (_ref_sign, ref_start) in zip(got, expected):
            assert abs(start - ref_start) * 86400.0 <= 1.0, ephemeris.datetime_from_julian_day(as_of).date()
        as_of += step


# --- the review's minor findings ----------------------------------------------


def test_an_as_of_before_1850_is_refused():
    as_of = transits._FIRST_JD - 0.1
    with pytest.raises(ValueError, match="1850-01-01"):
        transits.planet_stays("Saturn", as_of, as_of + 400.0, 2)


def test_a_scan_dated_before_1850_utc_is_refused_not_a_crash(gadag):
    born_1850 = json.loads(json.dumps(gadag))
    born_1850["metadata"]["dob"] = "1850-01-01"
    # 03:00 in Kolkata on 1850-01-01 is still 1849 in UTC.
    with pytest.raises(ValueError, match="1850-01-01"):
        kundli.get_transit_scan(born_1850, "1850-01-01", as_of_time="03:00")


def test_a_scan_dated_after_2149_is_refused(gadag):
    with pytest.raises(ValueError, match="2149-12-31"):
        kundli.get_transit_scan(gadag, "2150-01-02")


def test_an_as_of_on_an_ingress_near_1850_is_in_the_new_sign():
    # Near 1850 the backward walk is cut short, so the as-of instant is not one
    # of its five-day steps unless the search puts it there.
    stays = transits.merge_stays(
        transits.sign_crossings("Mars", transits._FIRST_JD + 1.234567, transits._FIRST_JD + 550.0), "Mars"
    )
    assert len(stays) > 6
    for stay in stays[2:]:
        start = stay["start_jd"]
        end, _wall = transits.horizon(start, 5)
        rows, _truncated = transits.planet_stays("Mars", start, end, 1)
        # Found on another grid, the start may differ by a fraction of a second,
        # but it never falls after the as-of instant.
        assert rows[0]["sign"] == stay["sign"], ephemeris.datetime_from_julian_day(start)
        assert 0.0 <= (start - rows[0]["start_jd"]) * 86400.0 < 1.0


def test_a_floor_inside_the_current_stays_own_dip_raises(monkeypatch):
    # Jupiter enters Leo 2026-10-31, dips back into Cancer 2027-01-24 and
    # re-enters Leo 2027-06-25. A backward walk that starts inside the dip would
    # report the re-entry as the start of the Leo stay.
    monkeypatch.setitem(transits.LONGEST_STAY_DAYS, "Jupiter", 61.0)
    as_of = _jd("2027-08-01T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 5)
    with pytest.raises(ValueError, match="Jupiter"):
        transits.planet_stays("Jupiter", as_of, end, 2)
