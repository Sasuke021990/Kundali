"""Run the HTTP API and the MCP servers in one container."""

from __future__ import annotations

import os
import signal
import subprocess
import sys

# The internal API and the MCP servers have no login: they answer this
# computer only, unless JYOTISH_HOST names another address (a container sets
# 0.0.0.0 so its published ports reach it).
DEFAULT_HOST = "127.0.0.1"
MCP_MODULES = (
    "mcp_servers.kundli_server",
    "mcp_servers.timing_server",
    "mcp_servers.forecast_server",
    "mcp_servers.compatibility_server",
    "mcp_servers.ashtakavarga_server",
    "mcp_servers.saturn_server",
    "mcp_servers.panchanga_server",
    "mcp_servers.navamsha_server",
    "mcp_servers.kp_server",
    "mcp_servers.dasha_server",
    "mcp_servers.transit_server",
)


def listen_host() -> str:
    return os.environ.get("JYOTISH_HOST", DEFAULT_HOST)


def commands(host: str) -> list[list[str]]:
    api = [sys.executable, "-m", "uvicorn", "jyotish_api.main:app", "--host", host, "--port", "8741"]
    return [api, *([sys.executable, "-m", module] for module in MCP_MODULES)]


def main() -> None:
    host = listen_host()
    env = os.environ.copy()
    env.setdefault("MCP_HOST", host)
    processes: list[subprocess.Popen[bytes]] = []

    def stop(*_args: object) -> None:
        for process in processes:
            if process.poll() is None:
                process.terminate()
        for process in processes:
            try:
                process.wait(timeout=8)
            except subprocess.TimeoutExpired:
                process.kill()
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    for command in commands(host):
        processes.append(subprocess.Popen(command, env=env))
    codes = [process.wait() for process in processes]
    raise SystemExit(next((code for code in codes if code), 0))


if __name__ == "__main__":
    main()
