"""MCP server for KP (Krishnamurti Paddhati). Streamable HTTP on port 8750."""

from __future__ import annotations

from typing import Any

from mcp.server.mcpserver import MCPServer

from jyotish_api.service import build_kp
from mcp_servers.runtime import add_health, explain_input_errors, serve

server = MCPServer(
    name="jyotish-kp",
    title="Jyotish KP",
    instructions=(
        "Report the KP reading of a birth: Placidus house cusps and the nine "
        "grahas in the Krishnamurti ayanamsa, each with its nakshatra, star "
        "lord and sub lord. The sub lord is what KP rules turn on. Do not "
        "re-query the ephemeris, and do not mix these positions with the "
        "Lahiri ones from get_kundli_json: the two zodiacs differ by about "
        "six arc minutes. Inside the polar circle Placidus has no cusps and "
        "the answer says NO_PLACIDUS; the grahas still carry their lords. "
        "A small sub_margin_arcsec means that sub lord could turn over on a "
        "birth time a minute out, so say so rather than reading it firmly."
    ),
)
add_health(server, "jyotish-kp")


@server.tool(name="get_kp_json")
@explain_input_errors
def get_kp_json_tool(
    natal_chart: dict[str, Any] | None = None,
    dob: str | None = None,
    tob: str | None = None,
    location: str | None = None,
) -> dict[str, Any]:
    """Placidus cusps and KP star and sub lords for one birth.

    Pass natal_chart from get_kundli_json, or dob, tob, and location.
    """
    return build_kp(natal_chart, dob, tob, location)


if __name__ == "__main__":
    serve(server, 8750)
