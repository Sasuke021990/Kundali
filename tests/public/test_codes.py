"""The public API returns codes for interpreted fields, not glossed English.

The app owns the words. The server says which case it is.
"""

from __future__ import annotations

import json
import pathlib
import re

import pytest

from ashtakavarga import sav_potency
from jyotish_api.public.codes import (
    DAY_LORD_CODES,
    POTENCY_CODES,
    RISK_CODES,
    SADE_SATI_PHASE_CODES,
    TARA_CODES,
    parse_risk_flag,
    to_codes,
)
from kundli import PLANET_NAMES, RASHI_NAMES, TARA_NAMES, planet_dignity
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
    values = {row["transit_potency"] for row in rows}
    assert values <= set(POTENCY_CODES.values())
    assert all(value == value.upper() for value in values)


def test_every_sign_band_is_a_code(chart):
    bands = chart["ashtakavarga"]["sav_potency"]
    assert len(bands) == 12
    values = set(bands.values())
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


def test_combustion_flag_carries_its_planets():
    flag = parse_risk_flag("COMBUSTION (Mercury, Venus within solar orb)")
    assert flag == {"code": "COMBUSTION", "planets": ["Mercury", "Venus"]}


def test_a_single_combust_planet_still_comes_back_as_a_list():
    flag = parse_risk_flag("COMBUSTION (Mercury within solar orb)")
    assert flag == {"code": "COMBUSTION", "planets": ["Mercury"]}


def test_plain_flag_has_no_planets():
    assert parse_risk_flag("VIPAT_TARA (Unplanned delays / losses)") == {
        "code": "VIPAT_TARA",
        "planets": [],
    }


def test_forecast_day_flags_are_objects(client, chart):
    body = {"natal_chart": chart, "start_date": "2026-12-08", "days": 1}
    day = client.post("/v1/forecast", json=body).json()["result"]["timeline"][0]
    assert day["risk_flags"], "2026-12-08 is a Vipat day; it should carry a flag"
    assert all(isinstance(flag, dict) and "code" in flag for flag in day["risk_flags"])


def test_every_engine_risk_flag_has_a_code():
    """The engine writes these as inline strings, so the guard reads the source.

    Without it, a flag the engine gains is parsed into a code the response
    model rejects, and the first anyone hears of it is a 500 in production.
    """
    source = pathlib.Path(__file__).resolve().parents[2] / "kundli.py"
    emitted = set(
        re.findall(r'risk_flags\.append\(\s*f?"([A-Z_]+) \(', source.read_text(encoding="utf-8"))
    )
    assert emitted == set(RISK_CODES)


def transit_rows(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    result = client.post("/v1/timing", json=body).json()["result"]
    return result["ashtakavarga"]["transit_filter_status"]


def test_transit_filter_is_a_list_with_planet_named(client, chart):
    rows = transit_rows(client, chart)
    assert isinstance(rows, list)
    assert {row["planet"] for row in rows} == {"Jupiter", "Saturn", "Rahu", "Ketu"}
    assert all(row["transit_potency"] == row["transit_potency"].upper() for row in rows)


def test_a_transit_row_keeps_its_sign_and_bindus(client, chart):
    rows = {row["planet"]: row for row in transit_rows(client, chart)}
    assert rows["Jupiter"]["sign"] in RASHI_NAMES.values()
    assert isinstance(rows["Jupiter"]["bindus"], int)


def test_only_the_seven_grahas_have_their_own_bindus(client, chart):
    rows = {row["planet"]: row for row in transit_rows(client, chart)}
    assert rows["Jupiter"].get("planet_bindus") is not None
    assert rows["Rahu"].get("planet_bindus") is None
    assert rows["Ketu"].get("planet_bindus") is None


def test_a_composite_key_splits_on_the_sign_not_the_underscore():
    coded = to_codes({"transit_filter_status": {"Jupiter_in_Pisces": {"sign": "Pisces"}}})
    assert coded["transit_filter_status"] == [{"planet": "Jupiter", "sign": "Pisces"}]


def test_a_response_without_transit_filter_status_is_left_alone():
    assert to_codes({"ashtakavarga": {"total_bindus": 337}}) == {
        "ashtakavarga": {"total_bindus": 337}
    }


def test_active_dasha_reports_its_periods_and_next_lords(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    dasha = client.post("/v1/timing", json=body).json()["result"]["active_dasha"]
    assert set(dasha["periods"]) == {"mahadasha", "antardasha", "pratyantardasha"}
    assert dasha["periods"]["mahadasha"]["start"] < dasha["periods"]["mahadasha"]["end"]
    assert dasha["next_lords"]["mahadasha"] in PLANET_NAMES


def test_the_new_dasha_fields_are_optional_in_the_contract():
    """An app built against this contract must survive a server rollback.

    Both fields are additive, so nothing requires them: a client that treats
    them as present would break against a build that predates them.
    """
    schema = json.loads(
        pathlib.Path(__file__).resolve().parents[2].joinpath(
            "jyotish_api/public/openapi.v1.json"
        ).read_text(encoding="utf-8")
    )
    active_dasha = schema["components"]["schemas"]["ActiveDasha"]
    assert {"periods", "next_lords"} <= set(active_dasha["properties"])
    required = active_dasha.get("required", [])
    assert "periods" not in required
    assert "next_lords" not in required


def _committed_schemas() -> dict:
    return json.loads(
        pathlib.Path(__file__).resolve().parents[2].joinpath(
            "jyotish_api/public/openapi.v1.json"
        ).read_text(encoding="utf-8")
    )["components"]["schemas"]


def test_the_match_verdict_is_a_code():
    """Best to worst, in the engine's own order rather than sorted.

    The four are a ranking (`compatibility.py:529-535`), so alphabetical order
    would scramble it and leave the app's band list reading out of sequence.
    """
    assert _committed_schemas()["GunMilan"]["properties"]["verdict"]["enum"] == [
        "EXCELLENT",
        "GOOD_AND_FAVORABLE",
        "ACCEPTABLE_WITH_DOSHA_REMEDIES",
        "NOT_RECOMMENDED",
    ]


@pytest.mark.parametrize(
    ("model", "field", "expected"),
    [
        # Varna is a ranked scale, highest first, as `_get_varna` returns it.
        ("VarnaKoota", "male_varna", ["Brahmin", "Kshatriya", "Vaishya", "Shudra"]),
        (
            "VashyaKoota",
            "male_vashya",
            ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"],
        ),
        ("GanaKoota", "male_gana", ["Deva", "Manushya", "Rakshasa"]),
        ("NadiKoota", "male_nadi", ["Aadi", "Antya", "Madhya"]),
    ],
)
def test_every_match_category_is_a_code(model, field, expected):
    """Both sides of the pair, so closing only one of them cannot pass."""
    properties = _committed_schemas()[model]["properties"]
    assert properties[field]["enum"] == expected
    assert properties[field.replace("male_", "female_", 1)]["enum"] == expected


def test_the_yoni_is_one_of_the_engine_fourteen():
    from compatibility import YONI_MAP

    assert _committed_schemas()["YoniKoota"]["properties"]["male_yoni"]["enum"] == sorted(
        set(YONI_MAP.values())
    )


def test_the_moon_lord_of_a_match_is_a_planet():
    """It is a graha, so it is strictly validated like every other planet."""
    enum = _committed_schemas()["GrahaMaitriKoota"]["properties"]["male_moon_lord"]["enum"]
    assert set(enum) == set(PLANET_NAMES)


@pytest.mark.parametrize(
    ("model", "field"),
    [
        ("GunMilan", "verdict"),
        ("VarnaKoota", "male_varna"),
        ("VashyaKoota", "male_vashya"),
        ("YoniKoota", "male_yoni"),
        ("GanaKoota", "male_gana"),
        ("NadiKoota", "male_nadi"),
    ],
)
def test_every_match_code_stays_open_at_runtime(model, field):
    """A value a later engine adds costs one missing word, not the whole answer.

    The marker is what `mobile/scripts/generate-api.mjs` strips the `enum` from
    on its way into the app's runtime validator. The moon lord is deliberately
    absent from this list: a graha is one of nine and stays strict.
    """
    assert _committed_schemas()[model]["properties"][field]["x-open-enum"] is True


def test_the_two_free_fields_of_a_match_are_left_open():
    """Neither is a case, so neither has a set to close.

    `relative_position` is two counts joined by a slash and
    `cancellation_reason` is prose, so closing either would invent a vocabulary
    the engine does not have.
    """
    schemas = _committed_schemas()
    assert "enum" not in schemas["BhakootKoota"]["properties"]["relative_position"]
    assert "enum" not in str(schemas["ManglikPerson"]["properties"]["cancellation_reason"])
