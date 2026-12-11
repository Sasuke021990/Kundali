"""The load test script: its arithmetic, and its exit code against a stub server."""

from __future__ import annotations

import importlib.util
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

SPEC = importlib.util.spec_from_file_location(
    "load_test", Path(__file__).resolve().parents[1] / "scripts" / "load_test.py"
)
load = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(load)


def serve(failing: str | None = None):
    seen: list[str] = []

    class Stub(BaseHTTPRequestHandler):
        def do_POST(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            seen.append(self.path)
            status = 500 if self.path == failing else 200
            body = json.dumps({"result": {"token": "t"}}).encode()
            self.send_response(status)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Stub)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, seen


@pytest.fixture
def stub():
    servers = []

    def start(failing=None):
        server, seen = serve(failing)
        servers.append(server)
        return f"http://127.0.0.1:{server.server_address[1]}", seen

    yield start
    for server in servers:
        server.shutdown()
        server.server_close()


def run(url: str) -> int:
    return load.main(["--base-url", url, "--seconds", "1", "--rps", "12", "--forecasts", "1"])


def test_every_path_is_a_published_route():
    schema = Path(load.__file__).resolve().parents[1] / "jyotish_api" / "public" / "openapi.v1.json"
    published = json.loads(schema.read_text(encoding="utf-8"))["paths"]
    for path in ("/v1/install", *load.PATHS.values()):
        assert "post" in published.get(path, {}), path


def test_percentile_is_nearest_rank():
    assert load.percentile(list(range(1, 101)), 95) == 95
    assert load.percentile([7.0], 50) == 7.0


def test_slow_routes_fail_at_the_limit_not_below_it():
    fast = {"panchanga": [10.0], "chart": [10.0], "transits": [10.0], "dasha": [10.0]}
    at_limit = {"panchanga": 1000.0, "chart": 3000.0, "transits": 3000.0, "dasha": 1000.0}
    assert load.judge({route: [limit - 1.0] for route, limit in at_limit.items()}, {}) == 0
    for route, limit in at_limit.items():
        assert load.judge({**fast, route: [limit]}, {}) == 1, route


def test_a_route_that_was_never_measured_fails():
    assert load.judge({"panchanga": [10.0]}, {}) == 1


def test_a_healthy_server_passes_and_gets_the_whole_mix(stub, capsys):
    url, seen = stub()
    assert run(url) == 0
    assert seen.count("/v1/panchanga") == 3
    assert seen.count("/v1/kundli/chart") >= 3
    assert seen.count("/v1/transits") == 3
    assert seen.count("/v1/dasha") == 3
    assert "/v1/forecast" in seen
    assert "p95" in capsys.readouterr().out


def test_any_failed_request_exits_1(stub):
    url, _ = stub(failing="/v1/forecast")
    assert run(url) == 1
