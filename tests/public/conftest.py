"""A public app over temporary paths, with two routes that exist only in tests."""

from __future__ import annotations

import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from jyotish_api.public.app import create_app
from jyotish_api.public.codes import to_codes
from jyotish_api.public.settings import Settings
from jyotish_api.public.tokens import issue
from kundli import compute_chart_at, kundli_as_dict

SECRET = "test-secret-0123456789abcdef-0123456789"


class Echo(BaseModel):
    days: int | None = None


def make_client(tmp_path: Path, **overrides) -> TestClient:
    values = {
        "token_secret": SECRET,
        "places_path": tmp_path / "places.sqlite",
        "limits_path": tmp_path / "limits.sqlite",
        # Most tests send more than a minute's allowance; limits are tested on their own.
        "limit_exempt_ips": frozenset({"testclient"}),
        **overrides,
    }
    app = create_app(Settings(**values))

    @app.post("/v1/echo")
    def echo(body: Echo) -> dict:
        return {"days": body.days}

    @app.post("/v1/crash")
    def crash() -> dict:
        raise RuntimeError("born 1990-04-02 at 15.4298")

    client = TestClient(app)
    client.headers["Authorization"] = f"Bearer {issue(SECRET, time.time())[0]}"
    return client


@pytest.fixture
def client(tmp_path):
    return make_client(tmp_path)


@pytest.fixture
def client_limited(tmp_path):
    return make_client(tmp_path, limit_exempt_ips=frozenset())


@pytest.fixture
def client_min_2(tmp_path):
    return make_client(tmp_path, min_app_version="2.0.0")


def chart_request(case: dict) -> dict:
    return {
        "dob": case["dob"],
        "tob": case["tob"],
        "latitude": case["latitude"],
        "longitude": case["longitude"],
        "elevation_m": case["elevation_m"],
        "timezone": case["timezone"],
        "place_name": case["id"],
    }


def engine_chart(request: dict) -> dict:
    """What the chart route answers: the engine's chart with its interpreted fields coded.

    Every fixture built on this is posted back as a `natal_chart`, and the app only
    ever has the coded chart to send, so this is the shape the request models type.
    """
    return to_codes(kundli_as_dict(
        compute_chart_at(
            request["dob"],
            request["tob"],
            latitude=request["latitude"],
            longitude=request["longitude"],
            timezone_name=request["timezone"],
            elevation_m=request["elevation_m"],
            place_name=request["place_name"],
        )
    ))


@pytest.fixture
def gadag_request(baseline):
    return chart_request(baseline["charts"][0])


@pytest.fixture
def gadag_engine_chart(gadag_request):
    return engine_chart(gadag_request)


@pytest.fixture
def all_chart_requests(baseline):
    return [chart_request(case) for case in baseline["charts"] if case["dob"] >= "1900-01-01"]


@pytest.fixture
def chart(gadag_engine_chart):
    """A saved chart, as the app would send it back."""
    return gadag_engine_chart


@pytest.fixture
def other_chart(baseline):
    return engine_chart(chart_request(baseline["charts"][1]))


@pytest.fixture
def client_one_slot(tmp_path):
    return make_client(tmp_path, forecast_slots=1)


@pytest.fixture
def london_chart(baseline):
    """A birth in a zone that changes offset, so boundaries show both."""
    case = next(c for c in baseline["charts"] if c["id"] == "london")
    return engine_chart(chart_request(case))


@pytest.fixture
def mumbai1900_chart(baseline):
    """A birth whose zone carried an offset that was not a whole minute."""
    case = next(c for c in baseline["charts"] if c["id"] == "mumbai1900")
    return engine_chart(chart_request(case))
