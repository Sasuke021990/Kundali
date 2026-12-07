"""Long forecasts stay quick, and computing in bulk does not change answers."""

import time

import pytest

import ephemeris
from kundli import generate_forecast_window, get_timing_telemetry
from panchanga import get_daily_panchanga


def test_a_year_of_forecast_is_quick(baseline, offline_elevation):
    chart = baseline["charts"][0]["chart"]
    generate_forecast_window(chart, "2026-12-07", days=2)  # load the ephemeris
    started = time.perf_counter()
    generate_forecast_window(chart, "2027-01-01", days=365)
    # About ten times the expected time, so a slow machine does not fail it.
    assert time.perf_counter() - started < 4.0


@pytest.mark.parametrize("case_id", ["gadag", "newyork", "sydney"])
def test_forecast_rows_equal_single_day_answers(baseline, offline_elevation, case_id):
    chart = next(c for c in baseline["charts"] if c["id"] == case_id)["chart"]
    coordinates = chart["metadata"]["coordinates"]
    forecast = generate_forecast_window(chart, "2026-12-20", days=45)
    for row in forecast["timeline"]:
        single = get_daily_panchanga(
            row["date"],
            latitude=coordinates["latitude"],
            longitude=coordinates["longitude"],
            timezone_name=chart["metadata"]["timezone"],
        )
        assert row["daily_panchanga"] == single["daily_panchanga"], row["date"]
        timing = get_timing_telemetry(chart, row["date"], "09:00")
        assert row["active_dasha"] == timing["active_dasha"]["active_period_string"]
        assert row["transit_moon"]["sign"] == timing["transits"]["Moon"]["sign"]
        assert row["tara_bala"] == timing["daily_lunar_trigger"]["tara_bala"]


def test_positions_prepared_in_bulk_equal_single_ones():
    instants = [2461000.5 + 0.37 * index for index in range(40)]
    single = [ephemeris.sidereal_position(jd, body) for jd in instants for body in ephemeris.BODIES]
    with ephemeris.positions_prepared(instants):
        bulk = [
            ephemeris.sidereal_position(jd, body) for jd in instants for body in ephemeris.BODIES
        ]
    for (longitude, speed), (bulk_longitude, bulk_speed) in zip(single, bulk):
        assert bulk_longitude == pytest.approx(longitude, abs=1e-7)
        assert bulk_speed == pytest.approx(speed, abs=1e-5)
        assert type(bulk_longitude) is float and type(bulk_speed) is float


def test_preparing_positions_does_not_widen_the_range():
    with ephemeris.positions_prepared([2506400.0]):
        with pytest.raises(ValueError, match="supported ephemeris range"):
            ephemeris.sidereal_position(2506400.0, "Sun")
