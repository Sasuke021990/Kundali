"""Request and response models for the public API.

``NatalChart`` does two jobs: it types the chart this server returns, and it
validates a saved chart the app sends back before the engine reads it. New
response fields must be optional, so that older saved charts still pass.
"""

from __future__ import annotations

from collections.abc import Mapping
from datetime import date, datetime
from typing import Annotated, Generic, Literal, TypeVar
from zoneinfo import ZoneInfo

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

import ephemeris
from jyotish_api.public.codes import (
    DAY_LORD_CODES,
    DIGNITIES,
    KARANA_NAMES_FULL,
    POTENCY_CODES,
    RISK_CODES,
    SADE_SATI_PHASE_CODES,
    TARA_CODES,
    TITHI_NAMES_FULL,
    YOGA_NAMES_FULL,
)
from compatibility import GANA_MAP, NADI_MAP, YONI_MAP
from kundli import DASHA_LEVELS, NAKSHATRAS, PLANET_NAMES, RASHI_NAMES

Sign = Literal[tuple(RASHI_NAMES[number] for number in range(1, 13))]
Nakshatra = Literal[tuple(name for name, _lord in NAKSHATRAS)]
Planet = Literal[PLANET_NAMES]

# The interpreted fields: a vocabulary the server interprets and the app has to
# translate, rather than a fixed set of the sky's own names.
#
# `x-open-enum` marks them for `mobile/scripts/generate-api.mjs`, which strips
# `enum` from exactly these on its way into the app's runtime validator. So the
# set is closed in the generated TypeScript — a missing sentence is a compile
# error — and open at runtime, where a value a newer server gains costs one
# missing word instead of rejecting the whole response. `Sign`, `Nakshatra` and
# `Planet` carry no marker and stay strictly validated.
_OPEN_ENUM = Field(json_schema_extra={"x-open-enum": True})


def _open(values: tuple[str, ...]):
    """A closed set in the types, left open in the app's runtime validator."""
    return Annotated[Literal[values], _OPEN_ENUM]


def _coded(mapping: Mapping[str, str]):
    """The codes a map produces, in a stable order so the schema does not churn."""
    return _open(tuple(sorted(set(mapping.values()))))


# The match vocabulary. Yoni, gana and nadi are read off the engine's own maps,
# so a value it gains reaches the schema without anyone editing two files;
# `_coded` sorts them, so the schema does not churn when a map is reordered.
# Varna, vashya and the verdict are decided by `if` chains with no map to read
# (`compatibility.py:230-256` and `:529-535`), so those three are spelled out.
Varna = _open(("Brahmin", "Kshatriya", "Vaishya", "Shudra"))
Vashya = _open(("Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"))
Yoni = _coded(YONI_MAP)
Gana = _coded(GANA_MAP)
Nadi = _coded(NADI_MAP)
MatchVerdict = _open(
    ("EXCELLENT", "GOOD_AND_FAVORABLE", "ACCEPTABLE_WITH_DOSHA_REMEDIES", "NOT_RECOMMENDED")
)

Dignity = _open(DIGNITIES)
TaraBala = _coded(TARA_CODES)
Potency = _coded(POTENCY_CODES)
DayLord = _coded(DAY_LORD_CODES)
SadeSatiPhase = _coded(SADE_SATI_PHASE_CODES)
RiskCode = _open(RISK_CODES)
TithiName = _open(TITHI_NAMES_FULL)
YogaName = _open(YOGA_NAMES_FULL)
KaranaName = _open(KARANA_NAMES_FULL)
# Not marked: these three name a level of the dasha tree, not a vocabulary. The
# tree cannot gain a level without a contract change.
DashaLevel = Literal[DASHA_LEVELS]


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


class KpRequest(ChartRequest):
    """The same birth a chart takes. KP reads it in its own zodiac and houses."""

    place_name: str = Field(
        default="",
        max_length=200,
        description="Accepted so the chart's request can be sent unchanged; not used.",
    )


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
    dignity: Dignity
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
SignBands = Annotated[dict[Sign, Potency], AfterValidator(_all_twelve)]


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
    #: The engine's own word for each sign's total, so the app bands nothing itself.
    sav_potency: SignBands
    bhinnashtakavarga: BinnaTables
    total_bindus: int
    benchmark: int


class NavamshaPlacement(Strict):
    d1_sign: Sign
    d9_sign: Sign
    d9_dignity: Dignity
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


# --- requests that read a saved chart ---------------------------------------


class TimingRequest(Strict):
    natal_chart: NatalChart
    target_date: str = Field(max_length=10)
    target_time: str = Field(default="12:00", max_length=5)


class AshtakavargaRequest(Strict):
    natal_chart: NatalChart
    target_date: str | None = Field(default=None, max_length=10)
    target_time: str = Field(default="12:00", max_length=5)


class DashaRequest(Strict):
    natal_chart: NatalChart
    as_of_date: str | None = Field(default=None, max_length=10)
    as_of_time: str = Field(default="12:00", max_length=5)


class SaturnRequest(Strict):
    natal_chart: NatalChart
    as_of_date: str = Field(max_length=10)
    as_of_time: str = Field(default="09:00", max_length=5)


class NavamshaRequest(Strict):
    natal_chart: NatalChart


class CompatibilityRequest(Strict):
    person1_chart: NatalChart  # groom role
    person2_chart: NatalChart  # bride role


# --- timing, ashtakavarga and Saturn results --------------------------------


class TransitPotencyRecord(Strict):
    """How well one slow-moving graha's current sign is supported.

    A list, not a map: the engine keys it by `"Jupiter_in_Pisces"`, which
    would leave the app parsing a key to learn whose row it is reading.
    """

    planet: Planet
    sign: Sign
    bindus: int
    transit_potency: Potency
    planet_bindus: int | None = None  # Rahu and Ketu own no sign, so have none


class AshtakavargaResult(NatalAshtakavarga):
    transit_filter_status: list[TransitPotencyRecord] | None = None


class SaturnAsOf(Strict):
    local: str
    timezone: str


class SaturnSign(Strict):
    sign: Sign
    sign_number: SignNumber


class SadeSatiSigns(Strict):
    rising: Sign
    peak: Sign
    setting: Sign


class SaturnPhase(Strict):
    phase: SadeSatiPhase
    sign: Sign
    start: str
    end: str


class SadeSati(Strict):
    current_status: bool
    is_active: bool
    current_phase: SadeSatiPhase | None
    active_house_from_moon: House
    signs: SadeSatiSigns
    next_ingress_date: str | None
    next_cycle_start: str | None
    cycle_history: list[SaturnPhase]


class AshtamaShani(Strict):
    current_status: bool
    is_active: bool
    sign: Sign
    next_ingress_date: str | None
    next_occurrence: str | None


class KantakaShani(Strict):
    current_status: bool
    is_active: bool
    from_moon: bool
    from_lagna: bool
    house_from_moon: House
    house_from_lagna: House
    sign: Sign
    moon_kantaka_sign: Sign
    lagna_kantaka_sign: Sign
    next_ingress_date: str | None
    next_occurrence: str | None


class SaturnResult(Strict):
    as_of: SaturnAsOf
    saturn: SaturnSign
    sade_sati: SadeSati
    ashtama_shani: AshtamaShani
    kantaka_shani: KantakaShani


class TargetTimestamp(Strict):
    local: str
    utc: str
    timezone: str


class DashaPeriod(Strict):
    """The dates a dasha runs between, in the chart's own timezone."""

    start: str
    end: str


class ActiveDasha(Strict):
    mahadasha: Planet
    antardasha: Planet
    pratyantardasha: Planet
    active_period_string: str
    # Additive, so neither is required: an app built against this contract
    # keeps working against a build that predates them.
    periods: dict[DashaLevel, DashaPeriod] | None = None
    next_lords: dict[DashaLevel, Planet] | None = None


class Transit(Strict):
    sign: Sign
    sign_number: SignNumber
    degree_in_sign: float
    house_from_lagna: House
    house_from_moon: House
    is_retrograde: bool
    # Within the Sun's glare today. The Sun and the nodes are never combust.
    is_combust: bool = False


class Transits(Strict):
    Sun: Transit
    Moon: Transit
    Mars: Transit
    Mercury: Transit
    Jupiter: Transit
    Venus: Transit
    Saturn: Transit
    Rahu: Transit
    Ketu: Transit


class LunarTrigger(Strict):
    transit_moon_nakshatra_index: int
    tara_bala: TaraBala
    is_tara_favorable: bool
    house_from_natal_moon: House
    is_chandrashtama: bool


class TimingResult(Strict):
    target_timestamp: TargetTimestamp
    active_dasha: ActiveDasha
    transits: Transits
    daily_lunar_trigger: LunarTrigger
    ashtakavarga: AshtakavargaResult
    saturn_cycles: SaturnResult


class DashaPeriod(Strict):
    """One Vimshottari period, dated in the birth place's own timezone."""

    lord: Planet
    start: str
    end: str
    is_current: bool
    # The mahadasha running at birth began before it, and the antardashas of it
    # that had already passed both started and ended before birth.
    started_before_birth: bool
    ended_before_birth: bool


class DashaMahadasha(DashaPeriod):
    """One Vimshottari mahadasha, dated in the birth place's own timezone, with
    the nine antardashas that fill it, opening with its own lord."""

    antardashas: list[DashaPeriod] = Field(max_length=9)


class DashaResult(Strict):
    system: Literal["Vimshottari"]
    as_of: str
    mahadashas: list[DashaMahadasha] = Field(max_length=9 * 10)


# --- the transit scan ---------------------------------------------------------

MAX_TRANSIT_STAYS = 12
MAX_TRANSIT_YEARS = 30
ScanPlanet = Literal["Jupiter", "Saturn", "Rahu", "Ketu", "Mars"]


class TransitRequest(Strict):
    natal_chart: NatalChart
    as_of_date: str | None = Field(default=None, max_length=10)
    as_of_time: str = Field(default="12:00", max_length=5)
    planets: list[ScanPlanet] | None = Field(default=None, min_length=1, max_length=5)
    stays: int = Field(default=4, ge=1, le=MAX_TRANSIT_STAYS)
    years: int = Field(default=30, ge=1, le=MAX_TRANSIT_YEARS)


class TransitPlace(Strict):
    """A sign, and the whole-sign house it is from the natal lagna and Moon."""

    sign: Sign
    sign_number: SignNumber
    house_from_lagna: House
    house_from_moon: House


class TransitStay(TransitPlace):
    """One stay of a planet in a sign, dated in the birth place's own timezone.

    A stay begins at the first crossing into its sign; a retrograde dip back
    into the previous sign stays inside it.
    """

    start: str | None  # None when the stay began before 1850
    end: str | None  # None when it ends past the wall the scan stopped at
    is_current: bool


class TransitPlanet(Strict):
    planet: ScanPlanet
    now: TransitPlace  # where the planet is at the as-of moment, dip or not
    stays: list[TransitStay] = Field(max_length=MAX_TRANSIT_STAYS)
    reason_code: Literal["YEAR_LIMIT", "EPHEMERIS_END"] | None


class TransitScanResult(Strict):
    as_of: str
    horizon: str
    stays_requested: int
    planets: list[TransitPlanet] = Field(max_length=5)


# --- compatibility ----------------------------------------------------------


class MatchMeta(Strict):
    male_dob: str
    female_dob: str
    male_moon: str
    female_moon: str


class GunMilan(Strict):
    total_score: float
    maximum_score: int
    percentage: float
    verdict: MatchVerdict


class Koota(Strict):
    score: float
    max: int


class VarnaKoota(Koota):
    male_varna: Varna
    female_varna: Varna


class VashyaKoota(Koota):
    male_vashya: Vashya
    female_vashya: Vashya


class TaraKoota(Koota):
    f_to_m_favorable: bool
    m_to_f_favorable: bool


class YoniKoota(Koota):
    male_yoni: Yoni
    female_yoni: Yoni
    is_hostile_pair: bool


class GrahaMaitriKoota(Koota):
    # A graha, so it stays strictly validated: it is one of nine, not a
    # vocabulary the server interprets.
    male_moon_lord: Planet
    female_moon_lord: Planet


class GanaKoota(Koota):
    male_gana: Gana
    female_gana: Gana
    gana_dosha: bool


class BhakootKoota(Koota):
    relative_position: str
    bhakoot_dosha: bool
    is_cancelled: bool


class NadiKoota(Koota):
    male_nadi: Nadi
    female_nadi: Nadi
    nadi_dosha: bool
    is_cancelled: bool


class Ashtakoota(Strict):
    varna: VarnaKoota
    vashya: VashyaKoota
    tara: TaraKoota
    yoni: YoniKoota
    graha_maitri: GrahaMaitriKoota
    gana: GanaKoota
    bhakoot: BhakootKoota
    nadi: NadiKoota


class ManglikPerson(Strict):
    is_manglik: bool
    raw_manglik: bool
    is_cancelled: bool
    cancellation_reason: str | None
    house_from_lagna: House
    house_from_moon: House


class Manglik(Strict):
    male: ManglikPerson
    female: ManglikPerson
    is_mutually_cancelled: bool
    is_compatible: bool


class SynastryFlags(Strict):
    active_nadi_dosha: bool
    active_bhakoot_dosha: bool
    active_gana_dosha: bool


class SeventhHouse(Strict):
    sign: Sign
    sign_number: SignNumber
    lord: Planet
    planets: list[Planet]
    mars_in_seventh_from_lagna: bool
    mars_in_seventh_from_moon: bool


class SeventhHouseSynastry(Strict):
    male: SeventhHouse
    female: SeventhHouse
    female_moon_in_male_seventh: bool
    male_moon_in_female_seventh: bool
    female_lagna_is_male_seventh: bool
    male_lagna_is_female_seventh: bool


class CompatibilityResult(Strict):
    meta: MatchMeta
    gun_milan_summary: GunMilan
    ashtakoota_breakdown: Ashtakoota
    manglik_analysis: Manglik
    synastry_flags: SynastryFlags
    seventh_house_synastry: SeventhHouseSynastry


# --- panchanga --------------------------------------------------------------


class PanchangaRequest(Strict):
    date: str = Field(max_length=10)
    at_time: str | None = Field(default=None, max_length=8)
    latitude: Latitude
    longitude: Longitude
    elevation_m: Elevation | None = None
    timezone: str = Field(max_length=64)


class PanchangaPlace(Strict):
    name: str | None
    latitude: float
    longitude: float
    elevation_m: float
    timezone: str


class SolarDay(Strict):
    sunrise: str
    sunrise_current: str
    sunrise_next: str
    sunset: str
    day_lord: DayLord


class Tithi(Strict):
    name: TithiName
    index: int
    is_rikta: bool


class NakshatraLimb(Strict):
    name: Nakshatra
    index: int


class Yoga(Strict):
    name: YogaName
    index: int
    is_malefic: bool


class Karana(Strict):
    name: KaranaName
    index: int
    is_bhadra: bool


class Limbs(Strict):
    tithi: Tithi
    nakshatra: NakshatraLimb
    yoga: Yoga
    karana: Karana


class Window(Strict):
    start: str
    end: str


class InauspiciousWindows(Strict):
    rahu_kaalam: Window
    yamaganda: Window
    gulika_kaalam: Window


class Instant(Strict):
    local: str
    is_current_solar_day: bool
    within_daytime_arc: bool
    daytime_kaalam_active: str | None
    active_inauspicious_window: str | None
    is_favorable_for_action: bool | None
    tithi: Tithi
    karana: Karana


class DailyPanchanga(Strict):
    solar_day: SolarDay
    attributes: Limbs
    inauspicious_windows: InauspiciousWindows
    instant: Instant | None = None  # only when at_time was sent


class PolarAttributes(Strict):
    """The limbs on a day without sunrise, read at the asked time or local noon."""

    local: str
    tithi: Tithi
    nakshatra: NakshatraLimb
    yoga: Yoga
    karana: Karana


class PanchangaResult(Strict):
    place: PanchangaPlace
    daily_panchanga: DailyPanchanga | None
    polar_attributes: PolarAttributes | None
    reason_code: Literal["NO_SUNRISE"] | None
    elevation_assumed: bool


# --- forecast ---------------------------------------------------------------

MAX_FORECAST_DAYS = 90


class ForecastRequest(Strict):
    natal_chart: NatalChart
    start_date: str = Field(max_length=10)
    days: int = Field(default=30, ge=1, le=MAX_FORECAST_DAYS)
    time: str = Field(default="09:00", max_length=5)


class ForecastMetadata(Strict):
    native_dob: str
    native_lagna: Sign
    forecast_start: str
    total_days: int
    time: str


class CriticalWindows(Strict):
    chandrashtama_dates: list[str]
    friction_dates: list[str]
    peak_execution_dates: list[str]
    combustion_dates: list[str]


class MajorPlanet(Strict):
    sign: Sign
    sign_number: SignNumber
    is_retrograde: bool


class SignChange(Strict):
    date: str
    planet: Planet
    from_sign: Sign
    to_sign: Sign


class MajorTransits(Strict):
    as_of: str
    planets: dict[Planet, MajorPlanet]
    sign_changes: list[SignChange]


class TransitMoon(Strict):
    sign: Sign
    house_from_moon: House
    house_from_lagna: House
    is_chandrashtama: bool


class RiskFlag(Strict):
    """One reason a day is flagged.

    `planets` is empty for every flag but combustion, whose sentence names
    the planets the Sun has swallowed.
    """

    code: RiskCode
    planets: list[Planet] = []


class ForecastDay(Strict):
    date: str
    active_dasha: str
    dasha_transition: bool
    transit_moon: TransitMoon
    tara_bala: TaraBala
    is_favorable: bool
    risk_flags: list[RiskFlag]


class ForecastResult(Strict):
    metadata: ForecastMetadata
    critical_windows: CriticalWindows
    major_transits: MajorTransits
    ashtakavarga: AshtakavargaResult
    saturn_cycles: SaturnResult
    timeline: list[ForecastDay]


# --- KP (Krishnamurti Paddhati) ---------------------------------------------


CuspNumber = Literal[tuple(str(number) for number in range(1, 13))]


class KpPoint(Strict):
    """One cusp or graha in the KP zodiac."""

    sidereal_longitude: float = Field(ge=0, le=360)
    sign: Sign
    sign_number: SignNumber
    degree_in_sign: float = Field(ge=0, le=30)
    nakshatra: Nakshatra
    star_lord: Planet
    sub_lord: Planet
    # How far the point sits from the nearer edge of its sub. A small margin
    # means the sub lord could turn over on a birth time a minute out.
    sub_margin_arcsec: float = Field(ge=0)


class KpPlanets(Strict):
    Sun: KpPoint
    Moon: KpPoint
    Mars: KpPoint
    Mercury: KpPoint
    Jupiter: KpPoint
    Venus: KpPoint
    Saturn: KpPoint
    Rahu: KpPoint
    Ketu: KpPoint


class KpResult(Strict):
    ayanamsa: Ayanamsa
    house_system: str = Field(max_length=40)
    # Placidus has no cusps inside the polar circle; there the reading carries
    # the grahas alone and says why.
    cusps: dict[CuspNumber, KpPoint] | None = None
    planets: KpPlanets | None = None
    reason_code: Literal["NO_PLACIDUS"] | None = None


# --- errors -----------------------------------------------------------------


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict


class ErrorBody(BaseModel):
    error: ErrorDetail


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
