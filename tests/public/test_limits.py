"""Per-install and per-address limits, counted in a file all workers share."""

from __future__ import annotations

import sqlite3
import time

import pytest
from fastapi.testclient import TestClient

from jyotish_api.public import app as app_module
from jyotish_api.public.limits import Limiter
from jyotish_api.public.tokens import issue

SECRET = "test-secret-0123456789abcdef-0123456789"


class Clock:
    def __init__(self) -> None:
        self.now = float(int(time.time()) // 60 * 60)

    def advance(self, seconds: float) -> None:
        self.now += seconds


@pytest.fixture
def clock(monkeypatch):
    frozen = Clock()
    monkeypatch.setattr(app_module, "_now", lambda: frozen.now)
    return frozen


@pytest.fixture
def limited(client_limited, clock):
    return client_limited


def token():
    return {"Authorization": f"Bearer {issue(SECRET, time.time())[0]}"}


def echo(client, **headers):
    return client.post("/v1/echo", json={}, headers=headers)


def forecast(client, chart):
    return client.post("/v1/forecast", json={"natal_chart": chart, "start_date": "2027-01-01", "days": 1})


def test_eleventh_forecast_in_a_minute_waits(limited, chart, clock):
    replies = [forecast(limited, chart) for _ in range(11)]
    assert [r.status_code for r in replies] == [200] * 10 + [429]
    assert replies[-1].json()["error"]["code"] == "RATE_LIMITED"
    assert 1 <= int(replies[-1].headers["Retry-After"]) <= 60
    clock.advance(60)
    assert forecast(limited, chart).status_code == 200


def test_resolve_allows_ten_and_search_sixty(limited):
    resolve = [limited.post("/v1/place/resolve", json={}).status_code for _ in range(11)]
    assert resolve == [400] * 10 + [429]
    search = [limited.post("/v1/places/search", json={}, headers=token()).status_code for _ in range(5)]
    assert search == [400] * 5
    one = token()
    search = [limited.post("/v1/places/search", json={}, headers=one).status_code for _ in range(61)]
    assert search == [400] * 60 + [429]


def test_sixty_requests_per_install(limited):
    assert [echo(limited).status_code for _ in range(61)] == [200] * 60 + [429]
    assert echo(limited, **token()).status_code == 200


def test_new_tokens_do_not_escape_the_address_limit(limited):
    assert {echo(limited, **token()).status_code for _ in range(300)} == {200}
    assert echo(limited, **token()).status_code == 429


def test_new_tokens_do_not_escape_a_route_limit(limited):
    # Each token carries its own 10-a-minute budget for resolve, and a token is
    # free to mint, so the address holds the route to five installs' worth.
    resolve = [
        limited.post("/v1/place/resolve", json={}, headers=token()).status_code for _ in range(51)
    ]
    assert resolve == [400] * 50 + [429]
    assert limited.post("/v1/place/resolve", json={}, headers=token()).status_code == 429
    # Another route keeps its own budget.
    assert limited.post("/v1/places/search", json={}, headers=token()).status_code == 400


def test_bad_tokens_count_against_the_address(limited):
    bad = {"Authorization": "Bearer nonsense"}
    assert {echo(limited, **bad).status_code for _ in range(300)} == {401}
    assert echo(limited, **bad).status_code == 429


def test_install_allows_thirty_and_a_forged_forwarded_header_changes_nothing(limited):
    replies = [
        limited.post("/v1/install", headers={"X-Forwarded-For": f"203.0.113.{number}"}).status_code
        for number in range(31)
    ]
    assert replies == [200] * 30 + [429]


def test_health_is_never_limited(limited):
    assert {limited.get("/health").status_code for _ in range(400)} == {200}


def test_exempt_address_is_not_limited(client, chart, clock):
    assert {forecast(client, chart).status_code for _ in range(12)} == {200}


def test_two_limiters_on_one_file_share_counts(tmp_path):
    first, second = Limiter(tmp_path / "l.db", SECRET), Limiter(tmp_path / "l.db", SECRET)
    assert first.hit("k", 1, now=0) is None
    assert second.hit("k", 1, now=1) == 59


def test_old_counters_are_deleted_and_keys_are_not_readable(tmp_path):
    limiter = Limiter(tmp_path / "l.db", SECRET)
    limiter.hit("ip:198.51.100.7", 5, now=0)
    limiter.hit("ip:198.51.100.8", 5, now=90_000)
    with sqlite3.connect(tmp_path / "l.db") as db:
        rows = db.execute("SELECT key, window_start FROM counters").fetchall()
    assert [row[1] for row in rows] == [90_000]
    assert "198.51" not in str(rows)


def install_from(client, address):
    return TestClient(client.app, client=(address, 40000)).post("/v1/install").status_code


def test_one_ipv6_network_is_one_caller(limited):
    # A phone holds a whole /64 and can change address inside it at will.
    replies = [install_from(limited, f"2001:db8:1:2::{n:x}") for n in range(1, 31)]
    assert replies == [200] * 30
    assert install_from(limited, "2001:db8:1:2:aaaa:bbbb:cccc:dddd") == 429
    assert install_from(limited, "2001:db8:1:3::1") == 200


def test_ipv4_addresses_are_counted_one_by_one(limited):
    assert [install_from(limited, "203.0.113.7") for _ in range(30)] == [200] * 30
    assert install_from(limited, "::ffff:203.0.113.7") == 429  # the same caller
    assert install_from(limited, "203.0.113.8") == 200
    assert install_from(limited, "::ffff:203.0.113.9") == 200
