"""Server settings, read from environment variables."""

from __future__ import annotations

import os
import tempfile
from dataclasses import dataclass
from pathlib import Path

MIN_SECRET_LENGTH = 32
_DEFAULT_PLACES = Path(__file__).resolve().parents[2] / "data" / "places.sqlite"


@dataclass(frozen=True)
class Settings:
    token_secret: str
    places_path: Path
    limits_path: Path
    min_app_version: str = "0.0.0"
    forecast_slots: int = 2
    limit_exempt_ips: frozenset[str] = frozenset()

    def __post_init__(self) -> None:
        if len(self.token_secret) < MIN_SECRET_LENGTH:
            raise ValueError(
                f"JYOTISH_TOKEN_SECRET must be at least {MIN_SECRET_LENGTH} characters."
            )
        if self.forecast_slots < 1:
            raise ValueError("JYOTISH_FORECAST_SLOTS must be at least 1.")

    @classmethod
    def from_env(cls) -> "Settings":
        exempt = os.environ.get("JYOTISH_LIMIT_EXEMPT_IPS", "")
        return cls(
            token_secret=os.environ.get("JYOTISH_TOKEN_SECRET", ""),
            places_path=Path(os.environ.get("JYOTISH_PLACES_PATH") or _DEFAULT_PLACES),
            limits_path=Path(
                os.environ.get("JYOTISH_LIMITS_PATH")
                or Path(tempfile.gettempdir()) / "jyotish-limits.sqlite"
            ),
            min_app_version=os.environ.get("JYOTISH_MIN_APP_VERSION", "0.0.0"),
            forecast_slots=int(os.environ.get("JYOTISH_FORECAST_SLOTS", "2")),
            limit_exempt_ips=frozenset(part.strip() for part in exempt.split(",") if part.strip()),
        )
