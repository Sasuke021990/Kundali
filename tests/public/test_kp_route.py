"""POST /v1/kp."""

from __future__ import annotations

import kp
from jyotish_api.public.versions import versions
from kundli import PLANET_NAMES

# Longyearbyen, inside the polar circle, where Placidus has no cusps.
POLAR = {
    "dob": "1995-10-05",
    "tob": "12:00",
    "latitude": 78.2232,
    "longitude": 15.6267,
    "elevation_m": 10.0,
    "timezone": "Arctic/Longyearbyen",
    "place_name": "longyearbyen",
}


def post(client, body):
    return client.post("/v1/kp", json=body)


def test_kp_returns_exactly_what_the_engine_computes(client, gadag_request):
    body = post(client, gadag_request).json()
    assert body["result"] == kp.compute_kp(
        gadag_request["dob"],
        gadag_request["tob"],
        latitude=gadag_request["latitude"],
        longitude=gadag_request["longitude"],
        timezone_name=gadag_request["timezone"],
        elevation_m=gadag_request["elevation_m"],
    )  # a model that drops a field fails here
    assert body["versions"] == versions()


def test_kp_returns_twelve_cusps_with_sub_lords(client, gadag_request):
    response = post(client, gadag_request)
    assert response.status_code == 200, response.json()
    result = response.json()["result"]
    assert sorted(result["cusps"], key=int) == [str(number) for number in range(1, 13)]
    assert result["cusps"]["7"]["sub_lord"] in PLANET_NAMES
    assert result["house_system"] == "Placidus"
    assert result["reason_code"] is None


def test_kp_answers_a_polar_birth_with_a_reason_code(client):
    response = post(client, POLAR)
    assert response.status_code == 200, response.json()
    result = response.json()["result"]
    assert (result["reason_code"], result["cusps"]) == ("NO_PLACIDUS", None)
    assert result["planets"]["Moon"]["star_lord"] in PLANET_NAMES


def test_kp_rejects_a_birth_before_1900(client, gadag_request):
    response = post(client, {**gadag_request, "dob": "1899-12-31"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "DATE_OUT_OF_RANGE")


def test_kp_rejects_an_unknown_field(client, gadag_request):
    response = post(client, {**gadag_request, "house_system": "Koch"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")


def test_the_contract_says_kp_does_not_use_the_place_name():
    from jyotish_api.public.models import KpRequest

    described = KpRequest.model_json_schema()["properties"]["place_name"].get("description", "")
    assert "not used" in described
