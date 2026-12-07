"""Anonymous install tokens: no account, no table of installs."""

from __future__ import annotations

import time

import pytest

from jyotish_api.public.tokens import LIFETIME_SECONDS, issue, verify

OTHER_SECRET = "another-secret-0123456789abcdef-012345"
SECRET = "test-secret-0123456789abcdef-0123456789"


def bare(client):
    client.headers.pop("Authorization", None)
    return client


def call(client, token):
    headers = {} if token is None else {"Authorization": f"Bearer {token}"}
    return bare(client).post("/v1/echo", json={}, headers=headers)


def edited_id(token: str) -> str:
    identifier, rest = token.split(".", 1)
    first = "1" if identifier[0] == "0" else "0"
    return f"{first}{identifier[1:]}.{rest}"


BAD = {
    "none": lambda: None,
    "wrong-secret": lambda: issue(OTHER_SECRET, time.time())[0],
    "edited-id": lambda: edited_id(issue(SECRET, time.time())[0]),
    "expired": lambda: issue(SECRET, time.time() - LIFETIME_SECONDS - 1)[0],
    "garbage": lambda: "a.b.c",
    "empty": lambda: "",
    "very-long": lambda: "x" * 10000,
}


@pytest.mark.parametrize("name", BAD)
def test_a_bad_token_is_refused(client, name):
    response = call(client, BAD[name]())
    assert (response.status_code, response.json()["error"]["code"]) == (401, "UNAUTHORIZED")


def test_a_fresh_token_works(client):
    assert call(client, issue(SECRET, time.time())[0]).status_code == 200


def test_expiry_is_ninety_days():
    token, expires = issue(SECRET, 1_000_000.0)
    assert expires == 1_000_000 + 90 * 86400
    assert verify(SECRET, token, expires - 1) and verify(SECRET, token, expires) is None


def test_install_gives_a_working_token(client):
    response = bare(client).post("/v1/install")
    result = response.json()["result"]
    assert response.status_code == 200 and result["expires_at"] > time.time() + 89 * 86400
    assert call(client, result["token"]).status_code == 200


def test_two_installs_are_different(client):
    first = bare(client).post("/v1/install").json()["result"]["token"]
    second = client.post("/v1/install").json()["result"]["token"]
    assert verify(SECRET, first, time.time()) != verify(SECRET, second, time.time())


def test_health_needs_no_token(client):
    assert bare(client).get("/health").status_code == 200


def test_an_old_app_is_told_to_update_even_without_a_token(client_min_2):
    response = bare(client_min_2).post("/v1/install", headers={"X-App-Version": "1.0"})
    assert response.status_code == 426
