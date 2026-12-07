"""A chart from coordinates, an offset override and typed clock-change errors."""

from __future__ import annotations

import pytest

from kundli import (
    AmbiguousTimeError,
    NonexistentTimeError,
    compute_chart_at,
    get_kundli_json,
    kundli_as_dict,
)

NEW_YORK = {"latitude": 40.7128, "longitude": -74.006, "timezone_name": "America/New_York", "elevation_m": 10}


def chart_at(case, **extra):
    return kundli_as_dict(
        compute_chart_at(
            case["dob"],
            case["tob"],
            latitude=case["latitude"],
            longitude=case["longitude"],
            timezone_name=case["timezone"],
            elevation_m=case["elevation_m"],
            **extra,
        )
    )


def test_coordinates_give_the_same_chart_as_a_place_name(baseline, offline_geocoder):
    case = baseline["charts"][0]
    by_name = get_kundli_json(case["dob"], case["tob"], case["id"])
    by_point = chart_at(case)
    assert by_point["planets"] == by_name["planets"]
    assert by_point["lagna"] == by_name["lagna"]
    assert by_point["metadata"]["coordinates"]["elevation_m"] == case["elevation_m"]
    assert by_point["metadata"]["elevation_assumed"] is False
    assert by_point["metadata"]["utc_offset_minutes"] == 330
    assert "utc_offset_minutes" not in by_name["metadata"]
    assert "elevation_m" not in by_name["metadata"]["coordinates"]


def test_a_chart_without_a_place_name_is_labelled_with_its_coordinates(baseline):
    case = baseline["charts"][0]
    assert chart_at(case)["metadata"]["location"] == "15.4298, 75.6297"
    assert chart_at(case, place_name="Gadag")["metadata"]["location"] == "Gadag"


def test_offset_override_moves_only_the_birth_instant(baseline):
    case = baseline["charts"][0]
    moved = chart_at(case, utc_offset_minutes=291)
    assert moved["metadata"]["utc_datetime"] == "1990-04-02T01:39:00+00:00"
    assert moved["metadata"]["utc_offset_minutes"] == 291
    assert moved["metadata"]["timezone"] == "Asia/Kolkata"


@pytest.mark.parametrize("offset", [841, -841, 5.5, True])
def test_offset_outside_the_world_is_rejected(baseline, offset):
    with pytest.raises(ValueError, match="utc_offset_minutes"):
        chart_at(baseline["charts"][0], utc_offset_minutes=offset)


@pytest.mark.parametrize(
    "dob,tob,error",
    [("2021-11-07", "01:30", AmbiguousTimeError), ("2021-03-14", "02:30", NonexistentTimeError)],
)
def test_clock_changes_raise_typed_errors(dob, tob, error):
    with pytest.raises(error) as raised:
        compute_chart_at(dob, tob, **NEW_YORK)
    if error is AmbiguousTimeError:
        assert raised.value.offsets_minutes == (-240, -300)


def test_an_override_settles_a_repeated_time():
    chart = compute_chart_at("2021-11-07", "01:30", **NEW_YORK, utc_offset_minutes=-300)
    assert chart.birth.utc_datetime.isoformat() == "2021-11-07T06:30:00+00:00"


@pytest.mark.parametrize(
    "change",
    [{"latitude": 91.0}, {"longitude": 181.0}, {"latitude": float("nan")}, {"elevation_m": float("inf")}],
)
def test_impossible_coordinates_are_rejected(change):
    with pytest.raises(ValueError):
        compute_chart_at("1990-04-02", "06:30", **{**NEW_YORK, **change})
