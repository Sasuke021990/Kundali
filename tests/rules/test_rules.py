"""Rules of the system, checked against what the texts require.

The Ashtakavarga tables are checked against Jagannatha Hora; see README.md for
the rules still waiting for a source.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from ashtakavarga import compute_ashtakavarga
from kundli import compute_chart_at, kundli_as_dict

JHORA_ASHTAKAVARGA = Path(__file__).parent / "jhora_ashtakavarga.json"


def chart_for(case):
    return kundli_as_dict(
        compute_chart_at(
            case["dob"],
            case["tob"],
            latitude=case["latitude"],
            longitude=case["longitude"],
            timezone_name=case["timezone"],
            elevation_m=case["elevation_m"],
        )
    )


def test_sarvashtakavarga_of_every_baseline_chart_totals_337(baseline):
    for case in baseline["charts"]:
        result = compute_ashtakavarga(chart_for(case))
        assert sum(result["sarvashtakavarga"].values()) == 337, case["id"]


@pytest.fixture(params=[c["id"] for c in json.loads(JHORA_ASHTAKAVARGA.read_text(encoding="utf-8"))["cases"]])
def ashtakavarga_case(request, baseline):
    """One birth: the grids Jagannatha Hora showed, and the engine's grids for it."""
    reference = json.loads(JHORA_ASHTAKAVARGA.read_text(encoding="utf-8"))
    expected = next(c for c in reference["cases"] if c["id"] == request.param)
    birth = next(c for c in baseline["charts"] if c["id"] == request.param)
    return expected, compute_ashtakavarga(chart_for(birth))


def test_bhinnashtakavarga_matches_jagannatha_hora(ashtakavarga_case):
    expected, engine = ashtakavarga_case
    mismatches = {
        f"{planet} in {sign}": {"engine": engine["bhinnashtakavarga"][planet][sign], "jhora": value}
        for planet, grid in expected["bhinnashtakavarga"].items()
        for sign, value in grid.items()
        if engine["bhinnashtakavarga"][planet][sign] != value
    }
    assert mismatches == {}


def test_sarvashtakavarga_matches_jagannatha_hora(ashtakavarga_case):
    expected, engine = ashtakavarga_case
    mismatches = {
        sign: {"engine": engine["sarvashtakavarga"][sign], "jhora": value}
        for sign, value in expected["sarvashtakavarga"].items()
        if engine["sarvashtakavarga"][sign] != value
    }
    assert mismatches == {}
