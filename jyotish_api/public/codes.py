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
from collections.abc import Mapping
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

#: Where a coded value sits in a response. ``"*"`` stands for every value of a
#: dict or every item of a list, so a path survives a field changing from one
#: to the other. A path a given response does not have is skipped.
CODED_PATHS: tuple[tuple[tuple[str, ...], Mapping[str, str]], ...] = (
    (("daily_lunar_trigger", "tara_bala"), TARA_CODES),
    (("timeline", "*", "tara_bala"), TARA_CODES),
    (("daily_panchanga", "solar_day", "day_lord"), DAY_LORD_CODES),
    (("ashtakavarga", "transit_filter_status", "*", "transit_potency"), POTENCY_CODES),
    (("transit_filter_status", "*", "transit_potency"), POTENCY_CODES),
    (("saturn_cycles", "sade_sati", "current_phase"), SADE_SATI_PHASE_CODES),
    (("saturn_cycles", "sade_sati", "cycle_history", "*", "phase"), SADE_SATI_PHASE_CODES),
    (("sade_sati", "current_phase"), SADE_SATI_PHASE_CODES),
    (("sade_sati", "cycle_history", "*", "phase"), SADE_SATI_PHASE_CODES),
)


def _rewrite(node: Any, path: tuple[str, ...], codes: Mapping[str, str]) -> None:
    head, rest = path[0], path[1:]
    if head == "*":
        if isinstance(node, dict):
            children: Any = node.values()
        elif isinstance(node, list):
            children = node
        else:
            return
        for child in children:
            _rewrite(child, rest, codes)
        return
    if not isinstance(node, dict) or head not in node:
        return
    if rest:
        _rewrite(node[head], rest, codes)
        return
    value = node[head]
    # An unmapped value passes through, and the response model then rejects it:
    # a loud failure naming the field beats a silent code the app cannot read.
    if isinstance(value, str) and value in codes:
        node[head] = codes[value]


def to_codes(payload: dict[str, Any]) -> dict[str, Any]:
    """A copy of ``payload`` with every interpreted field replaced by its code.

    Paths are explicit because field names are not unique: a place's ``name``
    is text a person typed and must survive untouched.
    """
    coded = copy.deepcopy(payload)
    for path, codes in CODED_PATHS:
        _rewrite(coded, path, codes)
    return coded
