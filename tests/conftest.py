"""Shared fixtures. Tests never use the network."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

BASELINE_PATH = Path(__file__).parent / "baseline" / "engine_baseline.json"


@pytest.fixture(scope="session")
def baseline() -> dict:
    """Outputs recorded from the engine before the ephemeris migration."""
    return json.loads(BASELINE_PATH.read_text(encoding="utf-8"))


def angle_diff(first: float, second: float) -> float:
    """Shortest arc between two longitudes, in degrees."""
    return abs((first - second + 180.0) % 360.0 - 180.0)


def near_edge(degree: float, span: float, tol: float = 0.01) -> bool:
    """True when ``degree`` is within ``tol`` of a multiple of ``span``."""
    remainder = degree % span
    return min(remainder, span - remainder) <= tol


@pytest.fixture
def offline_geocoder(baseline, monkeypatch):
    """Resolve a baseline case id to its coordinates instead of calling Nominatim."""
    import kundli

    cases = {case["id"]: case for case in baseline["charts"]}

    def resolve(query: str):
        case = cases[query]
        return kundli.LocationDetails(
            query, query, case["latitude"], case["longitude"], case["country"]
        )

    monkeypatch.setattr(kundli, "_geocode_location", resolve)


@pytest.fixture
def offline_elevation(monkeypatch):
    """Answer elevation lookups without the network."""
    import panchanga

    monkeypatch.setattr(panchanga, "_elevation_m", lambda latitude, longitude: 600.0)
