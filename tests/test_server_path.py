"""The server path draws nothing and looks nothing up outside."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import pytest

import ephemeris
import kundli
import panchanga


def fail(*_args, **_kwargs):
    raise AssertionError("must not be called")


def test_engine_import_loads_no_drawing_or_geocoding_library():
    code = (
        "import sys, jyotish_api.service; "
        "print([m for m in ('matplotlib', 'geopy') if m in sys.modules])"
    )
    assert subprocess.check_output([sys.executable, "-c", code], text=True).strip() == "[]"


def test_png_chart_still_renders(offline_geocoder, tmp_path):
    path = kundli.generate_kundli_chart("1990-04-02", "06:30", "gadag", str(tmp_path / "k.png"))
    assert Path(path).stat().st_size > 10_000


def test_forecast_without_panchanga_needs_no_sunrise_or_elevation(baseline, monkeypatch):
    monkeypatch.setattr(panchanga, "_elevation_m", fail)
    monkeypatch.setattr(ephemeris, "sun_event", fail)
    result = kundli.generate_forecast_window(
        baseline["charts"][0]["chart"], "2027-01-01", days=3, include_panchanga=False
    )
    assert [("daily_panchanga" in row) for row in result["timeline"]] == [False, False, False]


def test_forecast_keeps_panchanga_by_default(baseline, offline_elevation):
    result = kundli.generate_forecast_window(baseline["charts"][0]["chart"], "2027-01-01", days=2)
    assert all(row["daily_panchanga"] for row in result["timeline"])


@pytest.mark.parametrize(
    "call",
    [lambda: kundli._geocode_location("Hubli"), lambda: panchanga._elevation_m(1.25, 2.5)],
    ids=["geocoder", "elevation"],
)
def test_offline_switch_blocks_outside_lookups(monkeypatch, call):
    monkeypatch.setenv("JYOTISH_OFFLINE", "1")
    with pytest.raises(kundli.ExternalLookupDisabled):
        call()


def test_one_timezone_finder_serves_every_lookup():
    assert kundli._timezone_finder() is kundli._timezone_finder()
