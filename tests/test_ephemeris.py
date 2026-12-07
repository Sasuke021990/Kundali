from datetime import datetime, timezone

import pytest

import ephemeris
from conftest import angle_diff
from ephemeris import datetime_from_julian_day, julian_day, lahiri_ayanamsa


def test_julian_day_j2000():
    moment = datetime(2000, 1, 1, 12, tzinfo=timezone.utc)
    assert julian_day(moment) == pytest.approx(2451545.0, abs=1e-9)


def test_julian_day_round_trip():
    moment = datetime(1900, 1, 2, 6, 38, 30, tzinfo=timezone.utc)
    again = datetime_from_julian_day(julian_day(moment))
    assert abs((again - moment).total_seconds()) < 0.001


def test_naive_datetime_is_refused():
    with pytest.raises(ValueError):
        julian_day(datetime(2000, 1, 1, 12))


def test_ayanamsa_matches_baseline(baseline):
    for row in baseline["raw"]:
        assert angle_diff(lahiri_ayanamsa(row["jd"]), row["ayanamsa"]) <= 0.01, row["jd"]


def test_ayanamsa_matches_published_1956_value():
    assert lahiri_ayanamsa(2435553.5) == pytest.approx(23.2502, abs=0.006)


@pytest.mark.parametrize("jd", [2396758.0, 2506400.0])  # 1849 and 2150
def test_out_of_range_is_a_value_error(jd):
    with pytest.raises(ValueError, match="supported ephemeris range"):
        lahiri_ayanamsa(jd)


def test_missing_kernel_names_the_fetch_script(monkeypatch, tmp_path):
    monkeypatch.setattr(ephemeris, "EPHEMERIS_PATH", tmp_path / "absent.bsp")
    ephemeris._load.cache_clear()
    with pytest.raises(ValueError, match="scripts/fetch_ephemeris.py"):
        ephemeris._load()
    assert not (tmp_path / "absent.bsp").exists()
    ephemeris._load.cache_clear()
