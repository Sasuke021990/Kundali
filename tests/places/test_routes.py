"""The place routes and the coverage report."""

from __future__ import annotations

import sys
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from jyotish_api.public.app import create_app, from_env
from jyotish_api.public.settings import Settings
from jyotish_api.public.tokens import issue

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures"
sys.path.insert(0, str(ROOT / "scripts"))

import build_places  # noqa: E402
import check_coverage  # noqa: E402

SECRET = "test-secret-0123456789abcdef-0123456789"


@pytest.fixture(scope="module")
def database(tmp_path_factory):
    out = tmp_path_factory.mktemp("places") / "places.sqlite"
    build_places.build(FIXTURES, out)
    return out


@pytest.fixture
def client(database, tmp_path):
    settings = Settings(
        token_secret=SECRET,
        places_path=database,
        limits_path=tmp_path / "l.sqlite",
        limit_exempt_ips=frozenset({"testclient"}),
    )
    client = TestClient(create_app(settings))
    client.headers["Authorization"] = f"Bearer {issue(SECRET, time.time())[0]}"
    return client


def search(client, **body):
    return client.post("/v1/places/search", json={"country": "IN", "state": "19", **body})


def test_states(client):
    response = client.get("/v1/places/states", params={"country": "IN"})
    assert response.json()["result"] == [{"code": "19", "name": "Karnataka"}]
    assert response.json()["versions"]["api"] == "1"


def test_search_finds_a_place(client):
    result = search(client, query="ಹುಬ್ಬಳ್ಳಿ").json()["result"]
    assert result["total"] == 1
    candidate = result["candidates"][0]
    assert (candidate["name"], candidate["district"], candidate["state"]) == ("Hubli", "Dharwad", "Karnataka")
    assert candidate["near"]["name"] == "Dharwad"
    assert candidate["timezone"] == "Asia/Kolkata" and candidate["elevation_m"] == 640


def test_search_pages_and_filters(client):
    assert search(client, query="hosur", offset=1).json()["result"]["total"] == 2
    assert len(search(client, query="hosur", offset=1).json()["result"]["candidates"]) == 1
    assert search(client, query="hosur", district="Belagavi").json()["result"]["total"] == 1


def test_nothing_found_is_not_an_error(client):
    response = search(client, query="zzzzz")
    assert response.status_code == 200 and response.json()["result"] == {"candidates": [], "total": 0}


@pytest.mark.parametrize(
    "body",
    [{"query": "hu"}, {"query": "  h   "}, {"query": "x" * 101}, {"query": "hubli", "country": "India"},
     {"query": "hubli", "offset": -1}],
)
def test_bad_search(client, body):
    response = search(client, **body)
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")


def test_one_letter_is_enough_inside_a_district(client):
    # /places/towns lists the same district with no query at all, so a minimum
    # here would guard nothing and would leave a type-ahead box silent.
    result = search(client, query="h", district="Dharwad").json()["result"]
    assert [found["name"] for found in result["candidates"]] == ["Hubli", "Hosur"]


def test_a_district_without_its_state_does_not_shorten_the_minimum(client):
    # /places/towns, which the shorter minimum rests on, always has both.
    body = {"country": "IN", "district": "Dharwad", "query": "h"}
    assert client.post("/v1/places/search", json=body).status_code == 400
    body["query"] = "hub"
    assert client.post("/v1/places/search", json=body).status_code == 200


@pytest.mark.parametrize("district", [None, ""])
def test_a_short_query_is_still_refused_without_a_district(client, district):
    # An empty district filters nothing, so it must not count as a scope.
    response = search(client, query="hu", district=district)
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")
    assert "query" in response.json()["error"]["message"]


def test_a_blank_query_is_refused_inside_a_district_too(client):
    assert search(client, query="   ", district="Dharwad").status_code == 400


def test_search_cannot_be_sent_in_a_url(client):
    assert client.get("/v1/places/search?query=hubli").status_code == 405


def test_resolve_by_name(client):
    response = client.post("/v1/place/resolve", json={"country": "IN", "state": "19", "city": "Hubli"})
    assert response.json()["result"]["total"] == 1
    assert "location" not in response.json()["result"]


def test_resolve_by_coordinates(client):
    response = client.post("/v1/place/resolve", json={"latitude": 15.37, "longitude": 75.13})
    assert response.json()["result"] == {
        "location": {"elevation_m": 640, "elevation_assumed": False, "timezone": "Asia/Kolkata"}
    }


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"country": "IN"},
        {"latitude": 15.4},
        {"country": "IN", "city": "Hubli", "latitude": 15.4, "longitude": 75.1},
        {"latitude": 95, "longitude": 0},
    ],
)
def test_resolve_needs_exactly_one_form(client, body):
    response = client.post("/v1/place/resolve", json=body)
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")


def test_place_text_is_not_logged(client, caplog):
    import logging

    caplog.set_level(logging.DEBUG)
    search(client, query="hubli-secret-village")
    assert "secret" not in caplog.text


def test_server_refuses_to_start_without_the_place_database(monkeypatch, tmp_path):
    monkeypatch.setenv("JYOTISH_TOKEN_SECRET", SECRET)
    monkeypatch.setenv("JYOTISH_PLACES_PATH", str(tmp_path / "missing.sqlite"))
    with pytest.raises(RuntimeError, match="build_places"):
        from_env()


def test_coverage_report(database, capsys):
    csv = Path(__file__).parent / "birthplaces.example.csv"
    assert check_coverage.main([str(csv), str(database)]) == 0
    printed = capsys.readouterr().out
    assert "Karnataka,Nowhere Village" in printed
    assert "found 2 of 3 (67%)" in printed


def test_coverage_counts_only_whole_names(database, tmp_path, capsys):
    csv = tmp_path / "b.csv"
    csv.write_text("Karnataka,Hos\nKerela,Hubli\n", encoding="utf-8")
    check_coverage.main([str(csv), str(database)])
    printed = capsys.readouterr().out
    assert "Karnataka,Hos (2 similar)" in printed
    assert "Kerela,Hubli (unknown state)" in printed
    assert "found 0 of 2 (0%)" in printed


def test_the_districts_of_a_state_are_served(client):
    answer = client.get("/v1/places/districts?country=IN&state=19")
    assert answer.status_code == 200
    assert answer.json()["result"] == ["Belagavi", "Dharwad"]


def test_a_state_with_no_districts_serves_an_empty_list(client):
    # Review Focus 2: the step has nothing to offer rather than erroring.
    answer = client.get("/v1/places/districts?country=FJ&state=03")
    assert answer.status_code == 200
    assert answer.json()["result"] == []


def test_a_district_serves_its_towns_without_a_query(client):
    answer = client.get("/v1/places/towns?country=IN&state=19&district=Dharwad")
    assert answer.status_code == 200
    result = answer.json()["result"]
    assert result["total"] == 3
    assert [c["name"] for c in result["candidates"]] == ["Dharwad", "Hosur", "Hubli"]


def test_a_town_listing_pages(client):
    answer = client.get("/v1/places/towns?country=IN&state=19&district=Dharwad&offset=2")
    assert answer.json()["result"]["total"] == 3
    assert len(answer.json()["result"]["candidates"]) == 1


def test_both_new_routes_refuse_a_malformed_country(client):
    # The app turns a validation error into its own 400 envelope, as every
    # other route here does, rather than FastAPI's 422.
    for path in ("districts?country=iN&state=19", "towns?country=iN&state=19&district=A"):
        answer = client.get(f"/v1/places/{path}")
        assert answer.status_code == 400
        assert answer.json()["error"]["code"] == "INVALID_INPUT"

