"""The calculation routes. They take coordinates and never look anything up."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter

from jyotish_api.public.errors import ApiError, from_engine
from jyotish_api.public.models import ChartRequest, Envelope, NatalChart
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


@router.post("/kundli/chart", response_model=Envelope[NatalChart])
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
