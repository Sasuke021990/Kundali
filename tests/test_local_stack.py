"""The private stack (the internal API and the MCP servers) has no login, so
it answers this computer only unless it is told otherwise."""

from __future__ import annotations

import re
from pathlib import Path

from jyotish_api import serve_all

ROOT = Path(__file__).resolve().parents[1]


def test_the_api_and_mcp_servers_listen_on_this_computer_by_default(monkeypatch):
    monkeypatch.delenv("JYOTISH_HOST", raising=False)
    api = serve_all.commands(serve_all.listen_host())[0]
    assert api[api.index("--host") + 1] == "127.0.0.1"
    assert serve_all.listen_host() == "127.0.0.1"


def test_a_host_can_be_named_for_a_container(monkeypatch):
    monkeypatch.setenv("JYOTISH_HOST", "0.0.0.0")
    api = serve_all.commands(serve_all.listen_host())[0]
    assert api[api.index("--host") + 1] == "0.0.0.0"


def test_the_mcp_runtime_defaults_to_this_computer():
    source = (ROOT / "mcp_servers" / "runtime.py").read_text(encoding="utf-8")
    assert 'os.environ.get("MCP_HOST", "127.0.0.1")' in source


def test_compose_publishes_every_port_on_this_computer_unless_told_otherwise():
    compose = (ROOT / "docker-compose.yml").read_text(encoding="utf-8")
    published = re.findall(r'^\s*-\s*"([^"]*:87\d\d)"\s*$', compose, flags=re.M)
    assert len(published) == 12
    for mapping in published:
        assert mapping.startswith("${JYOTISH_BIND:-127.0.0.1}:"), mapping


def test_the_container_still_listens_for_its_published_ports():
    dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    assert "JYOTISH_HOST=0.0.0.0" in dockerfile
    assert "MCP_HOST=0.0.0.0" in dockerfile


def test_the_documented_docker_run_publishes_every_port_on_this_computer():
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    runs = [line for line in readme.splitlines() if line.startswith("docker run")]
    assert runs
    for line in runs:
        published = re.findall(r"-p (\S+)", line)
        assert len(published) == 12, line
        for mapping in published:
            assert re.fullmatch(r"127\.0\.0\.1:87\d\d:87\d\d", mapping), mapping


def test_the_documented_mcp_default_matches_the_code():
    functions = (ROOT / "FUNCTIONS.md").read_text(encoding="utf-8")
    assert "Bind `MCP_HOST` (default `127.0.0.1`)" in functions
    assert "(default `0.0.0.0`)" not in functions


def test_the_legacy_image_runs_as_an_unprivileged_user():
    dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    user = re.findall(r"^USER (\S+)", dockerfile, re.M)
    assert user and user[-1] not in ("root", "0")
    # The user is made before it is named, and owns none of the copied files.
    assert dockerfile.index("useradd") < dockerfile.index("USER ")
    assert "--chown" not in dockerfile
