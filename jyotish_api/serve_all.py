"""Run the HTTP API and the MCP servers in one container."""

from __future__ import annotations

import os
import signal
import subprocess
import sys

COMMANDS = (
    [
        sys.executable,
        "-m",
        "uvicorn",
        "jyotish_api.main:app",
        "--host",
        "0.0.0.0",
        "--port",
        "8741",
    ],
    [sys.executable, "-m", "mcp_servers.kundli_server"],
    [sys.executable, "-m", "mcp_servers.timing_server"],
    [sys.executable, "-m", "mcp_servers.forecast_server"],
    [sys.executable, "-m", "mcp_servers.compatibility_server"],
    [sys.executable, "-m", "mcp_servers.ashtakavarga_server"],
    [sys.executable, "-m", "mcp_servers.saturn_server"],
    [sys.executable, "-m", "mcp_servers.panchanga_server"],
    [sys.executable, "-m", "mcp_servers.navamsha_server"],
)


def main() -> None:
    env = os.environ.copy()
    env.setdefault("MCP_HOST", "0.0.0.0")
    commands = list(COMMANDS)
    # The AI sidecar is optional in single-container mode so an API-only
    # deployment works without a model. When GGUF_MODEL_PATH is set the sidecar
    # is started and validates the path itself (loud exit if it is wrong).
    if env.get("GGUF_MODEL_PATH", "").strip():
        commands.append([sys.executable, "-m", "ai_sidecar.server"])
    else:
        print(
            "GGUF_MODEL_PATH is not set: skipping the AI sidecar on 8750. "
            "See README for the manual model download.",
            file=sys.stderr,
        )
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
    for command in commands:
        processes.append(subprocess.Popen(command, env=env))
    codes = [process.wait() for process in processes]
    raise SystemExit(next((code for code in codes if code), 0))


if __name__ == "__main__":
    main()
