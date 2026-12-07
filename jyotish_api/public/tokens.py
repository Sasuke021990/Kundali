"""Signed install tokens.

A token carries a random install id and the time it was issued. The server
keeps no list of installs: the signature is the proof.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets

LIFETIME_SECONDS = 90 * 86400
_MAX_TOKEN_LENGTH = 200


def _sign(secret: str, payload: str) -> str:
    return hmac.new(secret.encode(), f"v1.{payload}".encode(), hashlib.sha256).hexdigest()


def issue(secret: str, now: float) -> tuple[str, int]:
    """Return a new token and the Unix second it stops working."""
    issued = int(now)
    payload = f"{secrets.token_hex(16)}.{issued}"
    return f"{payload}.{_sign(secret, payload)}", issued + LIFETIME_SECONDS


def verify(secret: str, token: str, now: float) -> str | None:
    """Return the install id of a genuine, unexpired token."""
    if len(token) > _MAX_TOKEN_LENGTH or not token.isascii():
        return None
    payload, _, signature = token.rpartition(".")
    if not payload or not hmac.compare_digest(signature, _sign(secret, payload)):
        return None
    install_id, _, issued = payload.partition(".")
    if not issued.isdigit() or now >= int(issued) + LIFETIME_SECONDS:
        return None
    return install_id
