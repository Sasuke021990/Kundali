"""Version keys sent with results, so the app knows when a cache is stale."""

from __future__ import annotations

from functools import lru_cache
from importlib.metadata import version

API_VERSION = "1"
# Raise this whenever a calculation changes its answer.
ENGINE_VERSION = "1.0.0"
EPHEMERIS_VERSION = "de440s"


@lru_cache(maxsize=1)
def _tzdata_version() -> str:
    return version("tzdata")


def versions() -> dict[str, str]:
    return {
        "api": API_VERSION,
        "engine": ENGINE_VERSION,
        "ephemeris": EPHEMERIS_VERSION,
        "tzdata": _tzdata_version(),
    }
