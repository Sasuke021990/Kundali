from datetime import datetime, timedelta, timezone

import pytest

import ephemeris
from conftest import angle_diff
from ephemeris import (
    BODIES,
    datetime_from_julian_day,
    julian_day,
    lahiri_ayanamsa,
    sidereal_ascendant,
    sidereal_position,
    sun_event,
)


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
    with pytest.raises(ephemeris.EphemerisUnavailableError, match="scripts/fetch_ephemeris.py") as raised:
        ephemeris._load()
    # A server fault, not bad input: it must not be reported to a client as a 400.
    assert not isinstance(raised.value, ValueError)
    assert not (tmp_path / "absent.bsp").exists()
    ephemeris._load.cache_clear()


@pytest.mark.parametrize("body", BODIES)
def test_positions_match_baseline(baseline, body):
    for row in baseline["raw"]:
        longitude, speed = sidereal_position(row["jd"], body)
        old_longitude, old_speed = row["bodies"][body]
        assert angle_diff(longitude, old_longitude) <= 0.01, row["jd"]
        if abs(old_speed) > 0.001:
            assert (speed < 0) == (old_speed < 0), row["jd"]


def test_unknown_body():
    with pytest.raises(ValueError):
        sidereal_position(2451545.0, "Pluto")


def test_ascendant_matches_baseline(baseline):
    for row in baseline["raw"]:
        for item in row["ascendants"]:
            value = sidereal_ascendant(row["jd"], item["latitude"], item["longitude"])
            assert angle_diff(value, item["value"]) <= 0.01, (row["jd"], item["latitude"])


def test_sun_events_match_baseline(baseline):
    for row in baseline["sun_events"]:
        after = datetime.fromisoformat(row["after_utc"])
        place = (row["latitude"], row["longitude"], row["elevation_m"])
        for kind, key in (("rise", "rise_utc"), ("set", "set_utc")):
            old = row[key] and datetime.fromisoformat(row[key])
            if old is None or old - after > timedelta(hours=48):
                with pytest.raises(ValueError):
                    sun_event(after, kind, *place)
            else:
                new = sun_event(after, kind, *place)
                assert abs((new - old).total_seconds()) <= 60, (row, kind)


def test_sun_event_kind_is_rise_or_set():
    with pytest.raises(ValueError):
        sun_event(datetime(2026, 1, 1, tzinfo=timezone.utc), "noon", 15.4, 75.6, 650.0)


def test_values_are_plain_floats():
    longitude, speed = sidereal_position(2451545.0, "Sun")
    node_longitude, node_speed = sidereal_position(2451545.0, "Rahu")
    values = (
        longitude,
        speed,
        node_longitude,
        node_speed,
        lahiri_ayanamsa(2451545.0),
        sidereal_ascendant(2451545.0, 15.4, 75.6),
        julian_day(datetime(2000, 1, 1, tzinfo=timezone.utc)),
    )
    assert [type(value) for value in values] == [float] * len(values)


@pytest.mark.parametrize("elevation_m", [-1000.0, 50000.0, float("nan")])
def test_impossible_elevation_is_a_value_error(elevation_m):
    with pytest.raises(ValueError, match="Elevation must be"):
        sun_event(datetime(2026, 1, 1, tzinfo=timezone.utc), "rise", 15.4, 75.6, elevation_m)


def test_an_out_of_range_moment_is_named_as_a_utc_date():
    with pytest.raises(ValueError) as raised:
        lahiri_ayanamsa(2506400.0)
    message = str(raised.value)
    assert "Julian" not in message
    assert "2150-03-10" in message and "UTC" in message
    assert "1850-01-01" in message and "2149-12-31" in message
