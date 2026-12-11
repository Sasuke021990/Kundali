import json
from datetime import date, timedelta

import pytest

import ephemeris

from conftest import angle_diff, near_edge
from kundli import generate_forecast_window, get_kundli_json, get_timing_telemetry

CASE_IDS = [
    "gadag",
    "hubli",
    "bengaluru",
    "mumbai1900",
    "london",
    "newyork",
    "sydney",
    "quito",
    "tromso",
    "longyearbyen",
]


@pytest.mark.parametrize("case_id", CASE_IDS)
def test_chart_matches_baseline(baseline, offline_geocoder, case_id):
    case = next(c for c in baseline["charts"] if c["id"] == case_id)
    new, old = get_kundli_json(case["dob"], case["tob"], case_id), case["chart"]
    assert (
        angle_diff(
            new["metadata"]["ayanamsa"]["value_deg"],
            old["metadata"]["ayanamsa"]["value_deg"],
        )
        <= 0.01
    )
    assert new["lagna"]["sign_number"] == old["lagna"]["sign_number"] or near_edge(
        old["lagna"]["degree_in_sign"], 30
    )
    for name, planet in old["planets"].items():
        got = new["planets"][name]
        assert angle_diff(got["total_degree"], planet["total_degree"]) <= 0.01, name
        if not near_edge(planet["total_degree"], 360 / 108):
            for key in ("sign_number", "nakshatra", "pada", "house"):
                assert got[key] == planet[key], (name, key)


def test_timing_matches_baseline(baseline):
    for case in baseline["charts"]:
        new = get_timing_telemetry(case["chart"], "2026-12-07", "09:00")
        old = case["timing"]
        # Compared on the keys the snapshot recorded. Every recorded value is
        # still pinned; a key the engine gains afterwards is not a drift in
        # what was captured, and regenerating the snapshot to admit one would
        # re-bless every other value in it at the same time.
        recorded = {key: new["active_dasha"][key] for key in old["active_dasha"]}
        assert recorded == old["active_dasha"], case["id"]
        for name, record in old["transits"].items():
            got = new["transits"][name]
            assert got["sign_number"] == record["sign_number"] or near_edge(
                record["degree_in_sign"], 30
            ), (case["id"], name)
            assert abs(got["degree_in_sign"] - record["degree_in_sign"]) <= 0.02, (
                case["id"],
                name,
            )


def test_birth_before_the_range_is_a_value_error(baseline, offline_geocoder):
    with pytest.raises(ValueError, match="supported ephemeris range"):
        get_kundli_json("1840-06-01", "06:00", "gadag")


def test_forecast_past_the_range_is_a_value_error(baseline, offline_elevation):
    chart = baseline["charts"][0]["chart"]
    with pytest.raises(ValueError, match="supported ephemeris range|Saturn table"):
        generate_forecast_window(chart, "2149-12-20", days=30)


def test_results_can_be_sent_as_json(baseline, offline_geocoder, offline_elevation):
    """The API and MCP servers serialise these; a NumPy value would break them."""
    chart = get_kundli_json("1990-04-02", "06:30", "gadag")
    json.dumps(chart)
    json.dumps(get_timing_telemetry(chart, "2026-12-07", "09:00"))
    json.dumps(generate_forecast_window(chart, "2026-12-07", days=2))


@pytest.mark.parametrize("start,days", [("2140-01-01", 3660), ("2149-12-20", 30), ("1849-12-31", 3)])
def test_over_range_forecast_is_refused_before_any_work(baseline, monkeypatch, start, days):
    def computed(*_args, **_kwargs):
        raise AssertionError("astronomy ran for a forecast that cannot finish")

    monkeypatch.setattr(ephemeris, "sidereal_position", computed)
    monkeypatch.setattr(ephemeris, "sun_event", computed)
    with pytest.raises(ValueError, match="supported ephemeris range"):
        generate_forecast_window(baseline["charts"][0]["chart"], start, days=days)


def test_a_transit_reports_whether_it_is_combust(baseline):
    """Read from the same helper the forecast's COMBUSTION flag uses.

    The day verdict on Today and the flag on a forecast row must not disagree
    about the same date, so both ask `_combust_transit_names`.
    """
    chart = baseline["charts"][0]["chart"]
    found = False
    for offset in range(40):
        day = (date(2026, 12, 1) + timedelta(days=offset)).isoformat()
        transits = get_timing_telemetry(chart, day, "09:00")["transits"]
        assert all("is_combust" in record for record in transits.values()), day
        # The Sun cannot be lost in its own glare, and the nodes are not bodies.
        assert [transits[name]["is_combust"] for name in ("Sun", "Rahu", "Ketu")] == [
            False,
            False,
            False,
        ], day
        if any(record["is_combust"] for record in transits.values()):
            found = True
    assert found, "no combust transit in 40 days, so this window proves nothing"
