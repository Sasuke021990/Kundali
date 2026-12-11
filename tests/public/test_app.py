"""The shell of the public API: limits, versions, errors and what gets logged."""

from __future__ import annotations

import json
import logging

import pytest

from jyotish_api.public.settings import Settings
from jyotish_api.public.versions import versions


def test_health_is_open(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_no_cors_headers(client):
    response = client.get("/health", headers={"Origin": "https://example.com"})
    assert "access-control-allow-origin" not in response.headers


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_no_documentation_pages(client, path):
    assert client.get(path).status_code == 404


def test_body_over_64_kb_is_refused(client):
    response = client.post("/v1/echo", content=b"x" * 65537, headers={"content-type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (413, "BODY_TOO_LARGE")


def test_body_without_a_declared_length_is_still_measured(client):
    chunks = (b"x" * 40000 for _ in range(2))
    response = client.post("/v1/echo", content=chunks, headers={"content-type": "application/json"})
    assert response.status_code == 413


def test_old_app_is_told_to_update(client_min_2):
    response = client_min_2.post("/v1/echo", json={}, headers={"X-App-Version": "1.9.9"})
    assert (response.status_code, response.json()["error"]["code"]) == (426, "UPDATE_REQUIRED")


@pytest.mark.parametrize("headers", [{"X-App-Version": "2.0"}, {"X-App-Version": "10.0.0"}, {}])
def test_supported_app_passes(client_min_2, headers):
    assert client_min_2.post("/v1/echo", json={}, headers=headers).status_code == 200


def test_validation_errors_name_the_field_and_hide_the_value(client):
    body = client.post("/v1/echo", json={"days": "secret-1990-04-02"}).json()["error"]
    assert body["code"] == "INVALID_INPUT" and "days" in body["message"]
    assert "secret" not in json.dumps(body)


def test_broken_json_is_invalid_input(client):
    response = client.post("/v1/echo", content=b"{nope", headers={"content-type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_INPUT")


def test_a_crash_logs_no_personal_data(client, caplog):
    caplog.set_level(logging.INFO)
    response = client.post("/v1/crash", json={})
    assert response.status_code == 500
    assert response.json()["error"] == {"code": "INTERNAL", "message": "Something went wrong.", "details": {}}
    assert "1990-04-02" not in caplog.text and "15.4298" not in caplog.text
    assert "RuntimeError" in caplog.text


def test_one_line_per_request_with_the_route_template(client, caplog):
    caplog.set_level(logging.INFO, logger="jyotish.public")
    client.post("/v1/echo", json={"days": 3})
    client.get("/v1/places/gadag-1990-04-02")
    lines = [r.getMessage() for r in caplog.records if r.name == "jyotish.public"]
    assert len(lines) == 2
    assert lines[0].startswith("/v1/echo 200 ")
    assert lines[1].startswith("unmatched 404 ") and "gadag" not in lines[1]


@pytest.mark.parametrize("secret", ["", "short"])
def test_a_weak_secret_stops_startup(tmp_path, secret):
    with pytest.raises(ValueError, match="JYOTISH_TOKEN_SECRET"):
        Settings(token_secret=secret, places_path=tmp_path / "p", limits_path=tmp_path / "l")


def test_settings_come_from_the_environment(monkeypatch):
    monkeypatch.setenv("JYOTISH_TOKEN_SECRET", "s" * 32)
    monkeypatch.setenv("JYOTISH_MIN_APP_VERSION", "1.2.0")
    monkeypatch.setenv("JYOTISH_FORECAST_SLOTS", "3")
    monkeypatch.setenv("JYOTISH_LIMIT_EXEMPT_IPS", "10.0.0.1, 10.0.0.2")
    settings = Settings.from_env()
    assert (settings.min_app_version, settings.forecast_slots) == ("1.2.0", 3)
    assert settings.limit_exempt_ips == frozenset({"10.0.0.1", "10.0.0.2"})


def test_versions():
    found = versions()
    # Pinned on purpose: a bump invalidates every chart the apps have saved, so
    # it is a deliberate act and this test is where it gets confirmed.
    assert (found["api"], found["engine"], found["ephemeris"]) == ("1", "1.1.0", "de440s")
    assert found["tzdata"].startswith("20")
