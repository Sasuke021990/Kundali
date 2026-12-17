"""Place search from our own database. Search is POST so place text stays out of logs."""

from __future__ import annotations

from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Query, Request
from pydantic import Field

from jyotish_api.public.errors import ApiError, from_engine
from jyotish_api.public.models import (
    Envelope,
    ErrorBody,
    Latitude,
    Longitude,
    Strict,
)
from jyotish_api.public.places import normalise
from jyotish_api.public.versions import versions

MIN_SEARCH_LENGTH = 3
PAGE_SIZE = 20


Country = Annotated[str, Field(pattern=r"^[A-Z]{2}$")]
State = Annotated[str, Field(max_length=20)]
SearchText = Annotated[str, Field(max_length=100)]
Offset = Annotated[int, Field(ge=0, le=100_000)]


class SearchRequest(Strict):
    country: Country
    state: State | None = None
    query: SearchText
    district: str | None = Field(default=None, max_length=100)
    offset: Offset = 0


class ResolveRequest(Strict):
    """Either a place name with its country, or coordinates."""

    country: Country | None = None
    state: State | None = None
    city: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    offset: Offset = 0
    latitude: Latitude | None = None
    longitude: Longitude | None = None


class StateRecord(Strict):
    code: str
    name: str


class NearRecord(Strict):
    name: str
    distance_km: float


class CandidateRecord(Strict):
    id: int
    name: str
    district: str
    state: str
    country: str
    latitude: float
    longitude: float
    elevation_m: float
    elevation_assumed: bool
    timezone: str
    near: NearRecord | None


class SearchResult(Strict):
    candidates: list[CandidateRecord]
    total: int


class LocatedRecord(Strict):
    elevation_m: float
    elevation_assumed: bool
    timezone: str


class ResolveResult(Strict):
    candidates: list[CandidateRecord] | None = None
    total: int | None = None
    location: LocatedRecord | None = None


router = APIRouter(
    prefix="/v1",
    responses={status: {"model": ErrorBody} for status in (400, 401, 413, 426, 429, 500)},
)


def _answer(result) -> dict:
    return {"result": result, "versions": versions()}


def _found(request: Request, country, state, query, district, offset) -> dict:
    candidates, total = request.app.state.places.search(
        country, state, query, district=district, offset=offset, limit=PAGE_SIZE
    )
    return {"candidates": [asdict(candidate) for candidate in candidates], "total": total}


@router.get("/places/states", response_model=Envelope[list[StateRecord]])
def states(request: Request, country: Annotated[str, Query(pattern=r"^[A-Z]{2}$")]):
    return _answer(request.app.state.places.states(country))


@router.get("/places/districts", response_model=Envelope[list[str]])
def districts(
    request: Request,
    country: Annotated[str, Query(pattern=r"^[A-Z]{2}$")],
    state: Annotated[str, Query(max_length=20)],
):
    """The districts of one state, for the step between state and town.

    An empty list is an answer, not a failure: a state whose places carry no
    district has none to offer, and the caller skips the step.
    """
    return _answer(request.app.state.places.districts(country, state))


@router.get("/places/towns", response_model=Envelope[SearchResult])
def towns(
    request: Request,
    country: Annotated[str, Query(pattern=r"^[A-Z]{2}$")],
    state: Annotated[str, Query(max_length=20)],
    district: Annotated[str, Query(max_length=100)],
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
):
    """Every place in one district, a page at a time.

    `/places/search` keeps its minimum query length, which stops a caller
    walking the whole table by name. This is scoped to one district instead,
    so there is nothing to search for and nothing to guard against.
    """
    found, total = request.app.state.places.towns(
        country, state, district, offset=offset, limit=PAGE_SIZE
    )
    return _answer(
        {"candidates": [asdict(candidate) for candidate in found], "total": total}
    )


@router.post("/places/search", response_model=Envelope[SearchResult])
def search(body: SearchRequest, request: Request):
    # The minimum stops a caller walking the whole table by name. One district
    # of one state is listed in full by /places/towns, so inside one a single
    # letter will do. An empty name filters nothing and is no scope at all.
    shortest = 1 if body.state and body.district else MIN_SEARCH_LENGTH
    if len(normalise(body.query)) < shortest:
        raise ApiError("INVALID_INPUT", "Invalid value for: query.")
    return _answer(
        _found(request, body.country, body.state, body.query, body.district, body.offset)
    )


@router.post(
    "/place/resolve",
    response_model=Envelope[ResolveResult],
    response_model_exclude_unset=True,
)
def resolve(body: ResolveRequest, request: Request):
    named = body.country is not None and body.city is not None
    pointed = body.latitude is not None and body.longitude is not None
    any_name = body.country is not None or body.city is not None
    any_point = body.latitude is not None or body.longitude is not None
    if named == pointed or (named and any_point) or (pointed and any_name):
        raise ApiError("INVALID_INPUT", "Send either country and city, or latitude and longitude.")
    if named:
        return _answer(
            _found(request, body.country, body.state, body.city, body.district, body.offset)
        )
    try:
        spot = request.app.state.places.at(body.latitude, body.longitude)
    except ValueError as exc:
        raise from_engine(exc) from exc
    return _answer({"location": asdict(spot)})
