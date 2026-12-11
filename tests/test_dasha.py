"""The dated Vimshottari table, and the running triple that reads it."""

from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from kundli import (
    DASHA_ORDER,
    DASHA_YEARS,
    NAKSHATRA_SPAN,
    VIMSHOTTARI_YEAR_DAYS,
    _antardashas,
    _calculate_vimshottari_triple,
    get_dasha_table,
    vimshottari_periods,
)

REFERENCE = Path(__file__).parent / "reference" / "jhora.json"
CASE_IDS = ["gadag", "hubli", "london", "newyork"]
A_SECOND = 1.0


def _birth(baseline: dict, case_id: str) -> tuple[float, datetime]:
    """The natal Moon and the birth instant of a recorded chart."""
    chart = next(c for c in baseline["charts"] if c["id"] == case_id)["chart"]
    moon = chart["planets"]["Moon"]["total_degree"]
    born = datetime.fromisoformat(chart["metadata"]["utc_datetime"])
    return moon, born.astimezone(timezone.utc)


def _span_seconds(period: dict) -> float:
    return (period["end"] - period["start"]).total_seconds()


def _holding(periods: list[dict], moment: datetime) -> dict:
    """The period holding ``moment``, by the half-open rule."""
    return next(p for p in periods if p["start"] <= moment < p["end"])


@pytest.fixture
def gadag(baseline) -> tuple[float, datetime]:
    return _birth(baseline, "gadag")


def test_the_first_mahadasha_is_the_birth_nakshatra_lord_and_starts_before_birth(gadag):
    moon, birth_utc = gadag
    first = vimshottari_periods(moon, birth_utc)[0]
    # jhora.json has Jupiter following, and Rahu precedes Jupiter in the order.
    assert first["lord"] == "Rahu"
    assert first["start"] < birth_utc < first["end"]


def test_the_mahadashas_follow_the_vimshottari_order_with_their_full_spans(gadag):
    table = vimshottari_periods(*gadag)
    assert len(table) == 9
    opens = DASHA_ORDER.index(table[0]["lord"])
    assert [row["lord"] for row in table] == [
        DASHA_ORDER[(opens + step) % 9] for step in range(9)
    ]
    for row in table:
        wanted = DASHA_YEARS[row["lord"]] * VIMSHOTTARI_YEAR_DAYS * 86400.0
        assert abs(_span_seconds(row) - wanted) <= A_SECOND, row["lord"]
    for row, following in zip(table, table[1:]):
        assert row["end"] == following["start"]


def test_each_mahadasha_holds_nine_antardashas_that_fill_it(gadag):
    for row in vimshottari_periods(*gadag):
        subs = row["antardashas"]
        assert len(subs) == 9
        opens = DASHA_ORDER.index(row["lord"])
        assert [sub["lord"] for sub in subs] == [
            DASHA_ORDER[(opens + step) % 9] for step in range(9)
        ]
        assert subs[0]["start"] == row["start"]
        assert subs[-1]["end"] == row["end"]
        for sub, following in zip(subs, subs[1:]):
            assert sub["end"] == following["start"]
        for sub in subs:
            share = DASHA_YEARS[sub["lord"]] / 120.0
            assert abs(_span_seconds(sub) - _span_seconds(row) * share) <= A_SECOND


def test_the_table_ends_a_full_cycle_after_it_starts(gadag):
    table = vimshottari_periods(*gadag)
    whole = (table[-1]["end"] - table[0]["start"]).total_seconds()
    assert abs(whole - 120.0 * VIMSHOTTARI_YEAR_DAYS * 86400.0) <= A_SECOND


def test_the_table_extends_to_hold_a_date_in_a_later_cycle(baseline):
    moon, birth_utc = _birth(baseline, "mumbai1900")
    until = datetime(2026, 12, 8, tzinfo=timezone.utc)
    table = vimshottari_periods(moon, birth_utc, until)
    assert len(table) == 18
    assert table[0]["lord"] == table[9]["lord"]
    assert _holding(table, until)["lord"] in DASHA_ORDER


@pytest.mark.skipif(
    not REFERENCE.is_file(), reason="tests/reference/jhora.json not provided"
)
@pytest.mark.parametrize("case_id", CASE_IDS)
def test_the_first_boundary_matches_jagannatha_hora(baseline, case_id):
    cases = json.loads(REFERENCE.read_text(encoding="utf-8"))["cases"]
    expected = next(case for case in cases if case["id"] == case_id)
    birth = next(c for c in baseline["charts"] if c["id"] == case_id)
    table = vimshottari_periods(*_birth(baseline, case_id))
    change = table[0]["end"].astimezone(ZoneInfo(birth["timezone"])).date()
    wanted = date.fromisoformat(expected["first_mahadasha_end"])
    assert abs((change - wanted).days) <= 1, (change.isoformat(), expected)
    assert table[1]["lord"] == expected["next_mahadasha_lord"]


def test_a_moon_on_a_nakshatra_boundary_opens_that_nakshatras_lord():
    birth_utc = datetime(1990, 4, 2, 1, 0, tzinfo=timezone.utc)
    table = vimshottari_periods(NAKSHATRA_SPAN, birth_utc)
    assert table[0]["lord"] == "Venus"
    assert table[0]["start"] == birth_utc
    wanted = DASHA_YEARS["Venus"] * VIMSHOTTARI_YEAR_DAYS * 86400.0
    assert abs(_span_seconds(table[0]) - wanted) <= A_SECOND


@pytest.mark.parametrize(
    "days", [0, 1, 365, 2000, 7000, 12000, 18000, 25000, 30000, 36500]
)
def test_the_running_triple_agrees_with_the_table(gadag, days):
    moon, birth_utc = gadag
    target = birth_utc + timedelta(days=days)
    triple = _calculate_vimshottari_triple(moon, birth_utc, target, "UTC")
    maha = _holding(vimshottari_periods(moon, birth_utc, target), target)
    antar = _holding(maha["antardashas"], target)
    assert triple["mahadasha"] == maha["lord"]
    assert triple["antardasha"] == antar["lord"]


def test_a_boundary_instant_belongs_to_the_later_period(gadag):
    moon, birth_utc = gadag
    table = vimshottari_periods(moon, birth_utc)
    boundary = table[0]["end"]
    triple = _calculate_vimshottari_triple(moon, birth_utc, boundary, "UTC")
    assert triple["mahadasha"] == table[1]["lord"]


def test_the_birth_moment_itself_resolves(gadag):
    moon, birth_utc = gadag
    triple = _calculate_vimshottari_triple(moon, birth_utc, birth_utc, "UTC")
    first = vimshottari_periods(moon, birth_utc)[0]
    assert triple["mahadasha"] == first["lord"]
    assert triple["antardasha"] == _holding(first["antardashas"], birth_utc)["lord"]


@pytest.fixture
def gadag_chart(baseline) -> dict:
    return next(c for c in baseline["charts"] if c["id"] == "gadag")["chart"]


def test_a_moon_one_ulp_below_a_nakshatra_boundary_still_resolves():
    birth_utc = datetime(1990, 4, 2, 1, 0, tzinfo=timezone.utc)
    for moon in (66.66666666666666, 13.333333333333332, 359.99999999999994):
        first = vimshottari_periods(moon, birth_utc)[0]
        assert first["start"] <= birth_utc < first["end"], moon
        triple = _calculate_vimshottari_triple(moon, birth_utc, birth_utc, "UTC")
        assert triple["mahadasha"] == first["lord"], moon


def test_a_dasha_table_refuses_an_as_of_moment_before_the_first_period(gadag_chart):
    with pytest.raises(ValueError, match="precede"):
        get_dasha_table(gadag_chart, "1980-01-01")


def test_a_dasha_table_explains_an_unknown_timezone(gadag_chart):
    chart = {**gadag_chart, "metadata": {**gadag_chart["metadata"], "timezone": "Mars/Olympus"}}
    with pytest.raises(ValueError, match="Mars/Olympus"):
        get_dasha_table(chart, "2026-12-08")


def test_every_boundary_of_a_sub_minute_offset_birth_is_a_legal_timestamp(baseline):
    """Asia/Kolkata was +05:21:10 until 1906, and ISO-8601 has no offset seconds."""
    chart = next(c for c in baseline["charts"] if c["id"] == "mumbai1900")["chart"]
    table = get_dasha_table(chart, "2026-12-08")
    stamps = [table["as_of"]] + [
        edge
        for row in table["mahadashas"]
        for period in [row, *row["antardashas"]]
        for edge in (period["start"], period["end"])
    ]
    for stamp in stamps:
        offset = datetime.fromisoformat(stamp).utcoffset()
        assert offset is not None and offset.total_seconds() % 60 == 0, stamp


def test_a_pratyantardasha_boundary_belongs_to_the_later_sub_period(gadag):
    moon, birth_utc = gadag
    antardasha = vimshottari_periods(moon, birth_utc)[1]["antardashas"][3]
    pratyantars = _antardashas(antardasha["lord"], antardasha["start"], antardasha["end"])
    for period in pratyantars[1:]:
        triple = _calculate_vimshottari_triple(moon, birth_utc, period["start"], "UTC")
        assert triple["pratyantardasha"] == period["lord"], period["start"]


def test_an_as_of_earlier_on_the_birth_day_than_the_birth_reads_as_the_birth(gadag_chart):
    # A Moon in Ashwini that has crossed just over Ketu-Ketu's share of it: the
    # first antardasha ends at 04:30 on the birth day, two hours before the
    # 06:30 birth, and the as-of moment of 04:00 falls inside it.
    ketu_days = DASHA_YEARS["Ketu"] * VIMSHOTTARI_YEAR_DAYS
    crossed = DASHA_YEARS["Ketu"] / 120.0 + (2.0 / 24.0) / ketu_days
    chart = json.loads(json.dumps(gadag_chart))
    chart["planets"]["Moon"]["total_degree"] = crossed * NAKSHATRA_SPAN
    table = get_dasha_table(chart, "1990-04-02", "04:00")
    rows = [row for md in table["mahadashas"] for row in [md, *md["antardashas"]]]
    assert not any(row["is_current"] and row["ended_before_birth"] for row in rows)
    current = [row["lord"] for row in rows if row["is_current"]]
    assert current == ["Ketu", "Venus"]
