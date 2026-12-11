"""Routes that work from a chart the app saved."""

from __future__ import annotations

import copy
import json

import pytest

from jyotish_api import service
from jyotish_api.public.codes import to_codes

CASES = {
    "timing": (
        "/v1/timing",
        lambda c, o: {"natal_chart": c, "target_date": "2026-12-07"},
        lambda c, o: service.build_timing("2026-12-07", "12:00", c),
    ),
    "ashtakavarga": (
        "/v1/ashtakavarga",
        lambda c, o: {"natal_chart": c},
        lambda c, o: service.build_ashtakavarga(c),
    ),
    "ashtakavarga-on-a-date": (
        "/v1/ashtakavarga",
        lambda c, o: {"natal_chart": c, "target_date": "2026-12-07"},
        lambda c, o: service.build_ashtakavarga(c, target_date="2026-12-07"),
    ),
    "saturn-quiet": (
        "/v1/saturn-cycles",
        lambda c, o: {"natal_chart": c, "as_of_date": "2026-12-07"},
        lambda c, o: service.build_saturn_cycles("2026-12-07", "09:00", c),
    ),
    "saturn-late-in-the-table": (
        "/v1/saturn-cycles",
        lambda c, o: {"natal_chart": c, "as_of_date": "2149-12-31"},
        lambda c, o: service.build_saturn_cycles("2149-12-31", "09:00", c),
    ),
    "navamsha": (
        "/v1/navamsha",
        lambda c, o: {"natal_chart": c},
        lambda c, o: service.build_navamsha(c),
    ),
    "compatibility": (
        "/v1/compatibility",
        lambda c, o: {"person1_chart": c, "person2_chart": o},
        lambda c, o: service.build_compatibility(c, o),
    ),
    "compatibility-swapped": (
        "/v1/compatibility",
        lambda c, o: {"person1_chart": o, "person2_chart": c},
        lambda c, o: service.build_compatibility(o, c),
    ),
}


@pytest.mark.parametrize("name", CASES)
def test_route_returns_exactly_what_the_engine_computes(client, chart, other_chart, name):
    path, request, expected = CASES[name]
    response = client.post(path, json=request(chart, other_chart))
    assert response.status_code == 200, response.json()
    # The one thing a route does to the engine's answer is code the interpreted
    # fields, so that is what the expectation is put through too — anything
    # else the route added or lost still fails here.
    assert response.json()["result"] == to_codes(expected(chart, other_chart))
    assert response.json()["versions"]["api"] == "1"


def test_every_pair_of_baseline_charts_matches_the_response_model(client, all_chart_requests):
    charts = [client.post("/v1/kundli/chart", json=r).json()["result"] for r in all_chart_requests]
    for first, second in zip(charts, charts[1:] + charts[:1]):
        pair = {"person1_chart": first, "person2_chart": second}
        for path, body in (
            ("/v1/compatibility", pair),
            ("/v1/timing", {"natal_chart": first, "target_date": "2031-03-01"}),
        ):
            response = client.post(path, json=body)
            assert response.status_code == 200, (path, response.json())


DAMAGE = [
    lambda c: c.pop("planets"),
    lambda c: c["planets"]["Moon"].update(sign_number=99),
    lambda c: c["planets"]["Moon"].update(total_degree="east"),
    lambda c: c["planets"]["Moon"].update(nakshatra="Nowhere"),
    lambda c: c["metadata"]["coordinates"].update(latitude=float("nan")),
    lambda c: c["metadata"].update(timezone="Mars/Base"),
    lambda c: c["metadata"].update(utc_datetime="yesterday"),
    lambda c: c["metadata"].update(dob="0001-01-01"),
    lambda c: c["houses"].pop("7"),
    lambda c: c["ashtakavarga"]["sarvashtakavarga"].pop("Leo"),
    lambda c: c.update(notes="extra"),
]


@pytest.mark.parametrize("damage", DAMAGE)
def test_damaged_saved_chart_is_a_400(client, chart, damage):
    damaged = copy.deepcopy(chart)
    damage(damaged)
    response = client.post(
        "/v1/navamsha",
        content=json.dumps({"natal_chart": damaged}),
        headers={"content-type": "application/json"},
    )
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_CHART")


def test_damaged_second_chart_is_named(client, chart):
    response = client.post(
        "/v1/compatibility", json={"person1_chart": chart, "person2_chart": {}}
    )
    error = response.json()["error"]
    assert error["code"] == "INVALID_CHART" and "person2_chart" in error["message"]


@pytest.mark.parametrize(
    "path,field",
    [
        ("/v1/timing", "target_date"),
        ("/v1/ashtakavarga", "target_date"),
        ("/v1/saturn-cycles", "as_of_date"),
    ],
)
@pytest.mark.parametrize("when", ["1990-04-01", "2150-01-01"])
def test_dates_outside_birth_to_2149(client, chart, path, field, when):
    response = client.post(path, json={"natal_chart": chart, field: when})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "DATE_OUT_OF_RANGE")


def test_badly_written_target_date(client, chart):
    response = client.post("/v1/timing", json={"natal_chart": chart, "target_date": "07-12-2026"})
    assert response.json()["error"]["code"] == "INVALID_INPUT"


def test_chart_saved_without_the_newer_fields_still_works(client, chart):
    older = copy.deepcopy(chart)
    del older["metadata"]["elevation_assumed"]
    del older["metadata"]["utc_offset_minutes"]
    del older["metadata"]["coordinates"]["elevation_m"]
    response = client.post("/v1/saturn-cycles", json={"natal_chart": older, "as_of_date": "2026-12-07"})
    assert response.status_code == 200


@pytest.mark.parametrize("dob", ["2149-12-31", "1899-12-31"])
@pytest.mark.parametrize(
    "path,extra",
    [
        ("/v1/timing", {"target_date": "2149-12-31"}),
        ("/v1/ashtakavarga", {}),
        ("/v1/dasha", {}),
    ],
)
def test_a_saved_chart_dated_where_no_chart_is_made_is_an_invalid_chart(client, chart, dob, path, extra):
    # The chart route makes charts from 1900 to today, so a saved chart with
    # any other birth date was never made here.
    forged = copy.deepcopy(chart)
    forged["metadata"]["dob"] = dob
    response = client.post(path, json={"natal_chart": forged, **extra})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_CHART")
