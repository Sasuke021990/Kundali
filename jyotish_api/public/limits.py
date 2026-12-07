"""Fixed-window request counters in SQLite, shared by every worker process.

Keys are hashed with the server secret, so the file holds no addresses or
install ids. Counters are deleted after 24 hours.
"""

from __future__ import annotations

import hashlib
import hmac
import ipaddress
import math
import sqlite3
from contextlib import closing
from pathlib import Path

KEEP_SECONDS = 86400


def address_key(address: str) -> str:
    """What one caller's address is counted as.

    An IPv6 subscriber holds at least a /64 and can move around inside it, so
    the whole /64 is one caller. IPv4 addresses are counted one by one.
    """
    try:
        found = ipaddress.ip_address(address)
    except ValueError:
        return address
    if found.version == 4:
        return str(found)
    if found.ipv4_mapped:
        return str(found.ipv4_mapped)
    return str(ipaddress.ip_network((int(found) >> 64 << 64, 64)))


class Limiter:
    def __init__(self, path: Path, secret: str) -> None:
        self.path = Path(path)
        self._secret = secret.encode()
        self._ready = False
        self._swept = -math.inf

    def _connect(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.path, timeout=5.0, isolation_level=None)
        if not self._ready:
            try:
                db.execute("PRAGMA journal_mode=WAL")
            except sqlite3.OperationalError:
                pass  # another worker is switching it right now
            db.execute(
                "CREATE TABLE IF NOT EXISTS counters ("
                "key TEXT, window_start INTEGER, count INTEGER, PRIMARY KEY (key, window_start))"
            )
            db.execute("CREATE INDEX IF NOT EXISTS counters_by_age ON counters (window_start)")
            self._ready = True
        # Losing the last counts in a crash is harmless; waiting on the disk is not.
        db.execute("PRAGMA synchronous=OFF")
        return db

    def hit(self, key: str, limit: int, now: float, window: int = 60) -> int | None:
        """Count one request. Return the seconds to wait when it is over ``limit``."""
        start = int(now // window) * window
        hashed = hmac.new(self._secret, key.encode(), hashlib.sha256).hexdigest()
        with closing(self._connect()) as db:
            if now - self._swept >= window:
                db.execute("DELETE FROM counters WHERE window_start < ?", (now - KEEP_SECONDS,))
                self._swept = now
            (count,) = db.execute(
                "INSERT INTO counters VALUES (?, ?, 1) "
                "ON CONFLICT (key, window_start) DO UPDATE SET count = count + 1 "
                "RETURNING count",
                (hashed, start),
            ).fetchall()[0]
        if count <= limit:
            return None
        return max(1, math.ceil(start + window - now))
