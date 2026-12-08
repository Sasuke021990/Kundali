"""POST /v1/dasha."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from kundli import DASHA_ORDER


def post(client, body):
    return client.post("/v1/dasha", json=body)


def test_dasha_returns_nine_mahadashas_each_with_nine_antardashas(client, chart):
    response = post(client, {"natal_chart": chart})
    assert response.status_code == 200, response.json()
    result = response.json()["result"]
    assert result["system"] == "Vimshottari"
    assert len(result["mahadashas"]) == 9
    for row in result["mahadashas"]:
        assert row["lord"] in DASHA_ORDER
        assert len(row["antardashas"]) == 9


def test_exactly_one_mahadasha_and_one_antardasha_are_current(client, chart):
    result = post(client, {"natal_chart": chart}).json()["result"]
    running = [row for row in result["mahadashas"] if row["is_current"]]
    assert len(running) == 1
    inside = [sub for sub in running[0]["antardashas"] if sub["is_current"]]
    assert len(inside) == 1
    assert (
        datetime.fromisoformat(running[0]["start"])
        <= datetime.fromisoformat(inside[0]["start"])
        < datetime.fromisoformat(running[0]["end"])
    )
    elsewhere = [
        sub
        for row in result["mahadashas"]
        if not row["is_current"]
        for sub in row["antardashas"]
        if sub["is_current"]
    ]
    assert elsewhere == []


def test_the_first_mahadasha_is_marked_as_started_before_birth(client, chart):
    rows = post(client, {"natal_chart": chart}).json()["result"]["mahadashas"]
    assert (rows[0]["started_before_birth"], rows[0]["ended_before_birth"]) == (True, False)
    assert (rows[8]["started_before_birth"], rows[8]["ended_before_birth"]) == (False, False)
    assert rows[0]["antardashas"][0]["ended_before_birth"] is True


def test_an_as_of_date_moves_which_period_is_current(client, chart):
    def current(body):
        rows = post(client, body).json()["result"]["mahadashas"]
        return next(row["lord"] for row in rows if row["is_current"])

    assert current({"natal_chart": chart, "as_of_date": "2026-12-08"}) != current(
        {"natal_chart": chart, "as_of_date": "2080-01-01"}
    )


def every_stamp(result: dict) -> list[str]:
    return [result["as_of"]] + [
        edge
        for row in result["mahadashas"]
        for period in [row, *row["antardashas"]]
        for edge in (period["start"], period["end"])
    ]


def test_boundaries_carry_the_birth_places_utc_offset(client, london_chart):
    result = post(client, {"natal_chart": london_chart}).json()["result"]
    zone = ZoneInfo(london_chart["metadata"]["timezone"])
    stamps = every_stamp(result)
    for stamp in stamps:
        moment = datetime.fromisoformat(stamp)
        assert moment.utcoffset() == moment.astimezone(zone).utcoffset(), stamp
    assert {"+00:00", "+01:00"} <= {stamp[-6:] for stamp in stamps}


def test_every_boundary_is_a_timestamp_any_client_can_parse(client, mumbai1900_chart):
    """Asia/Kolkata was +05:21:10 until 1906, and ISO-8601 has no offset seconds."""
    result = post(client, {"natal_chart": mumbai1900_chart}).json()["result"]
    for stamp in every_stamp(result):
        offset = datetime.fromisoformat(stamp).utcoffset()
        assert offset is not None and offset.total_seconds() % 60 == 0, stamp
        assert stamp[-6] in "+-" and len(stamp) == 25, stamp


def test_dasha_rejects_an_as_of_date_before_birth(client, chart):
    response = post(client, {"natal_chart": chart, "as_of_date": "1980-01-01"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "DATE_OUT_OF_RANGE")


def test_dasha_rejects_an_unknown_field(client, chart):
    response = post(client, {"natal_chart": chart, "depth": "pratyantardasha"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")
