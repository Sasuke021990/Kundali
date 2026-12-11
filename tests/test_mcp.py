"""Call every MCP tool through an MCP client, as an AI assistant would."""

from __future__ import annotations

import asyncio
from importlib import import_module

import pytest
from mcp.client import Client

# tool name -> module that serves it
SERVERS = {
    "get_kundli_json": "kundli_server",
    "get_timing_telemetry": "timing_server",
    "generate_forecast_window": "forecast_server",
    "get_compatibility_json": "compatibility_server",
    "get_ashtakavarga_json": "ashtakavarga_server",
    "get_navamsha_json": "navamsha_server",
    "get_saturn_cycles": "saturn_server",
    "get_daily_panchanga": "panchanga_server",
    "get_kp_json": "kp_server",
    "get_dasha_table": "dasha_server",
    "get_transit_scan": "transit_server",
}

MISSING_BIRTH = "Provide natal_chart, or all three of dob, tob, and location."


def call(tool: str, arguments: dict) -> tuple[bool, str]:
    """Return whether the call failed, and the text the client receives."""
    server = import_module(f"mcp_servers.{SERVERS[tool]}").server

    async def run():
        async with Client(server) as client:
            return await client.call_tool(tool, arguments)

    result = asyncio.run(run())
    return result.is_error, "".join(block.text for block in result.content)


@pytest.fixture
def chart(baseline, offline_geocoder, offline_elevation):
    return baseline["charts"][0]["chart"]


@pytest.mark.parametrize(
    "tool,arguments",
    [
        ("get_kundli_json", lambda c: {"dob": "1990-04-02", "tob": "06:30", "location": "gadag"}),
        ("get_timing_telemetry", lambda c: {"target_date": "2026-12-07", "natal_chart": c}),
        ("generate_forecast_window", lambda c: {"start_date": "2026-12-07", "days": 3, "natal_chart": c}),
        ("get_compatibility_json", lambda c: {"male_chart": c, "female_chart": c}),
        ("get_ashtakavarga_json", lambda c: {"natal_chart": c}),
        ("get_navamsha_json", lambda c: {"natal_chart": c}),
        ("get_saturn_cycles", lambda c: {"as_of_date": "2026-12-07", "natal_chart": c}),
        ("get_daily_panchanga", lambda c: {"date": "2026-12-07", "natal_chart": c}),
        ("get_kp_json", lambda c: {"natal_chart": c}),
        ("get_dasha_table", lambda c: {"natal_chart": c}),
        (
            "get_transit_scan",
            lambda c: {"natal_chart": c, "as_of_date": "2026-12-09", "stays": 2},
        ),
    ],
)
def test_tool_answers(chart, tool, arguments):
    failed, text = call(tool, arguments(chart))
    assert not failed, text


@pytest.mark.parametrize(
    "tool,arguments,reason",
    [
        (
            "get_kundli_json",
            lambda c: {"dob": "02-04-1990", "tob": "06:30", "location": "gadag"},
            "Invalid dob '02-04-1990'. Expected format YYYY-MM-DD.",
        ),
        (
            "get_timing_telemetry",
            lambda c: {"target_date": "07-12-2026", "natal_chart": c},
            "Invalid target date '07-12-2026'. Expected format YYYY-MM-DD.",
        ),
        (
            "get_timing_telemetry",
            lambda c: {"target_date": "2026-12-07", "target_time": "9am", "natal_chart": c},
            "Invalid target time '9am'. Expected 24-hour format HH:MM.",
        ),
        (
            "get_timing_telemetry",
            lambda c: {"target_date": "2200-01-01", "natal_chart": c},
            "outside the supported ephemeris range, 1850-01-01 to 2149-12-31.",
        ),
        (
            "generate_forecast_window",
            lambda c: {"start_date": "2026-12-07", "days": 0, "natal_chart": c},
            "Forecast days must be an integer from 1 to 3660.",
        ),
        ("get_compatibility_json", lambda c: {"male_chart": c}, MISSING_BIRTH),
        ("get_ashtakavarga_json", lambda c: {}, MISSING_BIRTH),
        ("get_navamsha_json", lambda c: {}, MISSING_BIRTH),
        ("get_kp_json", lambda c: {}, MISSING_BIRTH),
        ("get_dasha_table", lambda c: {}, MISSING_BIRTH),
        ("get_transit_scan", lambda c: {}, MISSING_BIRTH),
        (
            "get_transit_scan",
            lambda c: {"natal_chart": c, "as_of_date": "09-12-2026"},
            "Invalid target date '09-12-2026'. Expected format YYYY-MM-DD.",
        ),
        (
            "get_transit_scan",
            lambda c: {"natal_chart": c, "stays": 13},
            "Stays must be an integer from 1 to 12.",
        ),
        (
            "get_transit_scan",
            lambda c: {"natal_chart": c, "as_of_date": "2150-01-02"},
            "The as-of date must be from the birth date to 2149-12-31.",
        ),
        (
            "get_saturn_cycles",
            lambda c: {"as_of_date": "nope", "natal_chart": c},
            "As-of date must be YYYY-MM-DD and time HH:MM.",
        ),
        (
            "get_daily_panchanga",
            lambda c: {"date": "2026-12-07"},
            "Provide location, or latitude and longitude, or a natal chart.",
        ),
    ],
)
def test_bad_request_says_what_is_wrong(chart, tool, arguments, reason):
    failed, text = call(tool, arguments(chart))
    assert failed
    assert text.startswith(f"Error executing tool {tool}: ")
    assert reason in text


def test_a_crash_tells_the_client_nothing(chart, monkeypatch):
    """Only input errors are explained; internals stay on the server."""

    def crash(*_args, **_kwargs):
        raise RuntimeError("internal detail /srv/secret")

    monkeypatch.setattr("mcp_servers.timing_server.build_timing", crash)
    failed, text = call("get_timing_telemetry", {"target_date": "2026-12-07", "natal_chart": chart})
    assert failed
    assert text == "Error executing tool get_timing_telemetry"
