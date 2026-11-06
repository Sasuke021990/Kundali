"""Unit tests for the per-section prompt builders (no model, no network)."""

from __future__ import annotations

import json

import pytest

from ai_sidecar.prompts import SECTIONS, build_prompt

# Minimal-but-representative payloads. The builders must tolerate missing
# fields because the browser sends whatever the API returned.
SAMPLES: dict[str, dict] = {
    "kundli": {
        "lagna": {"sign": "Virgo", "degree_in_sign": 12.5},
        "houses": {"1": {"sign": "Virgo", "planets": ["Moon"]}},
        "planets": {
            "Sun": {
                "sign": "Pisces",
                "house": 7,
                "degree_in_sign": 25.1,
                "dignity": "neutral",
                "nakshatra": "Revati",
                "pada": 2,
                "is_retrograde": False,
                "is_combust": False,
            }
        },
    },
    "timing": {
        "target_timestamp": "2026-10-15T09:00:00+05:30",
        "active_dasha": {"maha": "Venus", "antar": "Sun"},
        "daily_lunar_trigger": {"tithi": "Shukla Panchami"},
        "saturn_cycles": {"sade_sati": False},
        "transits": {
            "Saturn": {
                "sign": "Pisces",
                "house_from_lagna": 7,
                "house_from_moon": 7,
                "is_retrograde": True,
            }
        },
    },
    "forecast": {
        "metadata": {"days": 2},
        "critical_windows": [{"start": "2026-10-02", "label": "test"}],
        "major_transits": [{"planet": "Jupiter"}],
        "timeline": [{"date": f"2026-10-0{i}"} for i in range(1, 8)],
    },
    "compatibility": {
        "meta": {"male": "A", "female": "B"},
        "gun_milan_summary": {"score": 24, "max": 36},
        "ashtakoota_breakdown": {"varna": 1},
        "manglik_analysis": {"male": False, "female": True},
        "synastry_flags": ["mars_dosha"],
        "seventh_house_synastry": {"male": {"sign": "Pisces"}, "female": {"sign": "Leo"}},
    },
    "ashtakavarga": {
        "sarvashtakavarga": {"Aries": 30},
        "bhinnashtakavarga": {"Sun": {"Aries": 4}},
        "total_bindus": 337,
        "benchmark": {"average": 28},
    },
    "saturn-cycles": {
        "as_of": "2026-10-07",
        "saturn": {"sign": "Pisces"},
        "sade_sati": {"active": True},
        "ashtama_shani": {"active": False},
        "kantaka_shani": {"active": False},
    },
    "panchanga": {
        "place": {"name": "Hubli"},
        "daily_panchanga": {
            "solar_day": {"sunrise": "06:12"},
            "attributes": {"tithi": "Shukla Panchami"},
            "inauspicious_windows": {"rahu_kaalam": "07:30-09:00"},
            "instant": {"tithi": "Shukla Panchami"},
        },
    },
    "navamsha": {
        "lagna": {"d1_sign": "Virgo", "d9_sign": "Taurus"},
        "planets": {
            "Sun": {
                "d1_sign": "Pisces",
                "d9_sign": "Capricorn",
                "d9_dignity": "neutral",
                "is_vargottama": False,
                "is_pushkara_navamsha": False,
            }
        },
    },
}


def test_all_sections_have_a_sample() -> None:
    assert set(SAMPLES) == set(SECTIONS)


@pytest.mark.parametrize("section", SECTIONS)
def test_prompt_has_preamble_and_section(section: str) -> None:
    prompt = build_prompt(section, SAMPLES[section])
    assert "Jyotish (Vedic astrology) explainer" in prompt
    assert f"Section: {section}" in prompt
    assert prompt.rstrip().endswith("Explanation:")
    assert "User question:" not in prompt


@pytest.mark.parametrize("section", SECTIONS)
def test_prompt_is_bounded(section: str) -> None:
    # _trim caps the JSON at 2400 chars (+ the ellipsis), the wrapper is short.
    prompt = build_prompt(section, SAMPLES[section])
    assert len(prompt) < 3000


@pytest.mark.parametrize("section", SECTIONS)
def test_builders_keep_section_fields(section: str) -> None:
    prompt = build_prompt(section, SAMPLES[section])
    data = json.loads(prompt.split("Data (JSON): ", 1)[1].rsplit("\nExplanation:", 1)[0])
    assert isinstance(data, dict)
    assert data, f"{section} builder dropped every field"


def test_unknown_section_falls_back_to_raw_trim() -> None:
    prompt = build_prompt("not-a-section", {"hello": "world"})
    assert 'Section: not-a-section' in prompt
    assert '{"hello": "world"}' in prompt


def test_question_is_appended_when_present() -> None:
    prompt = build_prompt("kundli", SAMPLES["kundli"], "  Why is the Moon here?  ")
    assert "User question: Why is the Moon here?" in prompt
    assert prompt.count("User question:") == 1


def test_blank_question_is_ignored() -> None:
    prompt = build_prompt("kundli", SAMPLES["kundli"], "   ")
    assert "User question:" not in prompt


def test_large_payload_is_trimmed() -> None:
    # Unknown sections fall back to raw JSON, which is where trimming applies.
    huge = {"blob": "x" * 20_000}
    prompt = build_prompt("custom", huge)
    data = prompt.split("Data (JSON): ", 1)[1].rsplit("\nExplanation:", 1)[0]
    assert len(data) <= 2401
    assert data.endswith("…")


def test_compact_timing_transits_only_keep_useful_fields() -> None:
    prompt = build_prompt("timing", SAMPLES["timing"])
    data = json.loads(prompt.split("Data (JSON): ", 1)[1].rsplit("\nExplanation:", 1)[0])
    saturn = data["transits"]["Saturn"]
    assert saturn == {
        "sign": "Pisces",
        "house_lagna": 7,
        "house_moon": 7,
        "retrograde": True,
    }
