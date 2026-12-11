"""Codes for the fields the engine spells out in English.

The engine answers a person, so it glosses its own vocabulary: it says
``"Vipat (Obstacles / Unplanned losses)"``. The public API answers an app,
which owns its wording and has to translate it, so on the way out those values
become codes and the gloss is dropped.

Nothing here touches the engine. Its vocabulary is checked against Jagannatha
Hora and captured in the baselines, and one of its own branches matches on the
glossed text (``kundli.py`` reads ``"Naidhana" in tara_bala``), so the mapping
belongs on this side of the wall.

Every map is spelled out rather than derived, so a value the engine gains fails
``tests/public/test_codes.py`` instead of being handed to the app as a code it
has never seen.
"""

from __future__ import annotations

import copy
from collections.abc import Callable, Mapping
from typing import Any

from panchanga import VARA_LORDS, YOGA_NAMES, _karana_name, _tithi_name

TARA_CODES: Mapping[str, str] = {
    "Janma (Vulnerability / Mental stress)": "JANMA",
    "Sampat (Wealth / Material progress)": "SAMPAT",
    "Vipat (Obstacles / Unplanned losses)": "VIPAT",
    "Kshema (Comfort / Protection & ease)": "KSHEMA",
    "Pratyak (Friction / Resistance)": "PRATYAK",
    "Sadhana (Accomplishment / Execution)": "SADHANA",
    "Naidhana (Crisis / High friction)": "NAIDHANA",
    "Mitra (Friendly / Cooperation)": "MITRA",
    "Parama Mitra (Supreme favor / High gains)": "PARAMA_MITRA",
}

POTENCY_CODES: Mapping[str, str] = {
    "Very High (Protected)": "VERY_HIGH",
    "High (Protected)": "HIGH",
    "Average (Benchmark)": "AVERAGE",
    "Below Average": "BELOW_AVERAGE",
    "Weak / High Vulnerability": "WEAK",
}

SADE_SATI_PHASE_CODES: Mapping[str, str] = {
    "Rising (12th)": "RISING",
    "Peak (1st)": "PEAK",
    "Setting (2nd)": "SETTING",
}

# Derived, unlike the others: the week cannot gain a day, so there is no drift
# for a spelled-out map to catch.
DAY_LORD_CODES: Mapping[str, str] = {
    f"{lord} ({vara})": lord.upper() for lord, vara in VARA_LORDS
}

# ``planet_dignity`` returns one of these four and nothing else. Rahu and Ketu
# own no sign, so for them "Own" never occurs.
DIGNITIES: tuple[str, ...] = ("Exalted", "Debilitated", "Own", "Neutral")

# The engine builds a tithi's name from its paksha and a karana's from its
# index, so the closed sets are read back out of those functions rather than
# re-listed here, where they could drift.
TITHI_NAMES_FULL: tuple[str, ...] = tuple(
    dict.fromkeys(_tithi_name(index)[0] for index in range(1, 31))
)
KARANA_NAMES_FULL: tuple[str, ...] = tuple(
    dict.fromkeys(_karana_name(index) for index in range(1, 61))
)
YOGA_NAMES_FULL: tuple[str, ...] = tuple(YOGA_NAMES)

#: The risk flags the engine emits, as codes. It writes them as inline
#: strings rather than from a table, so `test_every_engine_risk_flag_has_a_code`
#: reads `kundli.py` itself to catch a flag the engine gains.
RISK_CODES: tuple[str, ...] = (
    "CHANDRASHTAMA",
    "NAIDHANA_TARA",
    "VIPAT_TARA",
    "COMBUSTION",
)

_COMBUST_SUFFIX = " within solar orb"


def parse_risk_flag(text: str) -> dict[str, Any]:
    """A risk flag as a code and the planets it names.

    `"COMBUSTION (Mercury, Venus within solar orb)"` carries the planets the
    app's sentence needs, so they travel as a field rather than being lost to
    a bare code. Every other flag's parenthesis is a gloss, and is dropped.
    """
    code, _, detail = text.partition(" (")
    planets: list[str] = []
    if code == "COMBUSTION":
        inner = detail.rstrip(")")
        if inner.endswith(_COMBUST_SUFFIX):
            inner = inner[: -len(_COMBUST_SUFFIX)]
        planets = [name for name in (part.strip() for part in inner.split(",")) if name]
    return {"code": code, "planets": planets}


#: Where a coded value sits in a response. ``"*"`` stands for every key of a
#: dict or every item of a list, so a path survives a field changing from one
#: to the other, and a trailing ``"*"`` rewrites a list's items in place. A
#: path a given response does not have is skipped.
CODED_PATHS: tuple[tuple[tuple[str, ...], Mapping[str, str]], ...] = (
    (("daily_lunar_trigger", "tara_bala"), TARA_CODES),
    (("timeline", "*", "tara_bala"), TARA_CODES),
    (("daily_panchanga", "solar_day", "day_lord"), DAY_LORD_CODES),
    (("ashtakavarga", "sav_potency", "*"), POTENCY_CODES),
    (("sav_potency", "*"), POTENCY_CODES),
    (("ashtakavarga", "transit_filter_status", "*", "transit_potency"), POTENCY_CODES),
    (("transit_filter_status", "*", "transit_potency"), POTENCY_CODES),
    (("saturn_cycles", "sade_sati", "current_phase"), SADE_SATI_PHASE_CODES),
    (("saturn_cycles", "sade_sati", "cycle_history", "*", "phase"), SADE_SATI_PHASE_CODES),
    (("sade_sati", "current_phase"), SADE_SATI_PHASE_CODES),
    (("sade_sati", "cycle_history", "*", "phase"), SADE_SATI_PHASE_CODES),
)

_IN = "_in_"


def transit_rows(status: Any) -> Any:
    """`{"Jupiter_in_Pisces": {...}}` as a list with the planet named.

    The engine keys this by a composite string, which generates awkwardly and
    leaves the app parsing a key to learn whose row it is reading. The sign is
    already inside the entry; only the planet has to be recovered.
    """
    if not isinstance(status, dict):
        return status
    rows: list[dict[str, Any]] = []
    for key, entry in status.items():
        if not isinstance(entry, dict):
            return status
        planet, separator, _sign = key.partition(_IN)
        if not separator:
            return status
        rows.append({"planet": planet, **entry})
    return rows


def _risk_flag(value: Any) -> Any:
    return parse_risk_flag(value) if isinstance(value, str) else value


#: Paths whose value is not a swap for a code but a reshape: a string becomes a
#: structure, a dict keyed by a composite string becomes a list. Each runs
#: after `CODED_PATHS`, on values that are already coded.
TRANSFORMED_PATHS: tuple[tuple[tuple[str, ...], Callable[[Any], Any]], ...] = (
    (("timeline", "*", "risk_flags", "*"), _risk_flag),
    (("ashtakavarga", "transit_filter_status"), transit_rows),
    (("transit_filter_status",), transit_rows),
)


def _walk(node: Any, path: tuple[str, ...], convert: Callable[[Any], Any]) -> None:
    """Apply `convert` to every leaf `path` reaches inside `node`."""
    head, rest = path[0], path[1:]
    if head == "*":
        if isinstance(node, dict):
            keys: list[Any] = list(node)
        elif isinstance(node, list):
            keys = list(range(len(node)))
        else:
            return
    elif isinstance(node, dict) and head in node:
        keys = [head]
    else:
        return
    for key in keys:
        if rest:
            _walk(node[key], rest, convert)
        else:
            node[key] = convert(node[key])


def _swap(codes: Mapping[str, str]) -> Callable[[Any], Any]:
    # An unmapped value passes through, and the response model then rejects it:
    # a loud failure naming the field beats a silent code the app cannot read.
    def convert(value: Any) -> Any:
        if isinstance(value, str) and value in codes:
            return codes[value]
        return value

    return convert


def to_codes(payload: dict[str, Any]) -> dict[str, Any]:
    """A copy of `payload` with every interpreted field replaced by its code.

    Paths are explicit because field names are not unique: a place's `name`
    is text a person typed and must survive untouched.
    """
    coded = copy.deepcopy(payload)
    for path, codes in CODED_PATHS:
        _walk(coded, path, _swap(codes))
    for path, transform in TRANSFORMED_PATHS:
        _walk(coded, path, transform)
    return coded
