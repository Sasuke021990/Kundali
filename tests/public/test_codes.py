"""The public API returns codes for interpreted fields, not glossed English.

The app owns the words. The server says which case it is.
"""

from __future__ import annotations

import pytest

from ashtakavarga import sav_potency
from jyotish_api.public.codes import (
    DAY_LORD_CODES,
    POTENCY_CODES,
    SADE_SATI_PHASE_CODES,
    TARA_CODES,
    to_codes,
)
from kundli import PLANET_NAMES, TARA_NAMES, planet_dignity
from panchanga import VARA_LORDS
from saturn_cycles import SADE_SATI_PHASES

GADAG_DAY = {
    # A Monday, so the day lord is the Moon.
    "date": "1990-04-02",
    "latitude": 15.4298,
    "longitude": 75.6297,
    "elevation_m": 654.0,
    "timezone": "Asia/Kolkata",
}


def test_tara_bala_is_a_code(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    data = client.post("/v1/timing", json=body).json()["result"]
    assert data["daily_lunar_trigger"]["tara_bala"] == "VIPAT"


def test_day_lord_is_a_code(client):
    data = client.post("/v1/panchanga", json=GADAG_DAY).json()["result"]
    assert data["daily_panchanga"]["solar_day"]["day_lord"] == "MOON"


def test_transit_potency_is_a_code(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    data = client.post("/v1/timing", json=body).json()["result"]
    rows = data["ashtakavarga"]["transit_filter_status"]
    values = {row["transit_potency"] for row in rows.values()}
    assert values <= set(POTENCY_CODES.values())
    assert all(value == value.upper() for value in values)


def test_sade_sati_phase_is_a_code(client, chart):
    body = {"natal_chart": chart, "as_of_date": "2003-01-01"}
    data = client.post("/v1/saturn-cycles", json=body).json()["result"]
    assert data["sade_sati"]["current_phase"] in set(SADE_SATI_PHASE_CODES.values())


def test_place_name_is_not_rewritten():
    payload = {
        "place": {"name": "Moon (Monday)"},
        "daily_panchanga": {"solar_day": {"day_lord": "Moon (Monday)"}},
    }
    coded = to_codes(payload)
    assert coded["place"]["name"] == "Moon (Monday)"
    assert coded["daily_panchanga"]["solar_day"]["day_lord"] == "MOON"


def test_to_codes_leaves_the_payload_it_was_given_alone():
    payload = {"daily_lunar_trigger": {"tara_bala": TARA_NAMES[2]}}
    to_codes(payload)
    assert payload["daily_lunar_trigger"]["tara_bala"] == TARA_NAMES[2]


def test_to_codes_skips_a_path_the_payload_does_not_have():
    assert to_codes({"unrelated": 1}) == {"unrelated": 1}


def test_every_engine_value_has_a_code():
    assert set(TARA_CODES) == set(TARA_NAMES)
    assert set(POTENCY_CODES) == {sav_potency(bindus) for bindus in range(0, 57)}
    assert set(SADE_SATI_PHASE_CODES) == set(SADE_SATI_PHASES.values())
    assert set(DAY_LORD_CODES) == {f"{lord} ({vara})" for lord, vara in VARA_LORDS}


@pytest.mark.parametrize("name", PLANET_NAMES)
def test_dignity_never_leaves_the_typed_set(name):
    from jyotish_api.public.codes import DIGNITIES

    assert {planet_dignity(name, sign) for sign in range(1, 13)} <= set(DIGNITIES)
