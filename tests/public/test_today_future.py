"""Panchanga for today and the forecast for the days ahead."""

from __future__ import annotations

import threading

import pytest

from jyotish_api import service
from jyotish_api.public.codes import to_codes

GADAG = {"latitude": 15.4298, "longitude": 75.6297, "elevation_m": 654, "timezone": "Asia/Kolkata"}
SVALBARD = {"latitude": 78.22, "longitude": 15.65, "elevation_m": 10, "timezone": "Arctic/Longyearbyen"}


def panchanga(client, **body):
    return client.post("/v1/panchanga", json=body)


def forecast(client, chart, **body):
    return client.post("/v1/forecast", json={"natal_chart": chart, "start_date": "2027-01-01", **body})


@pytest.mark.parametrize("at_time", [None, "03:30", "14:00"])
def test_panchanga_matches_the_engine(client, at_time):
    response = panchanga(client, date="2026-12-07", at_time=at_time, **GADAG)
    expected = service.build_panchanga(
        "2026-12-07", at_time, None, 15.4298, 75.6297, 654, "Asia/Kolkata"
    )
    result = response.json()["result"]
    assert response.status_code == 200, response.json()
    assert result["place"] == expected["place"]
    assert result["daily_panchanga"] == to_codes(expected)["daily_panchanga"]
    assert (result["reason_code"], result["elevation_assumed"]) == (None, False)


def test_panchanga_without_elevation_assumes_sea_level(client, monkeypatch):
    monkeypatch.setenv("JYOTISH_OFFLINE", "1")
    body = {**GADAG, "elevation_m": None}
    result = panchanga(client, date="2026-12-07", **body).json()["result"]
    assert (result["place"]["elevation_m"], result["elevation_assumed"]) == (0.0, True)


def test_polar_night_is_an_answer_not_an_error(client):
    response = panchanga(client, date="2026-12-21", **SVALBARD)
    result = response.json()["result"]
    assert (response.status_code, result["daily_panchanga"], result["reason_code"]) == (200, None, "NO_SUNRISE")
    assert result["place"]["timezone"] == "Arctic/Longyearbyen"


@pytest.mark.parametrize(
    "change,code",
    [
        ({"date": "1899-12-31"}, "DATE_OUT_OF_RANGE"),
        ({"date": "2150-01-01"}, "DATE_OUT_OF_RANGE"),
        ({"date": "07-12-2026"}, "INVALID_INPUT"),
        ({"at_time": "9am"}, "INVALID_INPUT"),
        ({"timezone": "Mars/Base"}, "INVALID_INPUT"),
        ({"latitude": 91}, "INVALID_INPUT"),
        ({"location": "Gadag"}, "INVALID_INPUT"),
    ],
)
def test_bad_panchanga_requests(client, change, code):
    response = panchanga(client, **{"date": "2026-12-07", **GADAG, **change})
    assert (response.status_code, response.json()["error"]["code"]) == (400, code)


@pytest.mark.parametrize("date", ["1900-01-01", "2149-12-31"])
@pytest.mark.parametrize("at_time", [None, "03:30", "23:00"])
@pytest.mark.parametrize("longitude", [75.6297, -122.42])
def test_first_and_last_supported_days_answer(client, date, at_time, longitude):
    body = {**GADAG, "longitude": longitude, "timezone": "UTC"}
    response = panchanga(client, date=date, at_time=at_time, **body)
    assert response.status_code == 200, response.json()


@pytest.mark.parametrize("at_time", [None, "23:00"])
def test_last_supported_day_in_a_western_zone(client, at_time):
    body = {"latitude": 34.05, "longitude": -118.24, "elevation_m": 90, "timezone": "America/Los_Angeles"}
    response = panchanga(client, date="2149-12-31", at_time=at_time, **body)
    assert response.status_code == 200, response.json()


def test_forecast_matches_the_engine_without_daily_panchanga(client, chart):
    response = forecast(client, chart, days=5)
    expected = service.build_forecast("2027-01-01", 5, "09:00", chart, include_panchanga=False)
    assert response.status_code == 200, response.json()
    assert response.json()["result"] == to_codes(expected)
    assert all("daily_panchanga" not in day for day in response.json()["result"]["timeline"])


def test_forecast_for_a_polar_birth_still_answers(client, all_chart_requests):
    request = {**all_chart_requests[0], **SVALBARD}
    chart = client.post("/v1/kundli/chart", json=request).json()["result"]
    assert forecast(client, chart, days=3).status_code == 200


def test_forecast_cap(client, chart):
    assert len(forecast(client, chart, days=90).json()["result"]["timeline"]) == 90
    assert forecast(client, chart, days=91).json()["error"]["code"] == "INVALID_INPUT"
    assert forecast(client, chart, days=0).json()["error"]["code"] == "INVALID_INPUT"


@pytest.mark.parametrize("start,status", [("2149-10-03", 200), ("2149-10-04", 400), ("1980-01-01", 400)])
def test_forecast_stays_between_birth_and_2149(client, chart, start, status):
    response = forecast(client, chart, start_date=start, days=90)
    assert response.status_code == status, response.json()
    if status == 400:
        assert response.json()["error"]["code"] == "DATE_OUT_OF_RANGE"


def test_forecast_says_busy_when_all_slots_are_taken(client_one_slot, chart, monkeypatch):
    started, release = threading.Event(), threading.Event()
    real = service.build_forecast

    def slow(*args, **kwargs):
        started.set()
        release.wait(timeout=30)
        return real(*args, **kwargs)

    monkeypatch.setattr(service, "build_forecast", slow)
    first: list = []
    thread = threading.Thread(target=lambda: first.append(forecast(client_one_slot, chart, days=1)))
    thread.start()
    assert started.wait(timeout=30)
    second = forecast(client_one_slot, chart, days=1)
    release.set()
    thread.join()
    assert (second.status_code, second.json()["error"]["code"], second.headers["Retry-After"]) == (429, "BUSY", "5")
    assert first[0].status_code == 200
    assert forecast(client_one_slot, chart, days=1).status_code == 200  # the slot is free again


def test_a_failed_forecast_frees_its_slot(client_one_slot, chart):
    assert forecast(client_one_slot, chart, time="9am").status_code == 400
    assert forecast(client_one_slot, chart, days=1).status_code == 200


@pytest.mark.parametrize("at_time,clock", [(None, "12:00:00"), ("03:30", "03:30:00")])
def test_a_day_without_sunrise_still_names_its_limbs(client, at_time, clock):
    # Without a sunrise there is no sunrise moment to read the limbs at, so
    # they are read at the asked time, or at local noon.
    from datetime import datetime
    from zoneinfo import ZoneInfo

    import panchanga as engine

    result = panchanga(client, date="2026-12-21", at_time=at_time, **SVALBARD).json()["result"]
    moment = datetime.fromisoformat(f"2026-12-21T{clock}").replace(tzinfo=ZoneInfo("Arctic/Longyearbyen"))
    expected = to_codes(engine._limbs(moment))
    polar = result["polar_attributes"]
    assert polar["local"] == "2026-12-21T" + clock + "+01:00"
    assert {key: polar[key] for key in ("tithi", "nakshatra", "yoga", "karana")} == expected


def test_a_day_with_sunrise_has_no_polar_attributes(client):
    assert panchanga(client, date="2026-12-07", **GADAG).json()["result"]["polar_attributes"] is None
