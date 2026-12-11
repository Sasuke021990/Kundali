"""MCP server for the long-range transit scan. Streamable HTTP on port 8752."""

from __future__ import annotations

from typing import Any

from mcp.server.mcpserver import MCPServer

from jyotish_api.service import build_transit_scan
from mcp_servers.runtime import add_health, explain_input_errors, serve

server = MCPServer(
    name="jyotish-transits",
    title="Jyotish Transit Scan",
    instructions=(
        "Report when Jupiter, Saturn, Rahu, Ketu and Mars next occupy each "
        "sign, and so each house of a birth chart, up to 30 years ahead. No "
        "other planet is scanned. Each planet carries now, the sign it is in "
        "at the as-of moment, and its stays: the one in progress first, then "
        "the ones after it, each with its sign, the house that sign is from the "
        "lagna and from the natal Moon, and its start and end in the birth "
        "place's own timezone. A stay is one occupation of a sign: a planet "
        "that enters a sign, turns retrograde back into the sign it left, and "
        "enters again is in one stay, starting at the first crossing, so during "
        "that dip now and the current stay name different signs. A planet "
        "stopped before filling its stays carries reason_code YEAR_LIMIT, the "
        "years asked for ran out, or EPHEMERIS_END, the calculation ends at "
        "the end of 2149-12-31 in UTC, which east of Greenwich is already "
        "2150-01-01 local time; its last stay then has a null end. A null start "
        "means the stay began before 1850. The as-of date must be from the birth "
        "date to 2149-12-31. Report the dates as they are. The scan says "
        "when a planet occupies a sign, never what that means. Do not compute "
        "these dates yourself."
    ),
)
add_health(server, "jyotish-transits")


@server.tool(name="get_transit_scan")
@explain_input_errors
def get_transit_scan_tool(
    natal_chart: dict[str, Any] | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    as_of_date: str | None = None,
    as_of_time: str = "12:00",
    planets: list[str] | None = None,
    stays: int = 4,
    years: int = 30,
) -> dict[str, Any]:
    """When Jupiter, Saturn, Rahu, Ketu and Mars next occupy each sign.

    Pass natal_chart from get_kundli_json, or dob, tob, and location.
    as_of_date is YYYY-MM-DD and as_of_time 24-hour HH:MM in the chart's own
    timezone; without a date, the scan counts from now. planets picks among
    the five, all by default; stays is 1 to 12 per planet, years 1 to 30.
    """
    return build_transit_scan(
        natal_chart, dob, tob, location, as_of_date, as_of_time, planets, stays, years
    )


if __name__ == "__main__":
    serve(server, 8752)
