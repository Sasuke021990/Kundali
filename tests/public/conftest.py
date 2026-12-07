"""A public app over temporary paths, with two routes that exist only in tests."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from jyotish_api.public.app import create_app
from jyotish_api.public.settings import Settings

SECRET = "test-secret-0123456789abcdef-0123456789"


class Echo(BaseModel):
    days: int | None = None


def make_client(tmp_path: Path, **overrides) -> TestClient:
    values = {
        "token_secret": SECRET,
        "places_path": tmp_path / "places.sqlite",
        "limits_path": tmp_path / "limits.sqlite",
        **overrides,
    }
    app = create_app(Settings(**values))

    @app.post("/v1/echo")
    def echo(body: Echo) -> dict:
        return {"days": body.days}

    @app.post("/v1/crash")
    def crash() -> dict:
        raise RuntimeError("born 1990-04-02 at 15.4298")

    return TestClient(app)


@pytest.fixture
def client(tmp_path):
    return make_client(tmp_path)


@pytest.fixture
def client_min_2(tmp_path):
    return make_client(tmp_path, min_app_version="2.0.0")
