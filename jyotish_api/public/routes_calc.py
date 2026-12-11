"""The calculation routes. They take coordinates and never look anything up."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Request

import ephemeris
import kp as kp_engine
from jyotish_api import service
from jyotish_api.public.codes import to_codes
from jyotish_api.public.errors import ApiError, from_engine
from jyotish_api.public.models import (
    AshtakavargaRequest,
    AshtakavargaResult,
    ChartRequest,
    CompatibilityRequest,
    CompatibilityResult,
    DashaRequest,
    DashaResult,
    Envelope,
    ErrorBody,
    ForecastRequest,
    ForecastResult,
    KpRequest,
    KpResult,
    NatalChart,
    Navamsha,
    NavamshaRequest,
    PanchangaRequest,
    PanchangaResult,
    SaturnRequest,
    SaturnResult,
    TimingRequest,
    TimingResult,
    TransitRequest,
    TransitScanResult,
)
from jyotish_api.public.versions import versions
from kundli import _parse_dob, compute_chart_at, kundli_as_dict
from panchanga import NoSunriseError, limbs_without_sunrise

FIRST_BIRTH_DATE = date(1900, 1, 1)
BUSY_RETRY_SECONDS = 5

router = APIRouter(
    prefix="/v1",
    responses={status: {"model": ErrorBody} for status in (400, 401, 413, 426, 429, 500, 503)},
)


def _run(calculate: Callable[[], Any]) -> dict[str, Any]:
    try:
        result = calculate()
    except ValueError as exc:
        raise from_engine(exc) from exc
    # The engine glosses its own vocabulary for a person reading it. The app
    # owns its wording, so what leaves here is codes.
    return {"result": to_codes(result), "versions": versions()}


def _latest_date() -> date:
    """The latest date that has started anywhere on Earth."""
    return datetime.now(timezone(timedelta(hours=14))).date()


def _check_birth_date(dob: str) -> None:
    born = _parse_dob(dob).date()
    today = _latest_date()
    if not FIRST_BIRTH_DATE <= born <= today:
        raise ApiError(
            "DATE_OUT_OF_RANGE",
            f"Birth date must be from {FIRST_BIRTH_DATE} to today.",
        )


def _route(path: str, result: type) -> Callable:
    # exclude_unset keeps a response to exactly the keys the engine produced.
    return router.post(path, response_model=Envelope[result], response_model_exclude_unset=True)


def _saved(chart: NatalChart) -> dict[str, Any]:
    """The chart as the engine reads it, with only the keys the app sent.

    The chart route makes charts born from 1900 to today, so a saved chart
    with any other birth date was not made here and is refused as a chart.
    """
    born = _parse_dob(chart.metadata.dob).date()
    if not FIRST_BIRTH_DATE <= born <= _latest_date():
        raise ApiError(
            "INVALID_CHART",
            f"The saved chart's birth date must be from {FIRST_BIRTH_DATE} to today.",
        )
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


@_route("/kp", KpResult)
def kp(body: KpRequest):
    def calculate():
        _check_birth_date(body.dob)
        return kp_engine.compute_kp(
            body.dob,
            body.tob,
            latitude=body.latitude,
            longitude=body.longitude,
            timezone_name=body.timezone,
            elevation_m=body.elevation_m,
            utc_offset_minutes=body.utc_offset_minutes,
        )

    return _run(calculate)


@_route("/dasha", DashaResult)
def dasha(body: DashaRequest):
    def calculate():
        if body.as_of_date is not None:
            _check_target_date(body.as_of_date, body.natal_chart.metadata.dob, "as-of date")
        return service.build_dasha_table(
            _saved(body.natal_chart),
            as_of_date=body.as_of_date,
            as_of_time=body.as_of_time,
        )

    return _run(calculate)


@_route("/transits", TransitScanResult)
def transit_scan(body: TransitRequest):
    def calculate():
        if body.as_of_date is not None:
            _check_target_date(body.as_of_date, body.natal_chart.metadata.dob, "as-of date")
        return service.build_transit_scan(
            _saved(body.natal_chart),
            as_of_date=body.as_of_date,
            as_of_time=body.as_of_time,
            planets=body.planets,
            stays=body.stays,
            years=body.years,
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


@_route("/panchanga", PanchangaResult)
def panchanga(body: PanchangaRequest):
    def calculate():
        wanted = _parse_dob(body.date, "date").date()
        if not FIRST_BIRTH_DATE <= wanted <= ephemeris.LAST_DATE:
            raise ApiError(
                "DATE_OUT_OF_RANGE",
                f"The date must be from {FIRST_BIRTH_DATE} to {ephemeris.LAST_DATE}.",
            )
        assumed = body.elevation_m is None
        elevation = 0.0 if assumed else body.elevation_m
        try:
            found = service.build_panchanga(
                body.date,
                body.at_time,
                None,
                body.latitude,
                body.longitude,
                elevation,
                body.timezone,
            )
            reason = None
            polar = None
        except NoSunriseError:
            place = {
                "name": None,
                "latitude": round(body.latitude, 4),
                "longitude": round(body.longitude, 4),
                "elevation_m": round(elevation, 1),
                "timezone": body.timezone,
            }
            found = {"place": place, "daily_panchanga": None}
            reason = "NO_SUNRISE"
            polar = limbs_without_sunrise(body.date, body.at_time, body.timezone)
        return {**found, "polar_attributes": polar, "reason_code": reason, "elevation_assumed": assumed}

    return _run(calculate)


@_route("/forecast", ForecastResult)
def forecast(body: ForecastRequest, request: Request):
    # A forecast is the slow request, so only a few run at once.
    slots = request.app.state.forecast_slots
    if not slots.acquire(blocking=False):
        raise ApiError(
            "BUSY",
            "The service is busy. Try again shortly.",
            status=429,
            retry_after=BUSY_RETRY_SECONDS,
        )

    def calculate():
        born = body.natal_chart.metadata.dob
        _check_target_date(body.start_date, born, "start date")
        last = _parse_dob(body.start_date).date() + timedelta(days=body.days - 1)
        _check_target_date(last.isoformat(), born, "last forecast date")
        return service.build_forecast(
            body.start_date,
            body.days,
            body.time,
            _saved(body.natal_chart),
            include_panchanga=False,
        )

    try:
        return _run(calculate)
    finally:
        slots.release()
