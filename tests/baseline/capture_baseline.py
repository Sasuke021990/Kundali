"""Record the pre-migration engine's outputs.

This ran once, inside an image that still had the old ephemeris library, and
produced ``engine_baseline.json``. It is kept as the record of how those
numbers were made. It does not run against the migrated code.
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import swisseph as swe  # noqa: E402

import kundli  # noqa: E402
import panchanga  # noqa: E402

OUTPUT = Path(__file__).with_name("engine_baseline.json")

# id, dob, tob, latitude, longitude, elevation_m, timezone, country
CASES = (
    ("gadag", "1990-04-02", "06:30", 15.4298, 75.6297, 654.0, "Asia/Kolkata", "India"),
    ("hubli", "1998-04-10", "17:25", 15.3647, 75.1240, 671.0, "Asia/Kolkata", "India"),
    ("bengaluru", "1990-01-15", "14:30", 12.9716, 77.5946, 920.0, "Asia/Kolkata", "India"),
    ("mumbai1900", "1900-01-02", "12:00", 19.0760, 72.8777, 14.0, "Asia/Kolkata", "India"),
    ("london", "1975-06-21", "04:10", 51.5074, -0.1278, 11.0, "Europe/London", "United Kingdom"),
    ("newyork", "1955-11-03", "23:45", 40.7128, -74.0060, 10.0, "America/New_York", "United States"),
    ("sydney", "2005-12-31", "00:05", -33.8688, 151.2093, 58.0, "Australia/Sydney", "Australia"),
    ("quito", "2024-02-29", "18:00", -0.1807, -78.4678, 2850.0, "America/Guayaquil", "Ecuador"),
    ("tromso", "1988-03-20", "09:00", 69.6492, 18.9553, 10.0, "Europe/Oslo", "Norway"),
    ("longyearbyen", "1995-10-05", "12:00", 78.2232, 15.6267, 10.0, "Arctic/Longyearbyen", "Svalbard"),
)
ASCENDANT_LATITUDES = (0.0, 13.0, 51.5, 69.65, 78.22, -33.9)
ASCENDANT_LONGITUDE = 75.6


def _geocode(query: str):
    case = next(item for item in CASES if item[0] == query)
    return kundli.LocationDetails(query, query, case[3], case[4], case[7])


def _raw_rows() -> list[dict]:
    days = [2451545.0, 2435553.5]
    jd = 2415020.5
    while jd < 2506000.0:
        days.append(jd)
        jd += 1131.37
    rows = []
    for jd in days:
        swe.set_sid_mode(swe.SIDM_LAHIRI)
        bodies = {}
        for name, _abbr, body_id in kundli.GRAHA_BODIES:
            bodies[name] = list(kundli._calculate_body(jd, name, body_id))
        rows.append(
            {
                "jd": jd,
                "ayanamsa": swe.get_ayanamsa_ut(jd),
                "bodies": bodies,
                "ascendants": [
                    {
                        "latitude": latitude,
                        "longitude": ASCENDANT_LONGITUDE,
                        "value": kundli._calculate_ascendant(jd, latitude, ASCENDANT_LONGITUDE),
                    }
                    for latitude in ASCENDANT_LATITUDES
                ],
            }
        )
    return rows


def _event(after: datetime, flag: int, longitude: float, latitude: float, elevation: float):
    try:
        return panchanga._sun_event(after, flag, longitude, latitude, elevation).isoformat()
    except ValueError:
        return None


def _sun_rows() -> list[dict]:
    rows = []
    for case in CASES:
        latitude, longitude, elevation = case[3], case[4], case[5]
        for month in range(1, 13):
            after = datetime(2026, month, 5, tzinfo=timezone.utc)
            rows.append(
                {
                    "latitude": latitude,
                    "longitude": longitude,
                    "elevation_m": elevation,
                    "after_utc": after.isoformat(),
                    "rise_utc": _event(after, swe.CALC_RISE, longitude, latitude, elevation),
                    "set_utc": _event(after, swe.CALC_SET, longitude, latitude, elevation),
                }
            )
    return rows


def _chart_rows() -> list[dict]:
    rows = []
    for ident, dob, tob, latitude, longitude, elevation, zone, country in CASES:
        chart = kundli.get_kundli_json(dob, tob, ident)
        rows.append(
            {
                "id": ident,
                "dob": dob,
                "tob": tob,
                "latitude": latitude,
                "longitude": longitude,
                "elevation_m": elevation,
                "timezone": zone,
                "country": country,
                "chart": chart,
                "timing": kundli.get_timing_telemetry(chart, "2026-12-07", "09:00"),
            }
        )
    return rows


def _geocentric_limbs(sunrise_iso: str) -> dict:
    moment = datetime.fromisoformat(sunrise_iso)
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    flags = swe.FLG_MOSEPH | swe.FLG_SIDEREAL
    sun = swe.calc_ut(panchanga._jd(moment), swe.SUN, flags)[0][0] % 360.0
    moon = swe.calc_ut(panchanga._jd(moment), swe.MOON, flags)[0][0] % 360.0
    elongation = (moon - sun) % 360.0
    return {
        "tithi": panchanga._slot(elongation, 12.0, 30),
        "nakshatra": panchanga._slot(moon, 360.0 / 27.0, 27),
        "yoga": panchanga._slot(sun + moon, 360.0 / 27.0, 27),
        "karana": panchanga._slot(elongation, 6.0, 60),
    }


def _panchanga_rows() -> list[dict]:
    rows = []
    for ident, _dob, _tob, latitude, longitude, elevation, zone, _country in CASES:
        for date in ("2026-10-15", "2026-12-07"):
            row = {"id": ident, "date": date, "result": None, "error": None, "geocentric_sunrise": None}
            try:
                result = panchanga.get_daily_panchanga(
                    date,
                    latitude=latitude,
                    longitude=longitude,
                    elevation_m=elevation,
                    timezone_name=zone,
                )
            except ValueError as exc:
                row["error"] = str(exc)
            else:
                row["result"] = result
                row["geocentric_sunrise"] = _geocentric_limbs(
                    result["daily_panchanga"]["solar_day"]["sunrise"]
                )
            rows.append(row)
    return rows


def main() -> None:
    kundli._geocode_location = _geocode
    payload = {
        "raw": _raw_rows(),
        "sun_events": _sun_rows(),
        "charts": _chart_rows(),
        "panchanga": _panchanga_rows(),
    }
    OUTPUT.write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8")
    errors = [row for row in payload["panchanga"] if row["error"]]
    no_rise = [row for row in payload["sun_events"] if row["rise_utc"] is None]
    print(
        f"raw={len(payload['raw'])} sun_events={len(payload['sun_events'])} "
        f"charts={len(payload['charts'])} panchanga={len(payload['panchanga'])} "
        f"panchanga_errors={len(errors)} rise_missing={len(no_rise)}"
    )
    for row in errors:
        print(row["id"], row["date"], row["error"])


if __name__ == "__main__":
    main()
