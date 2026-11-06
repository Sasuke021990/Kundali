"""Per-section prompt templates.

Pure functions: (section_name, section_data, question) -> str.
Each builder selects only the JSON fields that section needs and trims to a
token budget, so the response fits the small context window.
"""

from __future__ import annotations

import json

SECTIONS = (
    "kundli",
    "timing",
    "forecast",
    "compatibility",
    "ashtakavarga",
    "saturn-cycles",
    "panchanga",
    "navamsha",
)


def _trim(obj, max_chars: int = 2400) -> str:
    s = json.dumps(obj, ensure_ascii=False, default=str)
    if len(s) <= max_chars:
        return s
    return s[:max_chars] + "…"


def _kundli(data: dict) -> str:
    planets = data.get("planets", {}) or {}
    houses = data.get("houses", {}) or {}
    lagna = data.get("lagna", {}) or {}
    compact = {
        "lagna": lagna,
        "houses": {k: {"sign": v.get("sign"), "planets": v.get("planets")} for k, v in houses.items()},
        "planets": {
            name: {
                "sign": p.get("sign"),
                "house": p.get("house"),
                "degree": p.get("degree_in_sign"),
                "dignity": p.get("dignity"),
                "nakshatra": p.get("nakshatra"),
                "pada": p.get("pada"),
                "retrograde": p.get("is_retrograde"),
                "combust": p.get("is_combust"),
            }
            for name, p in planets.items()
        },
    }
    return _trim(compact)


def _timing(data: dict) -> str:
    compact = {
        "target": data.get("target_timestamp"),
        "dasha": data.get("active_dasha"),
        "lunar": data.get("daily_lunar_trigger"),
        "saturn": data.get("saturn_cycles"),
        "transits": {
            name: {
                "sign": t.get("sign"),
                "house_lagna": t.get("house_from_lagna"),
                "house_moon": t.get("house_from_moon"),
                "retrograde": t.get("is_retrograde"),
            }
            for name, t in (data.get("transits") or {}).items()
        },
    }
    return _trim(compact)


def _forecast(data: dict) -> str:
    compact = {
        "metadata": data.get("metadata"),
        "critical_windows": data.get("critical_windows"),
        "major_transits": data.get("major_transits"),
        "timeline_count": len(data.get("timeline") or []),
        "timeline_sample": (data.get("timeline") or [])[:5],
    }
    return _trim(compact)


def _compatibility(data: dict) -> str:
    compact = {
        "meta": data.get("meta"),
        "gun_milan": data.get("gun_milan_summary"),
        "ashtakoota": data.get("ashtakoota_breakdown"),
        "manglik": data.get("manglik_analysis"),
        "synastry_flags": data.get("synastry_flags"),
        "seventh_house": data.get("seventh_house_synastry"),
    }
    return _trim(compact)


def _ashtakavarga(data: dict) -> str:
    compact = {
        "sav": data.get("sarvashtakavarga"),
        "bav": data.get("bhinnashtakavarga"),
        "total_bindus": data.get("total_bindus"),
        "benchmark": data.get("benchmark"),
    }
    return _trim(compact)


def _saturn(data: dict) -> str:
    compact = {
        "as_of": data.get("as_of"),
        "saturn": data.get("saturn"),
        "sade_sati": data.get("sade_sati"),
        "ashtama_shani": data.get("ashtama_shani"),
        "kantaka_shani": data.get("kantaka_shani"),
    }
    return _trim(compact)


def _panchanga(data: dict) -> str:
    dp = data.get("daily_panchanga", {}) or {}
    compact = {
        "place": data.get("place"),
        "solar_day": dp.get("solar_day"),
        "attributes": dp.get("attributes"),
        "inauspicious_windows": dp.get("inauspicious_windows"),
        "instant": dp.get("instant"),
    }
    return _trim(compact)


def _navamsha(data: dict) -> str:
    compact = {
        "lagna": data.get("lagna"),
        "planets": {
            name: {
                "d1": p.get("d1_sign"),
                "d9": p.get("d9_sign"),
                "dignity": p.get("d9_dignity"),
                "vargottama": p.get("is_vargottama"),
                "pushkara": p.get("is_pushkara_navamsha"),
            }
            for name, p in (data.get("planets") or {}).items()
        },
    }
    return _trim(compact)


_BUILDERS = {
    "kundli": _kundli,
    "timing": _timing,
    "forecast": _forecast,
    "compatibility": _compatibility,
    "ashtakavarga": _ashtakavarga,
    "saturn-cycles": _saturn,
    "panchanga": _panchanga,
    "navamsha": _navamsha,
}


def build_prompt(section: str, data: dict, question: str | None = None) -> str:
    builder = _BUILDERS.get(section)
    body = builder(data) if builder else _trim(data or {})
    q = (question or "").strip()
    question_line = f"\nUser question: {q}" if q else ""
    return (
        "You are a Jyotish (Vedic astrology) explainer. Explain the given section "
        "in plain English for a layperson. Be concise (3-6 sentences). Do not invent "
        "facts not present in the data. Avoid definitive predictions about life events.\n"
        f"Section: {section}\n"
        f"Data (JSON): {body}{question_line}\n"
        "Explanation:"
    )
