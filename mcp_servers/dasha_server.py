"""MCP server for the Vimshottari dasha table. Streamable HTTP on port 8751."""

from __future__ import annotations

from typing import Any

from mcp.server.mcpserver import MCPServer

from jyotish_api.service import build_dasha_table
from mcp_servers.runtime import add_health, explain_input_errors, serve

server = MCPServer(
    name="jyotish-dasha",
    title="Jyotish Dasha Table",
    instructions=(
        "Report the dated Vimshottari periods of a birth: nine mahadashas "
        "over 120 years, each holding its nine antardashas, with the start "
        "and end of every one in the birth place's own timezone. Exactly one "
        "mahadasha and one antardasha carry is_current for the as-of moment, "
        "which is now unless as_of_date says otherwise. The first mahadasha "
        "began before birth, by the share of the birth nakshatra the Moon had "
        "already crossed, so it carries started_before_birth, as do the "
        "antardashas of it that had already passed, which also carry "
        "ended_before_birth: those never happened to this person. Report the "
        "dates as they are. The table says when a period runs, never what it "
        "means. Do not compute these dates yourself, and do not go deeper "
        "than antardasha: pratyantardasha is not in this answer."
    ),
)
add_health(server, "jyotish-dasha")


@server.tool(name="get_dasha_table")
@explain_input_errors
def get_dasha_table_tool(
    natal_chart: dict[str, Any] | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
    as_of_date: str | None = None,
    as_of_time: str = "12:00",
) -> dict[str, Any]:
    """The dated Vimshottari mahadashas and antardashas of one birth.

    Pass natal_chart from get_kundli_json, or dob, tob, and location.
    as_of_date is YYYY-MM-DD and as_of_time 24-hour HH:MM in the chart's own
    timezone; without a date, the periods are marked current as of now.
    """
    return build_dasha_table(natal_chart, dob, tob, location, as_of_date, as_of_time)


if __name__ == "__main__":
    serve(server, 8751)
