"""Request and response models for the public API.

``NatalChart`` does two jobs: it types the chart this server returns, and it
validates a saved chart the app sends back before the engine reads it. New
response fields must be optional, so that older saved charts still pass.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Generic, Literal, TypeVar
from zoneinfo import ZoneInfo

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

import ephemeris
from kundli import NAKSHATRAS, PLANET_NAMES, RASHI_NAMES

Sign = Literal[tuple(RASHI_NAMES[number] for number in range(1, 13))]
Nakshatra = Literal[tuple(name for name, _lord in NAKSHATRAS)]
Planet = Literal[PLANET_NAMES]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


def _calendar_date(text: str) -> str:
    parsed = date.fromisoformat(text)
    if not ephemeris.FIRST_DATE <= parsed <= ephemeris.LAST_DATE:
        raise ValueError("date outside the supported range")
    return text


def _zone(text: str) -> str:
    try:
        ZoneInfo(text)
    except Exception as exc:  # not found, or not a zone name at all
        raise ValueError("unknown timezone") from exc
    return text


def _utc_stamp(text: str) -> str:
    parsed = datetime.fromisoformat(text)
    if parsed.tzinfo is None:
        raise ValueError("timestamp needs a UTC offset")
    _calendar_date(parsed.date().isoformat())
    return text


DateText = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$"), AfterValidator(_calendar_date)]
TimeText = Annotated[str, Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]
ZoneText = Annotated[str, Field(max_length=64), AfterValidator(_zone)]
SignNumber = Annotated[int, Field(ge=1, le=12)]
House = Annotated[int, Field(ge=1, le=12)]
Pada = Annotated[int, Field(ge=1, le=4)]
Latitude = Annotated[float, Field(ge=-90, le=90)]
Longitude = Annotated[float, Field(ge=-180, le=180)]
Elevation = Annotated[float, Field(ge=-500, le=9000)]
OffsetMinutes = Annotated[int, Field(ge=-840, le=840)]
Bindus = Annotated[int, Field(ge=0, le=100)]


# --- requests ---------------------------------------------------------------


class ChartRequest(Strict):
    dob: str = Field(max_length=10)
    tob: str = Field(max_length=5)
    latitude: Latitude
    longitude: Longitude
    elevation_m: Elevation | None = None
    timezone: str = Field(max_length=64)
    place_name: str = Field(default="", max_length=200)
    utc_offset_minutes: OffsetMinutes | None = None


# --- the natal chart --------------------------------------------------------


class Coordinates(Strict):
    latitude: Latitude
    longitude: Longitude
    elevation_m: Elevation | None = None


class Ayanamsa(Strict):
    system: str = Field(max_length=40)
    value_deg: float


class ChartMetadata(Strict):
    dob: DateText
    tob: TimeText
    location: str = Field(min_length=1, max_length=400)
    coordinates: Coordinates
    timezone: ZoneText
    utc_datetime: Annotated[str, Field(max_length=40), AfterValidator(_utc_stamp)]
    ayanamsa: Ayanamsa
    elevation_assumed: bool | None = None
    utc_offset_minutes: int | None = None


class Lagna(Strict):
    sign: Sign
    sign_number: SignNumber
    degree_in_sign: float = Field(ge=0, le=30)
    nakshatra: Nakshatra
    pada: Pada
    ruling_planet: Planet


class PlanetPlacement(Strict):
    sign: Sign
    sign_number: SignNumber
    house: House
    degree_in_sign: float = Field(ge=0, le=30)
    total_degree: float = Field(ge=0, le=360)
    nakshatra: Nakshatra
    pada: Pada
    is_retrograde: bool
    is_combust: bool
    is_in_graha_yuddha: bool
    dignity: str = Field(max_length=40)
    lord_of_houses: list[House] = Field(max_length=12)
    aspected_houses: list[House] = Field(max_length=12)


class Planets(Strict):
    Sun: PlanetPlacement
    Moon: PlanetPlacement
    Mars: PlanetPlacement
    Mercury: PlanetPlacement
    Jupiter: PlanetPlacement
    Venus: PlanetPlacement
    Saturn: PlanetPlacement
    Rahu: PlanetPlacement
    Ketu: PlanetPlacement


class HouseRecord(Strict):
    sign: Sign
    sign_number: SignNumber
    planets: list[Planet] = Field(max_length=9)


def _all_twelve(value: dict) -> dict:
    if len(value) != 12:
        raise ValueError("all twelve entries are required")
    return value


HouseKey = Literal[tuple(str(number) for number in range(1, 13))]
Houses = Annotated[dict[HouseKey, HouseRecord], AfterValidator(_all_twelve)]
SignCounts = Annotated[dict[Sign, Bindus], AfterValidator(_all_twelve)]


class BinnaTables(Strict):
    Sun: SignCounts
    Moon: SignCounts
    Mars: SignCounts
    Mercury: SignCounts
    Jupiter: SignCounts
    Venus: SignCounts
    Saturn: SignCounts


class NatalAshtakavarga(Strict):
    sarvashtakavarga: SignCounts
    bhinnashtakavarga: BinnaTables
    total_bindus: int
    benchmark: int


class NavamshaPlacement(Strict):
    d1_sign: Sign
    d9_sign: Sign
    d9_dignity: str = Field(max_length=40)
    is_vargottama: bool
    is_pushkara_navamsha: bool
    navamsha_part: int = Field(ge=1, le=9)


class NavamshaLagna(Strict):
    d1_sign: Sign
    d9_sign: Sign
    navamsha_part: int = Field(ge=1, le=9)
    is_vargottama: bool
    is_pushkara_navamsha: bool


class NavamshaPlanets(Strict):
    Sun: NavamshaPlacement
    Moon: NavamshaPlacement
    Mars: NavamshaPlacement
    Mercury: NavamshaPlacement
    Jupiter: NavamshaPlacement
    Venus: NavamshaPlacement
    Saturn: NavamshaPlacement
    Rahu: NavamshaPlacement
    Ketu: NavamshaPlacement


class Navamsha(Strict):
    planets: NavamshaPlanets
    lagna: NavamshaLagna


class NatalChart(Strict):
    metadata: ChartMetadata
    lagna: Lagna
    planets: Planets
    houses: Houses
    ashtakavarga: NatalAshtakavarga
    navamsha_d9: Navamsha


# --- envelope ---------------------------------------------------------------


class Versions(Strict):
    api: str
    engine: str
    ephemeris: str
    tzdata: str


Result = TypeVar("Result")


class Envelope(BaseModel, Generic[Result]):
    result: Result
    versions: Versions
