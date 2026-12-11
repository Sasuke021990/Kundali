"""Shared calls used by the HTTP APIs and the MCP servers."""

from __future__ import annotations

from typing import Any

from ashtakavarga import get_ashtakavarga_json
from kp import compute_kp
from navamsha import get_navamsha_json
from panchanga import get_daily_panchanga
from saturn_cycles import get_saturn_cycles
from kundli import (
    _load_natal_chart,
    generate_forecast_window,
    get_compatibility_json,
    get_dasha_table,
    get_kundli_json,
    get_timing_telemetry,
    get_transit_scan,
)


def build_kundli(dob: str, tob: str, location: str) -> dict[str, Any]:
    """Return the natal chart dict from birth date, time, and place."""
    chart = get_kundli_json(dob, tob, location, as_string=False)
    if not isinstance(chart, dict):
        raise ValueError("Kundli calculation did not return a chart object.")
    return chart


def resolve_natal_chart(
    natal_chart: dict[str, Any] | str | None,
    dob: str | None,
    tob: str | None,
    location: str | None,
) -> dict[str, Any]:
    """Use a supplied chart, or calculate one from birth details."""
    if natal_chart is not None:
        if isinstance(natal_chart, dict):
            return natal_chart
        return _load_natal_chart(natal_chart)
    if dob and tob and location:
        return build_kundli(dob, tob, location)
    raise ValueError(
        "Provide natal_chart, or all three of dob, tob, and location. "
        "dob is YYYY-MM-DD, tob is HH:MM, and location is a place name."
    )


def build_timing(
    target_date: str,
    target_time: str = "12:00",
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
) -> dict[str, Any]:
    """Vimshottari dasha, gochara, and the daily lunar trigger."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return get_timing_telemetry(chart, target_date, target_time)


def build_dasha_table(
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    as_of_date: str | None = None,
    as_of_time: str = "12:00",
) -> dict[str, Any]:
    """The dated Vimshottari mahadashas and antardashas of one birth."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return get_dasha_table(chart, as_of_date, as_of_time)


def build_transit_scan(
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    as_of_date: str | None = None,
    as_of_time: str = "12:00",
    planets: list[str] | None = None,
    stays: int = 4,
    years: int = 30,
) -> dict[str, Any]:
    """When Jupiter, Saturn, Rahu, Ketu and Mars next occupy each sign."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return get_transit_scan(chart, as_of_date, as_of_time, planets, stays, years)


def build_forecast(
    start_date: str,
    days: int = 30,
    time_str: str = "09:00",
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    *,
    include_panchanga: bool = True,
) -> dict[str, Any]:
    """Concise multi-day timeline of dasha, Tara, and risk flags."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return generate_forecast_window(
        chart, start_date, days, time_str, include_panchanga=include_panchanga
    )


def build_compatibility(
    male_chart: dict[str, Any] | str | None = None,
    female_chart: dict[str, Any] | str | None = None,
    male_dob: str | None = None,
    male_tob: str | None = None,
    male_location: str | None = None,
    female_dob: str | None = None,
    female_tob: str | None = None,
    female_location: str | None = None,
) -> dict[str, Any]:
    """Ashtakoota, Manglik, and 7th-house synastry. Groom and bride stay distinct."""
    male = resolve_natal_chart(male_chart, male_dob, male_tob, male_location)
    female = resolve_natal_chart(female_chart, female_dob, female_tob, female_location)
    result = get_compatibility_json(male, female, as_string=False)
    if not isinstance(result, dict):
        raise ValueError("Compatibility calculation did not return an object.")
    return result


def build_ashtakavarga(
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    target_date: str | None = None,
    target_time: str = "12:00",
) -> dict[str, Any]:
    """Natal BAV/SAV, and gochara potency when a target date is given."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    transits = None
    if target_date:
        timing = get_timing_telemetry(chart, target_date, target_time)
        transits = timing["transits"]
        if not isinstance(transits, dict):
            raise ValueError("Timing telemetry is missing transits.")
    return get_ashtakavarga_json(chart, transits)


def build_navamsha(
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
) -> dict[str, Any]:
    """D9 sign, dignity, Vargottama, and Pushkara from natal longitudes."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return get_navamsha_json(chart)


def build_panchanga(
    date: str,
    at_time: str | None = None,
    location: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    elevation_m: float | None = None,
    timezone_name: str | None = None,
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    birth_location: str | None = None,
) -> dict[str, Any]:
    """Topocentric panchanga and the three daytime inauspicious windows."""
    chart = None
    has_birth = natal_chart is not None or (dob and tob and birth_location)
    if latitude is None and not location and has_birth:
        chart = resolve_natal_chart(natal_chart, dob, tob, birth_location)
    return get_daily_panchanga(
        date,
        location=location,
        at_time=at_time,
        latitude=latitude,
        longitude=longitude,
        elevation_m=elevation_m,
        timezone_name=timezone_name,
        natal_chart=chart,
    )


def build_saturn_cycles(
    as_of_date: str,
    as_of_time: str = "09:00",
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
) -> dict[str, Any]:
    """Sade Sati, Kantaka Shani, and Ashtama Shani at one local morning."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    return get_saturn_cycles(chart, as_of_date, as_of_time)


def build_kp(
    natal_chart: dict[str, Any] | str | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
) -> dict[str, Any]:
    """Placidus cusps and KP star and sub lords for one birth."""
    chart = resolve_natal_chart(natal_chart, dob, tob, location)
    metadata = chart["metadata"]
    coordinates = metadata["coordinates"]
    return compute_kp(
        metadata["dob"],
        metadata["tob"],
        latitude=coordinates["latitude"],
        longitude=coordinates["longitude"],
        timezone_name=metadata["timezone"],
        elevation_m=None if metadata.get("elevation_assumed") else coordinates.get("elevation_m"),
        utc_offset_minutes=metadata.get("utc_offset_minutes"),
    )
