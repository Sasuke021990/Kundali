"""The calculation routes. They take coordinates and never look anything up."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter

import ephemeris
from jyotish_api import service
from jyotish_api.public.errors import ApiError, from_engine
from jyotish_api.public.models import (
    AshtakavargaRequest,
    AshtakavargaResult,
    ChartRequest,
    CompatibilityRequest,
    CompatibilityResult,
    Envelope,
    NatalChart,
    Navamsha,
    NavamshaRequest,
    SaturnRequest,
    SaturnResult,
    TimingRequest,
    TimingResult,
)
from jyotish_api.public.versions import versions
from kundli import _parse_dob, compute_chart_at, kundli_as_dict

FIRST_BIRTH_DATE = date(1900, 1, 1)

router = APIRouter(prefix="/v1")


def _run(calculate: Callable[[], Any]) -> dict[str, Any]:
    try:
        result = calculate()
    except ValueError as exc:
        raise from_engine(exc) from exc
    return {"result": result, "versions": versions()}


def _check_birth_date(dob: str) -> None:
    born = _parse_dob(dob).date()
    # The latest date that has started anywhere on Earth.
    today = datetime.now(timezone(timedelta(hours=14))).date()
    if not FIRST_BIRTH_DATE <= born <= today:
        raise ApiError(
            "DATE_OUT_OF_RANGE",
            f"Birth date must be from {FIRST_BIRTH_DATE} to today.",
        )


def _route(path: str, result: type) -> Callable:
    # exclude_unset keeps a response to exactly the keys the engine produced.
    return router.post(path, response_model=Envelope[result], response_model_exclude_unset=True)


def _saved(chart: NatalChart) -> dict[str, Any]:
    """The chart as the engine reads it, with only the keys the app sent."""
    return chart.model_dump(exclude_unset=True, exclude_none=True)


def _check_target_date(value: str, born: str, name: str = "target date") -> None:
    wanted = _parse_dob(value, name).date()
    first = _parse_dob(born).date()
    if not first <= wanted <= ephemeris.LAST_DATE:
        raise ApiError(
            "DATE_OUT_OF_RANGE",
            f"The {name} must be from the birth date to {ephemeris.LAST_DATE}.",
        )


@_route("/kundli/chart", NatalChart)
def chart(body: ChartRequest):
    def calculate():
        _check_birth_date(body.dob)
        assumed = body.elevation_m is None
        return kundli_as_dict(
            compute_chart_at(
                body.dob,
                body.tob,
                latitude=body.latitude,
                longitude=body.longitude,
                timezone_name=body.timezone,
                elevation_m=0.0 if assumed else body.elevation_m,
                place_name=body.place_name,
                utc_offset_minutes=body.utc_offset_minutes,
                elevation_assumed=assumed,
            )
        )

    return _run(calculate)


@_route("/timing", TimingResult)
def timing(body: TimingRequest):
    def calculate():
        _check_target_date(body.target_date, body.natal_chart.metadata.dob)
        return service.build_timing(body.target_date, body.target_time, _saved(body.natal_chart))

    return _run(calculate)


@_route("/ashtakavarga", AshtakavargaResult)
def ashtakavarga(body: AshtakavargaRequest):
    def calculate():
        if body.target_date is not None:
            _check_target_date(body.target_date, body.natal_chart.metadata.dob)
        return service.build_ashtakavarga(
            _saved(body.natal_chart),
            target_date=body.target_date,
            target_time=body.target_time,
        )

    return _run(calculate)


@_route("/saturn-cycles", SaturnResult)
def saturn_cycles(body: SaturnRequest):
    def calculate():
        _check_target_date(body.as_of_date, body.natal_chart.metadata.dob, "as-of date")
        return service.build_saturn_cycles(
            body.as_of_date, body.as_of_time, _saved(body.natal_chart)
        )

    return _run(calculate)


@_route("/navamsha", Navamsha)
def navamsha(body: NavamshaRequest):
    return _run(lambda: service.build_navamsha(_saved(body.natal_chart)))


@_route("/compatibility", CompatibilityResult)
def compatibility(body: CompatibilityRequest):
    return _run(
        lambda: service.build_compatibility(
            _saved(body.person1_chart), _saved(body.person2_chart)
        )
    )
