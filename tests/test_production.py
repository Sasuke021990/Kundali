"""The production image carries what the public API needs and nothing else."""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from importlib.metadata import version
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANNED = ("mcp", "matplotlib", "geopy", "pyswisseph")


def read(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")


def pins() -> dict[str, str]:
    lines = [line.strip() for line in read("requirements-public.txt").splitlines()]
    entries = [line for line in lines if line and not line.startswith("#")]
    assert all(re.fullmatch(r"[A-Za-z0-9_.\-]+==[A-Za-z0-9_.\-]+", line) for line in entries), entries
    return {name.lower().replace("_", "-"): pin for name, pin in (line.split("==") for line in entries)}


def copied() -> list[str]:
    sources: list[str] = []
    for line in read("Dockerfile.public").splitlines():
        if line.startswith("COPY "):
            sources += line.split()[1:-1]
    return sources


def test_every_requirement_is_pinned_and_none_is_banned():
    assert pins() and not set(BANNED) & set(pins())


def test_pins_are_the_versions_the_tests_run_on():
    assert {name: version(name) for name in pins()} == pins()


# Runs the app with every package that is not pinned made impossible to import,
# which is what the image looks like. Optional imports fall back; needed ones fail.
ONLY_THE_PINS = """
import json, sys
from importlib.metadata import packages_distributions

root, pinned = sys.argv[1], set(json.loads(sys.argv[2]))
owners = packages_distributions()
blocked = {
    top for top, dists in owners.items()
    if not {d.lower().replace("_", "-") for d in dists} & pinned
}

class Absent:
    def find_spec(self, name, path=None, target=None):
        if name.split(".")[0] in blocked:
            raise ModuleNotFoundError(f"{name} is not in requirements-public.txt", name=name)

sys.meta_path.insert(0, Absent())

import jyotish_api.public.app, kundli, panchanga, navamsha, transits

zone = kundli._timezone_finder().timezone_at(lat=15.42, lng=75.62)
chart = kundli.compute_chart_at(
    "1990-01-01", "06:30", latitude=15.42, longitude=75.62, timezone_name=zone, elevation_m=650
)
kundli.kundli_as_dict(chart)
# Installed packages are pip's, not the image's copies, even when the venv
# happens to sit inside the checkout.
installed = tuple(p for p in {sys.prefix, sys.base_prefix} if p.startswith(root))
files = {
    (getattr(m, "__file__", None) or "")[len(root) + 1:].replace(chr(92), "/")
    for m in list(sys.modules.values())
    if (getattr(m, "__file__", None) or "").startswith(root)
    and not (getattr(m, "__file__", None) or "").startswith(installed or (chr(0),))
}
print(json.dumps(sorted(files)))
"""


def test_the_app_needs_only_what_the_image_installs_and_copies():
    run = subprocess.run(
        [sys.executable, "-c", ONLY_THE_PINS, str(ROOT), json.dumps(sorted(pins()))],
        capture_output=True,
        text=True,
        cwd=ROOT,
        env={**os.environ, "PYTHONTZPATH": "", "JYOTISH_OFFLINE": "1"},
    )
    assert run.returncode == 0, run.stderr[-1500:]
    sources = copied()
    files = json.loads(run.stdout)
    left_out = [f for f in files if not any(f == s or f.startswith(f"{s}/") for s in sources)]
    assert not left_out, f"not copied into the image: {left_out}"


def test_every_copied_file_gets_past_the_dockerignore():
    # The ignore file starts with "*", so a COPY of anything it does not
    # re-include fails the build.
    allowed = [
        line[1:].rstrip("/")
        for line in read("Dockerfile.public.dockerignore").splitlines()
        if line.startswith("!")
    ]
    blocked = [
        source
        for source in copied()
        if not any(source == entry or source.startswith(f"{entry}/") for entry in allowed)
    ]
    assert not blocked, f"copied but ignored: {blocked}"


def test_the_full_image_copies_every_engine_module():
    # The MCP servers and the HTTP API import these, some only inside a function.
    engine = sorted(path.name for path in ROOT.glob("*.py"))
    copy_line = next(
        line for line in read("Dockerfile").splitlines() if line.startswith("COPY ephemeris.py")
    )
    assert [name for name in engine if name not in copy_line.split()] == []


def test_the_image_ships_its_data_and_notices():
    sources = copied()
    for needed in (
        "data/de440s.bsp",
        "data/saturn_sign_passages.json",
        "data/places.sqlite",
        "THIRD_PARTY_NOTICES.md",
    ):
        assert needed in sources


def test_the_image_leaves_the_rest_out():
    text = read("Dockerfile.public")
    for unwanted in ("mcp_servers", "jyotish_api/main.py", "serve_all", "requirements.txt "):
        assert unwanted not in text
    assert read("Dockerfile.public.dockerignore").splitlines()[0] == "*"
    assert "data/places.sqlite" in read(".dockerignore")


def test_the_image_is_locked_down():
    text = read("Dockerfile.public")
    assert re.search(r"^FROM python:3\.12-slim-bookworm@sha256:[0-9a-f]{64}$", text, re.M)
    user = re.findall(r"^USER (\S+)", text, re.M)
    assert user and user[-1] not in ("root", "0")
    assert "JYOTISH_OFFLINE=1" in text and 'PYTHONTZPATH=""' in text
    assert "--no-access-log" in text and "--forwarded-allow-ips" in text
    assert "--forwarded-allow-ips '*'" not in text


def test_the_proxy_sets_the_client_address_and_logs_no_query():
    text = read("deploy/nginx.conf")
    assert "proxy_set_header X-Forwarded-For $remote_addr;" in text
    assert "$proxy_add_x_forwarded_for" not in text
    assert "client_max_body_size 64k;" in text
    assert "Strict-Transport-Security" in text
    log_format = re.search(r"log_format api (.*?);", text, re.S).group(1)
    assert "$uri" in log_format
    for private in ("$request ", "$request_uri", "$args", "$query_string", "$request_body"):
        assert private not in log_format


def test_proxy_logs_are_kept_fourteen_days():
    text = read("deploy/logrotate.conf")
    assert "daily" in text and "rotate 14" in text and "maxage 14" in text


def test_the_api_is_reachable_only_through_the_proxy():
    text = read("deploy/compose.yml")
    api = text.split("\n  proxy:")[0]
    assert "ports:" not in api
    assert "JYOTISH_TOKEN_SECRET: ${JYOTISH_TOKEN_SECRET:?" in api


def _triple(text: str) -> tuple[int, int, int]:
    major, minor, patch = (*[int(part) for part in text.split(".")[:3]], 0, 0)[:3]
    return major, minor, patch


def _deploy_floor() -> tuple[int, int, int]:
    found = re.search(r"JYOTISH_MIN_APP_VERSION: \$\{JYOTISH_MIN_APP_VERSION:-([\d.]*)\}", read("deploy/compose.yml"))
    assert found, "compose.yml must give the floor a default, so a deploy that sets nothing still has one"
    return _triple(found.group(1) or "0.0.0")


def _app_version() -> tuple[int, int, int]:
    return _triple(json.loads(read("mobile/app.json"))["expo"]["version"])


def test_the_deploy_floor_refuses_the_builds_whose_validators_are_wrong():
    # Phase 1 of the readings reshaped risk_flags and transit_filter_status. A
    # build older than 0.2.0 compiled its validator against the old shapes, so
    # it rejects the whole envelope rather than missing one field - Today and
    # the Chart tab both read as a broken response. Nothing older may be
    # served. Pinned here so raising it stays a deliberate, reviewed act.
    assert _deploy_floor() >= (0, 2, 0)


def test_the_floor_never_locks_out_the_app_this_repo_ships():
    # A floor above the shipped version turns every install into a 426 on the
    # next deploy, this repo's own build included. The two move together.
    assert _deploy_floor() <= _app_version()


def test_the_client_falls_back_to_the_version_it_ships():
    # services.tsx reads Constants.expoConfig?.version and falls back to a
    # literal. A stale literal would lock out any build that cannot read its
    # own config - locked out by its own server, for a reason no log explains.
    found = re.search(r"appVersion: Constants\.expoConfig\?\.version \?\? '([\d.]+)'", read("mobile/src/services.tsx"))
    assert found, "the client must keep a literal fallback for its app version"
    assert _triple(found.group(1)) == _app_version()


def test_ci_runs_the_tests_and_audits_the_pins():
    text = read(".github/workflows/ci.yml")
    assert "pytest" in text and "pip-audit -r requirements-public.txt" in text


def test_no_swiss_ephemeris_in_the_public_image():
    files = [*ROOT.glob("jyotish_api/public/*.py"), ROOT / "requirements-public.txt", ROOT / "Dockerfile.public"]
    assert not [f.name for f in files if re.search(r"swiss.?eph|libephemeris", f.read_text(encoding="utf-8"), re.I)]


def test_the_load_test_source_can_be_exempted_at_both_layers():
    assert "JYOTISH_LIMIT_EXEMPT_IPS: ${JYOTISH_LIMIT_EXEMPT_IPS:-}" in read("deploy/compose.yml")
    nginx = read("deploy/nginx.conf")
    assert "include /etc/nginx/limit-exempt/*.conf;" in nginx
    assert "limit_req_zone $limit_key " in nginx
    assert "./limit-exempt:/etc/nginx/limit-exempt:ro" in read("deploy/compose.yml")


def test_certificates_and_exemptions_cannot_be_committed():
    ignored = read(".gitignore").splitlines()
    assert "deploy/certs/" in ignored and "deploy/limit-exempt/" in ignored
    assert ".env" in ignored



def test_the_proxy_sees_real_ipv6_addresses():
    # Without an IPv6 network, Docker hands every IPv6 client to nginx as the bridge.
    compose = read("deploy/compose.yml")
    assert "enable_ipv6: true" in compose and re.search(r"subnet: fd[0-9a-f:]+/64", compose)
    nginx = read("deploy/nginx.conf")
    assert "listen [::]:80 " in nginx and "listen [::]:443 ssl " in nginx


def test_the_api_keeps_idle_connections_longer_than_the_proxy():
    # Otherwise nginx reuses a connection the API just closed, and a POST fails.
    proxy = int(re.search(r"keepalive_timeout (\d+)s;", read("deploy/nginx.conf")).group(1))
    api = re.search(r"--timeout-keep-alive (\d+)", read("Dockerfile.public"))
    assert api and int(api.group(1)) > proxy


def test_the_deploy_notes_name_only_real_routes():
    schema = json.loads(read("jyotish_api/public/openapi.v1.json"))["paths"]
    named = set(re.findall(r"/v1/[a-z0-9/\-]*[a-z0-9]", read("deploy/README.md")))
    assert named and not named - set(schema)


def test_a_stopped_api_is_reported_quickly():
    # nginx waits 60 s by default, longer than the app will.
    found = re.search(r"proxy_connect_timeout (\d+)s;", read("deploy/nginx.conf"))
    assert found and int(found.group(1)) <= 10


def test_the_proxy_image_is_pinned():
    assert re.search(r"JYOTISH_NGINX_IMAGE:-nginx:[a-z0-9.\-]+@sha256:[0-9a-f]{64}\}", read("deploy/compose.yml"))


def test_the_full_image_downloads_the_ephemeris_before_copying_the_engine():
    # A layer is rebuilt when anything copied before it changes. Only the
    # fetch script may come before the 32 MB download.
    lines = [line.strip() for line in read("Dockerfile").splitlines()]
    fetch = lines.index("RUN python scripts/fetch_ephemeris.py")
    before = [line for line in lines[:fetch] if line.startswith("COPY")]
    assert before == ["COPY requirements.txt .", "COPY scripts/fetch_ephemeris.py ./scripts/"]


def test_port_80_answers_the_certificate_challenge_and_redirects_the_rest():
    text = read("deploy/nginx.conf")
    plain = text.split("listen 443")[0]
    # A server-level return runs before any location, so it must sit inside one.
    challenge = re.search(r"location /\.well-known/acme-challenge/ \{(.*?)\}", plain, re.S)
    assert challenge and "root /var/www/acme;" in challenge.group(1)
    rest = re.search(r"location / \{(.*?)\}", plain, re.S)
    assert rest and "return 301 https://$host$request_uri;" in rest.group(1)
    assert plain.count("return 301") == 1
    assert "${JYOTISH_ACME_DIR:-/var/www/acme}:/var/www/acme:ro" in read("deploy/compose.yml")
    assert "--webroot" in read("deploy/README.md")


def test_the_notices_name_every_package_in_the_image():
    notices = read("THIRD_PARTY_NOTICES.md")
    assert [name for name in pins() if name not in notices.lower()] == []
