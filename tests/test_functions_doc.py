"""FUNCTIONS.md names every public name the astronomy module offers."""

from __future__ import annotations

import inspect
from pathlib import Path

import ephemeris
import panchanga

FUNCTIONS = (Path(__file__).resolve().parents[1] / "FUNCTIONS.md").read_text(encoding="utf-8")


def public_names(module) -> list[str]:
    names = []
    for name, value in vars(module).items():
        if name.startswith("_") or inspect.ismodule(value):
            continue
        if getattr(value, "__module__", module.__name__) != module.__name__:
            continue  # imported from elsewhere
        if inspect.isfunction(value) or inspect.isclass(value) or name.isupper():
            names.append(name)
    return names


def test_every_public_ephemeris_name_is_documented():
    assert [name for name in public_names(ephemeris) if f"`{name}`" not in FUNCTIONS] == []


def test_the_polar_limbs_helper_is_documented():
    assert "`limbs_without_sunrise`" in FUNCTIONS


def test_no_removed_function_is_still_listed():
    assert "_walk_dasha_cycle" not in FUNCTIONS
