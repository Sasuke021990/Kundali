"""POST /v1/kundli/chart."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

import pytest

from jyotish_api.public.versions import versions


def post(client, body):
    return client.post("/v1/kundli/chart", json=body)


def test_chart_returns_exactly_what_the_engine_computes(client, gadag_request, gadag_engine_chart):
    body = post(client, gadag_request).json()
    assert body["result"] == gadag_engine_chart  # a model that drops a field fails here
    assert body["versions"] == versions()


def test_every_baseline_chart_passes_the_response_model(client, all_chart_requests):
    for request in all_chart_requests:
        response = post(client, request)
        assert response.status_code == 200, (request["place_name"], response.json())


def test_unknown_elevation_is_assumed_sea_level(client, gadag_request):
    result = post(client, {**gadag_request, "elevation_m": None}).json()["result"]
    metadata = result["metadata"]
    assert (metadata["coordinates"]["elevation_m"], metadata["elevation_assumed"]) == (0.0, True)


def test_offset_override_is_applied_and_echoed(client, gadag_request):
    result = post(client, {**gadag_request, "utc_offset_minutes": 291}).json()["result"]
    assert result["metadata"]["utc_offset_minutes"] == 291
    assert result["metadata"]["utc_datetime"] == "1990-04-02T01:39:00+00:00"


@pytest.mark.parametrize(
    "change,code",
    [
        ({"dob": "1899-12-31"}, "DATE_OUT_OF_RANGE"),
        ({"dob": "2100-01-01"}, "DATE_OUT_OF_RANGE"),
        ({"dob": (date.today() + timedelta(days=3)).isoformat()}, "DATE_OUT_OF_RANGE"),
        ({"dob": "02-04-1990"}, "INVALID_INPUT"),
        ({"timezone": "Mars/Base"}, "INVALID_INPUT"),
        ({"timezone": "../../etc/passwd"}, "INVALID_INPUT"),
        ({"tob": "25:00"}, "INVALID_INPUT"),
        ({"latitude": 91}, "INVALID_INPUT"),
        ({"elevation_m": 100000}, "INVALID_INPUT"),
        ({"utc_offset_minutes": 900}, "INVALID_INPUT"),
        ({"place_name": "x" * 201}, "INVALID_INPUT"),
        ({"location": "Gadag"}, "INVALID_INPUT"),
        ({"dob": "2021-11-07", "tob": "01:30", "timezone": "America/New_York"}, "AMBIGUOUS_TIME"),
        ({"dob": "2021-03-14", "tob": "02:30", "timezone": "America/New_York"}, "NONEXISTENT_TIME"),
    ],
)
def test_bad_birth_details(client, gadag_request, change, code):
    response = post(client, {**gadag_request, **change})
    assert (response.status_code, response.json()["error"]["code"]) == (400, code)
    if code == "AMBIGUOUS_TIME":
        assert response.json()["error"]["details"]["offsets_minutes"] == [-240, -300]


def test_not_a_number_is_refused(client, gadag_request):
    import json

    body = json.dumps({**gadag_request, "latitude": float("nan")})
    response = client.post("/v1/kundli/chart", content=body, headers={"content-type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")


def test_mixed_places_at_once_do_not_cross(client, all_chart_requests):
    requests = all_chart_requests * 3
    one_by_one = [post(client, r).json()["result"] for r in requests]
    with ThreadPoolExecutor(8) as pool:
        together = list(pool.map(lambda r: post(client, r).json()["result"], requests))
    assert together == one_by_one
