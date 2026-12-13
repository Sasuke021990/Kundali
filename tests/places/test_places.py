"""Our own place database: found by any name, told apart, no lookups outside."""

from __future__ import annotations

import io
import sys
import zipfile
from pathlib import Path

import pytest

from jyotish_api.public.places import PlaceStore, normalise

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures"
sys.path.insert(0, str(ROOT / "scripts"))

import build_places  # noqa: E402
import fetch_geonames  # noqa: E402


@pytest.fixture(scope="module")
def store(tmp_path_factory):
    out = tmp_path_factory.mktemp("places") / "places.sqlite"
    build_places.build(FIXTURES, out)
    return PlaceStore(out)


@pytest.mark.parametrize("query", ["hubli", "HUBBALL", "ಹುಬ್ಬಳ್ಳಿ", "हुबली", "  Hubli  ", "ಹುಬ್ಬ‌ಳ್ಳಿ"])
def test_finds_a_town_by_any_name(store, query):
    found, total = store.search("IN", "19", query)
    assert [c.name for c in found] == ["Hubli"] and total == 1


def test_indian_vowel_signs_survive_normalising():
    assert normalise("हुबली") == "हुबली"
    assert normalise("ಹುಬ್ಬಳ್ಳಿ") == "ಹುಬ್ಬಳ್ಳಿ"
    assert normalise("  Māyā   Nagar ") == "maya nagar"


def test_a_candidate_carries_what_the_chart_needs(store):
    (hubli,), _total = store.search("IN", "19", "hubli")
    assert (hubli.state, hubli.district, hubli.country) == ("Karnataka", "Dharwad", "IN")
    assert (hubli.latitude, hubli.longitude) == (15.3647, 75.124)
    assert (hubli.elevation_m, hubli.elevation_assumed) == (640.0, False)
    assert hubli.timezone == "Asia/Kolkata"
    assert hubli.near.name == "Dharwad" and 15 < hubli.near.distance_km < 18


def test_same_named_villages_are_told_apart(store):
    found, total = store.search("IN", "19", "hosur")
    assert total == 2 and {c.district for c in found} == {"Dharwad", "Belagavi"}
    assert all(c.near.name == "Dharwad" for c in found)
    assert [c.elevation_assumed for c in sorted(found, key=lambda c: c.id)] == [False, True]


def test_district_filter(store):
    found, total = store.search("IN", "19", "hosur", district="Belagavi")
    assert total == 1 and found[0].district == "Belagavi"


def test_paging_reaches_every_match(store):
    first, total = store.search("IN", "19", "hosur", offset=0, limit=1)
    second, _ = store.search("IN", "19", "hosur", offset=1, limit=1)
    assert total == 2 and {first[0].id, second[0].id} == {3, 4}


def test_a_large_town_is_not_near_itself(store):
    (dharwad,), _total = store.search("IN", "19", "dharwar")
    assert dharwad.near is None or dharwad.near.name != "Dharwad"


def test_search_without_a_state_and_abroad(store):
    assert store.search("IN", None, "hubli")[1] == 1
    found, total = store.search("GB", None, "londr")
    assert total == 1 and found[0].name == "London" and found[0].state == "England"


def test_abandoned_places_other_features_and_duplicates_are_left_out(store):
    assert store.search("IN", "19", "hosakote")[1] == 0  # PPLQ
    assert store.search("IN", "19", "hubli hills")[1] == 0  # a hill, not a place
    assert store.search("IN", None, "hubli")[1] == 1  # also listed in cities500


@pytest.mark.parametrize("query", ["", "   ", "zzzz", "%", "hu' OR 1=1 --"])
def test_nothing_found_is_an_empty_list(store, query):
    assert store.search("IN", "19", query) == ([], 0)


def test_states(store):
    assert store.states("IN") == [{"code": "19", "name": "Karnataka"}]
    assert store.states("ZZ") == []


def test_point_near_a_place_takes_its_elevation(store):
    spot = store.at(15.37, 75.13)
    assert (spot.elevation_m, spot.elevation_assumed, spot.timezone) == (640.0, False, "Asia/Kolkata")


def test_point_far_from_anywhere_assumes_sea_level(store):
    spot = store.at(0.0, -140.0)
    assert (spot.elevation_m, spot.elevation_assumed) == (0.0, True) and spot.timezone


def test_neighbours_across_the_date_line_count(store):
    spot = store.at(-16.8, -179.99)
    assert (spot.elevation_m, spot.elevation_assumed) == (12.0, False)


def test_fetch_saves_only_the_four_files(tmp_path):
    def fake(url):
        name = url.rsplit("/", 1)[-1]
        if not name.endswith(".zip"):
            return io.BytesIO(name.encode())
        packed = io.BytesIO()
        with zipfile.ZipFile(packed, "w") as archive:
            archive.writestr(name.replace(".zip", ".txt"), "rows")
            archive.writestr("../escape.txt", "no")
            archive.writestr("readme.txt", "no")
        packed.seek(0)
        return packed

    fetch_geonames.fetch(tmp_path / "geonames", open_url=fake)
    names = sorted(p.name for p in (tmp_path / "geonames").iterdir())
    assert names == ["IN.txt", "admin1CodesASCII.txt", "admin2Codes.txt", "cities500.txt"]
    assert not (tmp_path / "escape.txt").exists()


def test_districts_of_a_state_are_named_once_and_sorted(store):
    found = store.districts("IN", "19")
    assert found == sorted(set(found))
    assert "" not in found
    assert found == ["Belagavi", "Dharwad"]


def test_a_state_whose_places_carry_no_district_lists_none(store):
    # Review Focus 2. Taveuni Village has '' for its district, as 36,842 rows
    # of the full build do, so the step has nothing to offer and must say so
    # rather than offer an empty name.
    assert store.districts("FJ", "03") == []


def test_towns_of_a_district_are_listed_without_a_search_term(store):
    towns, total = store.towns("IN", "19", "Dharwad", offset=0, limit=20)
    assert total == 3
    assert [t.name for t in towns] == sorted(t.name for t in towns)


def test_towns_of_a_district_carry_what_the_chart_needs(store):
    towns, _ = store.towns("IN", "19", "Belagavi", offset=0, limit=20)
    assert len(towns) == 1
    only = towns[0]
    assert (only.name, only.district, only.state) == ("Hosur", "Belagavi", "Karnataka")
    assert only.timezone == "Asia/Kolkata"


def test_towns_page_past_the_first_entry(store):
    first, total = store.towns("IN", "19", "Dharwad", offset=0, limit=2)
    second, _ = store.towns("IN", "19", "Dharwad", offset=2, limit=2)
    assert total == 3
    assert len(first) == 2 and len(second) == 1
    assert {t.id for t in first}.isdisjoint({t.id for t in second})

