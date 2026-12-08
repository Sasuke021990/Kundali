"""KP (Krishnamurti Paddhati): ayanamsa, Placidus cusps and sub lords.

The reference values come from Jagannatha Hora; `tests/reference/jhora_kp.json`
records the settings they were read under.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from conftest import angle_diff

import ephemeris
import kp
from kundli import NAKSHATRAS, NAKSHATRA_SPAN

JHORA_KP = Path(__file__).parent / "reference" / "jhora_kp.json"
BASELINE = json.loads(
    (Path(__file__).parent / "baseline" / "engine_baseline.json").read_text(encoding="utf-8")
)
# Placidus has no answer inside the polar circle, so those births are excluded
# from the shape tests and get a test of their own.
NON_POLAR_IDS = [case["id"] for case in BASELINE["charts"] if abs(case["latitude"]) < 66.0]

# The Gadag baseline birth, 1990-04-02 06:30 in Asia/Kolkata.
GADAG_JD = ephemeris.julian_day(datetime(1990, 4, 2, 1, 0, tzinfo=timezone.utc))


def reference() -> dict:
    return json.loads(JHORA_KP.read_text(encoding="utf-8"))


def julian_day_of(birth: dict) -> float:
    local = datetime.fromisoformat(f"{birth['dob']}T{birth['tob']}")
    return ephemeris.julian_day(local.replace(tzinfo=ZoneInfo(birth["timezone"])))


def cusps_of(birth: dict) -> tuple[float, ...]:
    jd = julian_day_of(birth)
    return ephemeris.placidus_cusps(
        jd, birth["latitude"], birth["longitude"], ephemeris.kp_ayanamsa(jd)
    )


@pytest.fixture(params=[case["id"] for case in reference()["cases"]])
def kp_case(request, baseline):
    """One birth: what Jagannatha Hora showed, and the birth it was read for."""
    expected = next(c for c in reference()["cases"] if c["id"] == request.param)
    birth = next(c for c in baseline["charts"] if c["id"] == request.param)
    return expected, birth


@pytest.fixture(params=NON_POLAR_IDS)
def non_polar_birth(request, baseline):
    return next(c for c in baseline["charts"] if c["id"] == request.param)


# --- the ayanamsa -----------------------------------------------------------


def test_kp_ayanamsa_matches_the_krishnamurti_anchor():
    assert ephemeris.kp_ayanamsa(2415020.0) == pytest.approx(22.363889, abs=1e-6)


def test_kp_ayanamsa_sits_behind_lahiri_by_the_gap_jagannatha_hora_shows():
    gap = ephemeris.lahiri_ayanamsa(GADAG_JD) - ephemeris.kp_ayanamsa(GADAG_JD)
    assert gap == pytest.approx(0.096603, abs=0.0001)


def test_kp_ayanamsa_rejects_a_date_outside_the_ephemeris():
    with pytest.raises(ValueError):
        ephemeris.kp_ayanamsa(2396758.0)


# --- Placidus cusps ---------------------------------------------------------


def test_placidus_cusps_match_jagannatha_hora(kp_case):
    expected, birth = kp_case
    ours = cusps_of(birth)
    apart = {
        number + 1: {"engine": round(mine, 6), "jhora": theirs}
        for number, (mine, theirs) in enumerate(zip(ours, expected["cusps"]))
        if angle_diff(mine, theirs) > 0.01
    }
    assert apart == {}


def test_placidus_cusp_spacing_matches_jagannatha_hora(kp_case):
    """The division alone, with the known ascendant gap taken out of both."""
    expected, birth = kp_case
    ours = cusps_of(birth)
    theirs = expected["cusps"]
    apart = {
        number + 1: {
            "engine": round((mine - ours[0]) % 360.0, 6),
            "jhora": round((other - theirs[0]) % 360.0, 6),
        }
        for number, (mine, other) in enumerate(zip(ours, theirs))
        if angle_diff((mine - ours[0]) % 360.0, (other - theirs[0]) % 360.0) > 0.001
    }
    assert apart == {}


def test_placidus_cusps_run_in_zodiacal_order(non_polar_birth):
    ours = cusps_of(non_polar_birth)
    assert len(ours) == 12
    spans = [(ours[(number + 1) % 12] - ours[number]) % 360.0 for number in range(12)]
    assert all(0.0 < span < 180.0 for span in spans), non_polar_birth["id"]
    assert sum(spans) == pytest.approx(360.0)


def test_placidus_opposite_cusps_are_half_a_circle_apart(non_polar_birth):
    ours = cusps_of(non_polar_birth)
    for number in range(6):
        assert angle_diff(ours[number + 6], ours[number] + 180.0) < 1e-9


# Kiruna, 67.86 N, just inside the polar circle. Four cusps there can still
# rise and set at some hours, so the refusal cannot be left to the cusps.
KIRUNA = {
    "id": "kiruna",
    "dob": "1990-03-15",
    "tob": "18:00",
    "latitude": 67.8558,
    "longitude": 20.2253,
    "timezone": "Europe/Stockholm",
    "elevation_m": 500.0,
}


def test_placidus_is_undefined_inside_the_polar_circle(baseline):
    for identifier in ("tromso", "longyearbyen"):
        birth = next(case for case in baseline["charts"] if case["id"] == identifier)
        with pytest.raises(ephemeris.PlacidusUndefined):
            cusps_of(birth)


def test_placidus_is_undefined_even_where_the_cusps_themselves_would_rise():
    with pytest.raises(ephemeris.PlacidusUndefined):
        cusps_of(KIRUNA)


def test_a_reading_just_inside_the_polar_circle_says_no_placidus():
    result = kp.compute_kp(
        KIRUNA["dob"],
        KIRUNA["tob"],
        latitude=KIRUNA["latitude"],
        longitude=KIRUNA["longitude"],
        timezone_name=KIRUNA["timezone"],
    )
    assert (result["reason_code"], result["cusps"]) == ("NO_PLACIDUS", None)


def test_the_first_cusp_is_the_ascendant_moved_into_the_kp_zodiac(non_polar_birth):
    """Guards against cusp 1 drifting from the engine's own ascendant."""
    julian_day = julian_day_of(non_polar_birth)
    ascendant = ephemeris.sidereal_ascendant(
        julian_day, non_polar_birth["latitude"], non_polar_birth["longitude"]
    )
    moved = (
        ascendant
        + ephemeris.lahiri_ayanamsa(julian_day)
        - ephemeris.kp_ayanamsa(julian_day)
    ) % 360.0
    assert angle_diff(cusps_of(non_polar_birth)[0], moved) < 1e-9


# --- the ascendant gap ------------------------------------------------------
#
# The engine's ascendant sits 7 to 16 arcseconds from the program's. The gap is
# the engine's own, older than the KP module, and `tests/reference/README.md`
# records what was tried. This test holds the bound so it cannot grow unnoticed.

LAHIRI_REFERENCE = Path(__file__).parent / "reference" / "jhora.json"
ASCENDANT_BOUND_ARCSECONDS = 20.0


@pytest.fixture(params=["gadag", "hubli", "london", "newyork"])
def lahiri_case(request, baseline):
    if not LAHIRI_REFERENCE.is_file():
        pytest.skip("tests/reference/jhora.json not provided")
    reference = json.loads(LAHIRI_REFERENCE.read_text(encoding="utf-8"))
    expected = next(c for c in reference["cases"] if c["id"] == request.param)
    birth = next(c for c in baseline["charts"] if c["id"] == request.param)
    return expected, birth


def test_ascendant_gap_from_jagannatha_hora_stays_under_twenty_arcseconds(lahiri_case):
    expected, birth = lahiri_case
    ours = ephemeris.sidereal_ascendant(
        julian_day_of(birth), birth["latitude"], birth["longitude"]
    )
    gap = angle_diff(ours, expected["longitudes"]["Lagna"]) * 3600.0
    assert gap < ASCENDANT_BOUND_ARCSECONDS, {
        "arcseconds": round(gap, 2),
        "engine": round(ours, 6),
        "jhora": expected["longitudes"]["Lagna"],
    }


# --- the sub-lord division --------------------------------------------------


def subs_of(nakshatra: str) -> list[str]:
    return [sub.lord for sub in kp.SUBS if sub.nakshatra == nakshatra]


def test_every_nakshatra_holds_nine_subs_that_fill_its_span():
    for name, _star_lord in NAKSHATRAS:
        widths = [sub.end - sub.start for sub in kp.SUBS if sub.nakshatra == name]
        assert len(widths) == 9, name
        assert sum(widths) == pytest.approx(NAKSHATRA_SPAN, abs=1e-9), name


def test_a_nakshatra_opens_with_a_sub_of_its_own_lord():
    for name, star_lord in NAKSHATRAS:
        assert subs_of(name)[0] == star_lord, name


def test_the_subs_of_ashwini_follow_the_vimshottari_order():
    assert subs_of("Ashwini") == [
        "Ketu",
        "Venus",
        "Sun",
        "Moon",
        "Mars",
        "Rahu",
        "Jupiter",
        "Saturn",
        "Mercury",
    ]


def test_the_zodiac_holds_249_subs():
    """The KP tables' 249: 243 subs, six of them cut in two by a sign edge."""
    cut = [
        edge
        for edge in range(0, 360, 30)
        if any(sub.start < edge < sub.end - 1e-9 for sub in kp.SUBS)
    ]
    assert len(kp.SUBS) == 27 * 9 == 243
    assert cut == [30, 90, 150, 210, 270, 330]
    assert len(kp.SUBS) + len(cut) == 249


def test_zero_aries_is_ashwini_under_ketu_and_ketu():
    assert kp.star_and_sub(0.0) == ("Ashwini", "Ketu", "Ketu")


def test_the_margin_falls_to_zero_at_a_sub_edge():
    edge = NAKSHATRA_SPAN * 7.0 / 120.0
    assert kp.sub_margin_arcsec(edge) == pytest.approx(0.0, abs=1e-6)
    assert kp.star_and_sub(edge) == ("Ashwini", "Ketu", "Venus")


def test_the_margin_is_measured_from_the_nearer_edge():
    first = kp.SUBS[0]
    half = (first.end - first.start) * 1800.0
    middle = (first.start + first.end) / 2.0
    assert kp.sub_margin_arcsec(middle) == pytest.approx(half, abs=1e-6)
    assert kp.sub_margin_arcsec(first.end - 1.0 / 3600.0) == pytest.approx(1.0, abs=1e-6)
    assert kp.sub_margin_arcsec(first.start + 2.0 / 3600.0) == pytest.approx(2.0, abs=1e-6)


# --- a whole KP reading -----------------------------------------------------


def kp_reading(birth: dict) -> dict:
    return kp.compute_kp(
        birth["dob"],
        birth["tob"],
        latitude=birth["latitude"],
        longitude=birth["longitude"],
        timezone_name=birth["timezone"],
        elevation_m=birth["elevation_m"],
    )


def test_cuspal_sub_lords_match_jagannatha_hora(kp_case):
    expected, birth = kp_case
    if "cusp_lords" not in expected:
        pytest.skip(f"{birth['id']}: the cusp lords have not been read yet")
    cusps = kp_reading(birth)["cusps"]
    apart = {}
    for number, pair in enumerate(expected["cusp_lords"], start=1):
        cusp = cusps[str(number)]
        ours = [cusp["star_lord"], cusp["sub_lord"]]
        if ours != pair:
            apart[number] = {
                "engine": ours,
                "jhora": pair,
                "margin_arcsec": cusp["sub_margin_arcsec"],
            }
    assert apart == {}


def test_planet_sub_lords_match_jagannatha_hora(kp_case):
    expected, birth = kp_case
    if "planet_lords" not in expected:
        pytest.skip(f"{birth['id']}: the planet lords have not been read yet")
    planets = kp_reading(birth)["planets"]
    apart = {}
    for name, pair in expected["planet_lords"].items():
        ours = [planets[name]["star_lord"], planets[name]["sub_lord"]]
        if ours != pair:
            apart[name] = {
                "engine": ours,
                "jhora": pair,
                "margin_arcsec": planets[name]["sub_margin_arcsec"],
            }
    assert apart == {}


def test_a_polar_birth_is_answered_not_refused():
    result = kp.compute_kp(
        "1995-10-05",
        "12:00",
        latitude=78.2232,
        longitude=15.6267,
        timezone_name="Arctic/Longyearbyen",
    )
    assert result["reason_code"] == "NO_PLACIDUS"
    assert result["cusps"] is None
    assert result["planets"]["Sun"]["sub_lord"]


def test_a_kp_reading_names_its_ayanamsa_and_house_system(baseline):
    birth = next(case for case in baseline["charts"] if case["id"] == "gadag")
    result = kp_reading(birth)
    assert result["house_system"] == "Placidus"
    assert result["ayanamsa"]["system"] == "Krishnamurti (KP)"
    assert result["ayanamsa"]["value_deg"] == pytest.approx(
        ephemeris.kp_ayanamsa(julian_day_of(birth)), abs=1e-6
    )
    assert result["reason_code"] is None
    first = result["cusps"]["1"]
    assert first["sign_number"] == 12 and first["sign"] == "Pisces"
    assert 0.0 <= first["degree_in_sign"] < 30.0
