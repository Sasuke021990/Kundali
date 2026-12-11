# Long-Range Transit Scan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Answer *when does Jupiter, Saturn, Rahu, Ketu or Mars next enter a sign or a house of mine*, for up to twelve stays per planet and up to thirty years ahead, over the API and over MCP, with nothing precomputed.

**Architecture:** One new module, `transits.py`, owns the only ingress search in the
project: a batched five-day walk over one body, a batched bisection of every
bracket that walk found, and a merge that folds a retrograde re-crossing back into
the stay it interrupted. `kundli.get_transit_scan` wraps the search with the chart
(sign names, houses from the lagna and the natal Moon, local timestamps), the way
`get_dasha_table` wraps the dasha walk. `saturn_cycles.write_passage_table` and the
forecast's `sign_changes` are rewritten onto the same search, so no second ingress
finder survives.

**Tech Stack:** Python 3.12, Skyfield 1.55 + JPL de440s, FastAPI, Pydantic v2, MCP 2.3.0 streamable HTTP.

**Spec:** `docs/transit-scan-spec.md`

## Global Constraints

- Dates from 1850-01-01 to 2149-12-31, the `de440s` range (`ephemeris.FIRST_DATE`, `ephemeris.LAST_DATE`).
- Planets scanned: `("Jupiter", "Saturn", "Rahu", "Ketu", "Mars")`, in that order. No others.
- Up to **12** stays per planet per request. Up to **30** years from the as-of date.
- Lahiri sidereal. Not the KP zodiac.
- Five-day steps; 20 halvings per bracket (0.41 s precision).
- Retrograde merge gap: **400 days**, the rule `saturn_cycles._merged_passages` already uses.
- Response models subclass `Strict` (`extra="forbid"`, `allow_inf_nan=False`).
- Both generated artefacts are regenerated and committed: `jyotish_api/public/openapi.v1.json` (`python scripts/export_openapi.py`) and `mobile/src/api/generated/` (`npm run generate` in `mobile/`).
- The public API's latency budget is 3000 ms (`tests/test_load_test.py`).
- **Import direction.** `transits.py` imports `kundli` (for `longitude_to_rashi`) at module level. `kundli` and `saturn_cycles` import `transits` **inside** the functions that use it, the way `kundli` already imports `panchanga`. `kundli` imports `saturn_cycles` at module level, so a module-level `import transits` in either file is a circular import.
- Do not edit `tests/reference/jhora.json`, `tests/baseline/engine_baseline.json` or `tests/baseline/saturn_swiss.json`. Do not widen a test tolerance.
- Do not regenerate `data/saturn_sign_passages.json`. It stays as committed.
- `README.md`, `FUNCTIONS.md`, `docker-compose.yml`, `Dockerfile`, `jyotish_api/main.py`, `jyotish_api/service.py` and `tests/test_mcp.py` are CRLF. Edit them with Read plus Edit, never `sed` or `perl -0pi`: on CRLF a substitution matches nothing and still reports success.
- Tests run only in Docker, from the worktree root, in bash. `DOCKER_PYTEST` below means:

```bash
MSYS_NO_PATHCONV=1 docker run --rm --network none -v "$(pwd -W):/app" -w /app jyotish-dev python -m pytest -q -p no:cacheprovider
```

- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Decisions revised from the spec

Two of the spec's own calls are replaced. Both make a request cheaper, and neither
changes an answer.

1. The spec sends the stepping instants through `ephemeris.positions_prepared`.
   That helper computes **all nine bodies** at every instant, and the walk needs
   one. Task 1 adds `ephemeris.sidereal_longitudes(jd_uts, body)`: one body, one
   array call, no speeds.
2. The spec bisects each crossing as the walk finds it. Task 1 finds every bracket
   first, then refines them all together: 20 array calls per planet instead of 20
   serial calls per crossing. A 12-stay Saturn request drops from about 300
   single-instant ephemeris calls to 20 batched ones.

The in-process cache the spec permits is **not** built. Nothing measures slow yet,
and a cache keyed on floats is a correctness risk for no proven gain.

## Review Focus

- An as-of date late enough that the 30-year horizon runs past 2149-12-31: the wall reported is `EPHEMERIS_END`, not `YEAR_LIMIT`. (Task 2)
- An as-of instant exactly on an ingress: the half-open rule puts the planet in the **new** sign, like the dasha table's period boundaries. (Task 2)
- A backward-walk budget too small for a planet's longest stay raises; it never reports a later start as the stay's beginning. (Task 2)
- A chart whose `metadata.timezone` is not a usable IANA name answers the guarded `ValueError` that `get_dasha_table` gives, not a traceback. (Task 3)
- The same planet named twice in one request: one row per planet, in the order first asked. (Task 3)

---

### Task 1: The batched sign-crossing search

**Files:**
- Create: `transits.py`
- Modify: `ephemeris.py` (add `sidereal_longitudes` beside `sidereal_position`)
- Modify: `saturn_cycles.py` (delete `_sign_index`, `_saturn_sign`, `_bisect_ingress`, `_ingresses`; `write_passage_table` calls the new search)
- Test: `tests/test_transits.py`

**Interfaces:**
- Consumes: `ephemeris.julian_day`, `ephemeris.datetime_from_julian_day`, `ephemeris.sidereal_position`, `kundli.longitude_to_rashi`.
- Produces:
  - `ephemeris.sidereal_longitudes(jd_uts: Sequence[float], body: str) -> list[float]`
  - `transits.SCAN_PLANETS: tuple[str, ...] = ("Jupiter", "Saturn", "Rahu", "Ketu", "Mars")`
  - `transits.STEP_DAYS = 5.0`, `transits.HALVINGS = 20`, `transits.MERGE_GAP_DAYS = 400.0`
  - `transits.sign_at(jd_ut: float, planet: str) -> int`: rashi 1..12, Ketu being Rahu plus 180°
  - `transits.sign_crossings(planet: str, start_jd: float, end_jd: float) -> list[tuple[float, int]]`: element 0 is `(start_jd, sign at start_jd)`; each later element is `(first instant in the new sign, new sign)`

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_transits.py
import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import pytest

import ephemeris
import kundli
import transits

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / "data" / "saturn_sign_passages.json"
SWISS = Path(__file__).parent / "baseline" / "saturn_swiss.json"


def _jd(text: str) -> float:
    return ephemeris.julian_day(datetime.fromisoformat(text))


def _passages(path: Path) -> list[dict]:
    rows = json.loads(path.read_text(encoding="utf-8"))["passages"]
    return [row for row in rows if "1990" <= row["start_utc"] < "2030"]


@pytest.mark.parametrize("first", ["kundli", "saturn_cycles", "transits"])
def test_every_module_imports_first_in_a_fresh_interpreter(first):
    code = f"import {first}; import kundli, saturn_cycles, transits"
    subprocess.run([sys.executable, "-c", code], cwd=ROOT, check=True)


def test_sign_at_puts_ketu_opposite_rahu():
    jd = _jd("2026-12-09T00:00:00+00:00")
    assert transits.sign_at(jd, "Ketu") == ((transits.sign_at(jd, "Rahu") + 5) % 12) + 1


def test_saturn_crossings_match_the_committed_de440s_table():
    passages = _passages(TABLE)
    found = transits.sign_crossings("Saturn", _jd("1990-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00"))
    assert [sign for _jd_, sign in found[1:]] == [row["sign_number"] for row in passages]
    for (jd, _sign), row in zip(found[1:], passages):
        delta = ephemeris.datetime_from_julian_day(jd) - datetime.fromisoformat(row["start_utc"])
        assert abs(delta.total_seconds()) <= 60.0, row["start_utc"]


def test_saturn_crossings_match_the_independent_moshier_baseline():
    passages = _passages(SWISS)
    found = transits.sign_crossings("Saturn", _jd("1990-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00"))
    assert [sign for _jd_, sign in found[1:]] == [row["sign_number"] for row in passages]
    for (jd, _sign), row in zip(found[1:], passages):
        delta = ephemeris.datetime_from_julian_day(jd) - datetime.fromisoformat(row["start_utc"])
        assert abs(delta.total_seconds()) <= 86400.0, row["start_utc"]


def test_a_crossing_is_the_first_instant_in_the_new_sign():
    found = transits.sign_crossings("Mars", _jd("2027-01-01T00:00:00+00:00"), _jd("2027-07-01T00:00:00+00:00"))
    jd, sign = found[1]
    assert transits.sign_at(jd, "Mars") == sign
    assert transits.sign_at(jd - 1.0 / 86400.0, "Mars") != sign


MARS_LOOP = ("2033-01-01T00:00:00+00:00", "2034-06-01T00:00:00+00:00")


def test_a_mars_retrograde_loop_shows_as_repeated_raw_crossings():
    found = transits.sign_crossings("Mars", _jd(MARS_LOOP[0]), _jd(MARS_LOOP[1]))
    signs = [sign for _jd_, sign in found[1:]]
    assert len(signs) > len(set(signs))


def test_sidereal_longitudes_matches_the_single_instant_call():
    instants = [_jd("2026-12-09T00:00:00+00:00"), _jd("2027-12-09T00:00:00+00:00")]
    for jd, longitude in zip(instants, ephemeris.sidereal_longitudes(instants, "Jupiter")):
        assert abs(longitude - ephemeris.sidereal_position(jd, "Jupiter")[0]) < 1e-9


def test_an_unknown_body_is_refused():
    with pytest.raises(ephemeris.EphemerisError):
        ephemeris.sidereal_longitudes([_jd("2026-12-09T00:00:00+00:00")], "Chiron")
```

`MARS_LOOP` is a guess. Set it to a window the search shows holding a Mars
retrograde loop across a sign boundary, and name the signs in a comment. If the
Saturn crossing counts differ from either table, that is a dip one walk sees and
the other does not: report both lists, do not loosen the assertion.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'transits'`

- [ ] **Step 3: Implement `sidereal_longitudes` in `ephemeris.py`**

Beside `sidereal_position`, with its validation: `body not in BODIES` raises
`EphemerisError`, `_check_range` on every instant. One `_sidereal(jd_uts, (body,))`
call, longitudes only, as plain floats.

- [ ] **Step 4: Implement the search in `transits.py`**

The module docstring says this is the only ingress search in the project; five-day
steps and 20 halvings; a dip into the next sign that begins and ends inside one
five-day step is not detected, which needs a station within about 0.05° of the
boundary, and neither reference table the project holds could detect one either.

- `sign_at`: `ephemeris.sidereal_position`, plus 180° for Ketu, through `kundli.longitude_to_rashi`.
- `sign_crossings`: the five-day grid from `start_jd`, with `end_jd` appended as its last instant; one `sidereal_longitudes` call for the whole grid (`"Rahu"` for Ketu, plus 180°); signs through `longitude_to_rashi`; each adjacent pair whose signs differ is a bracket. Then `HALVINGS` rounds, each one `sidereal_longitudes` call over every bracket's midpoint: a midpoint in the new sign becomes `hi`, any other becomes `lo`. Return `[(start_jd, signs[0])] + [(hi, new_sign) for each bracket]`.

- [ ] **Step 5: Rewrite `saturn_cycles.write_passage_table` onto the search**

Delete `_sign_index`, `_saturn_sign`, `_bisect_ingress` and `_ingresses`. Inside
`write_passage_table`, `import transits` and take `changes` from
`transits.sign_crossings("Saturn", …)`. `_house_from` and `SIGN_NAMES` stay. Do
not run it: the committed table is not rebuilt.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: PASS

- [ ] **Step 7: Run the whole suite**

Run: `DOCKER_PYTEST`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add transits.py ephemeris.py saturn_cycles.py tests/test_transits.py
git commit -m "feat: one batched sign-ingress search for every planet"
```

---

### Task 2: Stays, the merge, and the two walls

**Files:**
- Modify: `transits.py`
- Test: `tests/test_transits.py`

**Interfaces:**
- Consumes: Task 1's `sign_crossings`, `SCAN_PLANETS`, `MERGE_GAP_DAYS`.
- Produces:
  - `transits.MAX_STAYS = 12`, `transits.MAX_YEARS = 30`, `transits.YEAR_DAYS = 365.2425`
  - `transits.LONGEST_STAY_DAYS: dict[str, float] = {"Saturn": 1400.0, "Jupiter": 500.0, "Rahu": 600.0, "Ketu": 600.0, "Mars": 300.0}`
  - `transits.merge_stays(crossings: list[tuple[float, int]]) -> list[dict[str, object]]`: rows `{"sign": int, "start_jd": float, "end_jd": float | None}`; the last row's `end_jd` is always `None`
  - `transits.horizon(as_of_jd: float, years: int) -> tuple[float, str]`: where the scan stops, and `"YEAR_LIMIT"` or `"EPHEMERIS_END"` for whichever wall that is
  - `transits.planet_stays(planet: str, as_of_jd: float, horizon_jd: float, count: int) -> tuple[list[dict[str, object]], bool]`: rows `{"sign": int, "start_jd": float | None, "end_jd": float | None, "is_current": bool}`, and whether the horizon cut the answer short

- [ ] **Step 1: Write the failing tests**

```python
def test_a_retrograde_dip_is_one_stay_whose_start_is_the_first_crossing():
    crossings = transits.sign_crossings("Mars", _jd(MARS_LOOP[0]), _jd(MARS_LOOP[1]))
    stays = transits.merge_stays(crossings)
    signs = [row["sign"] for row in stays]
    assert len(signs) == len(set(signs))
    raw = [sign for _jd_, sign in crossings[1:]]
    repeated = next(sign for sign in raw if raw.count(sign) > 1)
    first_entry = next(jd for jd, sign in crossings[1:] if sign == repeated)
    assert next(row for row in stays if row["sign"] == repeated)["start_jd"] == first_entry


def test_saturn_stays_match_the_merged_committed_table():
    import saturn_cycles

    merged = [row for row in saturn_cycles._merged_passages() if "1990" <= row["start"].isoformat() < "2030"]
    stays = transits.merge_stays(
        transits.sign_crossings("Saturn", _jd("1985-01-01T00:00:00+00:00"), _jd("2030-01-01T00:00:00+00:00"))
    )
    for passage in merged:
        starts = [ephemeris.datetime_from_julian_day(row["start_jd"]) for row in stays if row["sign"] == passage["sign"]]
        assert any(abs((moment - passage["start"]).total_seconds()) <= 60.0 for moment in starts), passage["start"]


def test_twelve_saturn_stays_reach_about_thirty_years():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 30)
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert wall == "YEAR_LIMIT"
    assert len(rows) == 12 and not truncated
    assert rows[0]["is_current"] and not any(row["is_current"] for row in rows[1:])
    assert all(row["end_jd"] is not None for row in rows)
    assert 27.0 <= (rows[-1]["end_jd"] - as_of) / transits.YEAR_DAYS <= 30.0


def test_every_planets_current_stay_began_within_its_budget():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 30)
    for planet in transits.SCAN_PLANETS:
        rows, _truncated = transits.planet_stays(planet, as_of, end, 2)
        assert rows[0]["start_jd"] is not None and rows[0]["start_jd"] <= as_of, planet
        assert as_of - rows[0]["start_jd"] <= transits.LONGEST_STAY_DAYS[planet], planet


def test_an_as_of_instant_on_an_ingress_is_already_in_the_new_sign():
    crossing_jd, new_sign = transits.sign_crossings(
        "Jupiter", _jd("2027-01-01T00:00:00+00:00"), _jd("2029-01-01T00:00:00+00:00")
    )[1]
    end, _wall = transits.horizon(crossing_jd, 5)
    rows, _truncated = transits.planet_stays("Jupiter", crossing_jd, end, 1)
    assert rows[0]["sign"] == new_sign and rows[0]["start_jd"] == crossing_jd


def test_the_ephemeris_end_is_the_wall_that_wins_near_2149():
    as_of = _jd("2140-01-01T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 30)
    assert wall == "EPHEMERIS_END"
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert truncated and len(rows) < 12 and rows[-1]["end_jd"] is None


def test_the_year_limit_cuts_a_short_window():
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, wall = transits.horizon(as_of, 1)
    rows, truncated = transits.planet_stays("Saturn", as_of, end, 12)
    assert wall == "YEAR_LIMIT" and truncated and rows[-1]["end_jd"] is None


def test_a_stay_that_began_before_1850_has_no_start():
    as_of = _jd("1850-01-03T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 5)
    rows, _truncated = transits.planet_stays("Saturn", as_of, end, 2)
    assert rows[0]["start_jd"] is None


def test_a_budget_too_small_for_the_stay_raises(monkeypatch):
    monkeypatch.setitem(transits.LONGEST_STAY_DAYS, "Saturn", 3.0)
    as_of = _jd("2026-12-09T00:00:00+00:00")
    end, _wall = transits.horizon(as_of, 5)
    with pytest.raises(ValueError, match="Saturn"):
        transits.planet_stays("Saturn", as_of, end, 2)
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: FAIL with `AttributeError: module 'transits' has no attribute 'merge_stays'`

- [ ] **Step 3: Implement `merge_stays`, `horizon` and `planet_stays` in `transits.py`**

`merge_stays` walks the crossings in order. For a crossing into sign `s` at `t`:
find the latest row of sign `s`; if there is one and `t` minus its `end_jd` is at
most `MERGE_GAP_DAYS`, that stay resumes, so drop every row after it and reopen
its `end_jd`. Otherwise close the open row at `t` and append
`{"sign": s, "start_jd": t, "end_jd": None}`. A dip therefore uses no stay. The
gap rule is safe for all five planets because none returns to a sign it left in
under 400 days except by retrograde: Mars, the fastest, takes 687.

`horizon(as_of_jd, years)` returns the earlier of `as_of_jd + years * YEAR_DAYS`
and the JD of `ephemeris.LAST_DATE` at 00:00 UTC, with the code naming whichever it
took. A tie goes to `EPHEMERIS_END`.

`planet_stays` walks once over `[floor, end]`. `floor` is
`as_of_jd - LONGEST_STAY_DAYS[planet]`, clamped to `ephemeris.FIRST_DATE` at 00:00
UTC. `end` starts at `min(as_of_jd + count * LONGEST_STAY_DAYS[planet], horizon_jd)`
and grows by the same span, re-walking from `floor`, while fewer than `count`
stays from `as_of_jd` onward have an end and `end < horizon_jd`. After merging,
take the row holding `as_of_jd` (half-open: `start_jd <= as_of_jd`, and `end_jd`
is `None` or above `as_of_jd`) and every row after it, and mark the first
`is_current`. Return `(complete[:count], False)` when at least `count` of them
have an end, else `(following[:count], True)`. When the holding row's `start_jd`
equals `floor`, the walk found no start: report `None` if `floor` was clamped to
1850, and otherwise raise `ValueError` naming the planet and the budget in days.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add transits.py tests/test_transits.py
git commit -m "feat: stays in a sign, and the two walls that stop a scan"
```

---

### Task 3: The chart-facing scan

**Files:**
- Modify: `kundli.py` (add `get_transit_scan` after `get_dasha_table`)
- Test: `tests/test_transits.py`

**Interfaces:**
- Consumes: Task 2's `planet_stays`, `horizon`, `SCAN_PLANETS`, `MAX_STAYS`, `MAX_YEARS`; from `kundli`: `_load_natal_chart`, `_chart_text`, `_chart_number`, `_chart_birth_utc`, `_local_stamp`, `_localize_birth`, `whole_sign_house`, `RASHI_NAMES`.
- Produces: `kundli.get_transit_scan(natal_chart: object, as_of_date: str | None = None, as_of_time: str = "12:00", planets: Sequence[str] | None = None, stays: int = 4, years: int = 30) -> dict[str, object]`, shaped:

```python
{"as_of": "<local>", "horizon": "<local>", "stays_requested": 4,
 "planets": [{"planet": "Saturn", "reason_code": None,
              "stays": [{"sign": "Pisces", "sign_number": 12,
                         "house_from_lagna": 3, "house_from_moon": 7,
                         "start": "<local>", "end": "<local>", "is_current": True}]}]}
```

`start` is `None` only for a stay that began before 1850, `end` only for one that
ends past the wall, and `reason_code` is `None`, `"YEAR_LIMIT"` or `"EPHEMERIS_END"`.

- [ ] **Step 1: Write the failing tests**

```python
@pytest.fixture
def gadag(baseline):
    # Chart 0 is the Gadag birth, in Asia/Kolkata.
    return baseline["charts"][0]["chart"]


def test_the_scan_labels_houses_the_way_the_chart_does(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", stays=2)
    lagna = int(gadag["lagna"]["sign_number"])
    moon = int(gadag["planets"]["Moon"]["sign_number"])
    for planet in answer["planets"]:
        for stay in planet["stays"]:
            assert stay["house_from_lagna"] == kundli.whole_sign_house(stay["sign_number"], lagna)
            assert stay["house_from_moon"] == kundli.whole_sign_house(stay["sign_number"], moon)
            assert stay["sign"] == kundli.RASHI_NAMES[stay["sign_number"]]


def test_the_default_is_all_five_planets(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", stays=1)
    assert [row["planet"] for row in answer["planets"]] == list(transits.SCAN_PLANETS)


def test_a_planet_named_twice_answers_once_in_first_asked_order(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Mars", "Saturn", "Mars"], stays=1)
    assert [row["planet"] for row in answer["planets"]] == ["Mars", "Saturn"]


def test_boundaries_are_stamped_in_the_charts_own_zone(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=3)
    stamps = [stay["end"] for stay in answer["planets"][0]["stays"] if stay["end"]]
    assert stamps and all(stamp.endswith("+05:30") for stamp in stamps)
    assert answer["as_of"].startswith("2026-12-09T12:00:00")


def test_the_current_stay_holds_the_as_of_moment(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=2)
    current = answer["planets"][0]["stays"][0]
    assert current["is_current"] and current["start"] < answer["as_of"] < current["end"]


def test_a_cut_short_planet_names_the_wall_it_hit(gadag):
    answer = kundli.get_transit_scan(gadag, "2026-12-09", planets=["Saturn"], stays=12, years=1)
    assert answer["planets"][0]["reason_code"] == "YEAR_LIMIT"
    assert answer["planets"][0]["stays"][-1]["end"] is None


def test_an_as_of_date_before_birth_is_refused(gadag):
    with pytest.raises(ValueError, match="precede"):
        kundli.get_transit_scan(gadag, "1980-01-01")


def test_a_chart_without_a_usable_timezone_is_refused(gadag):
    broken = json.loads(json.dumps(gadag))
    broken["metadata"]["timezone"] = "Mars/Olympus"
    with pytest.raises(ValueError, match="IANA timezone"):
        kundli.get_transit_scan(broken, "2026-12-09")


def test_the_counts_and_the_planets_are_bounded(gadag):
    with pytest.raises(ValueError, match="from 1 to 12"):
        kundli.get_transit_scan(gadag, "2026-12-09", stays=13)
    with pytest.raises(ValueError, match="from 1 to 30"):
        kundli.get_transit_scan(gadag, "2026-12-09", years=31)
    with pytest.raises(ValueError, match="Jupiter, Saturn, Rahu, Ketu and Mars"):
        kundli.get_transit_scan(gadag, "2026-12-09", planets=["Moon"])
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/test_transits.py -v -k "scan or zone or wall or once or bounded or refused or holds or five"`
Expected: FAIL with `AttributeError: module 'kundli' has no attribute 'get_transit_scan'`

- [ ] **Step 3: Implement `get_transit_scan` in `kundli.py`**

`import transits` inside the function. Resolve the chart, zone and as-of moment
exactly as `get_dasha_table` does: the guarded `ZoneInfo` lookup, now when no date
is given. Refuse an as-of moment before `_chart_birth_utc(chart)` with
`"The as-of date cannot precede the birth date."`. The bound messages are exact:
`"Stays must be an integer from 1 to 12."`, `"Years must be an integer from 1 to 30."`,
and `"The transit scan covers Jupiter, Saturn, Rahu, Ketu and Mars, not 'Moon'."`.
Deduplicate the planet list, keeping each name's first position. Call
`transits.horizon` once and `transits.planet_stays` per planet; label each row
with `RASHI_NAMES`, `whole_sign_house` against the natal lagna and Moon sign
numbers, and `_local_stamp` for both boundaries and for `as_of` and `horizon`. The
docstring says the scan reports when a planet occupies a sign, never what that
means.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: PASS

- [ ] **Step 5: Run the whole suite**

Run: `DOCKER_PYTEST`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add kundli.py tests/test_transits.py
git commit -m "feat: the transit scan against a saved chart"
```

---

### Task 4: `POST /v1/transits`

**Files:**
- Modify: `jyotish_api/public/models.py` (after `DashaResult`)
- Modify: `jyotish_api/public/routes_calc.py` (a `/transits` route before `/timing`)
- Modify: `jyotish_api/service.py` (`build_transit_scan` after `build_dasha_table`)
- Modify: `jyotish_api/public/openapi.v1.json`, `mobile/src/api/generated/` (both regenerated)
- Modify: `scripts/load_test.py`, `tests/test_load_test.py`
- Modify: `README.md`, `FUNCTIONS.md`
- Test: `tests/public/test_transits_route.py`

**Interfaces:**
- Consumes: Task 3's `kundli.get_transit_scan`; `service.resolve_natal_chart`; from `routes_calc`: `_route`, `_run`, `_saved`, `_check_target_date`.
- Produces:
  - `models.MAX_TRANSIT_STAYS = 12`, `models.MAX_TRANSIT_YEARS = 30`, `models.ScanPlanet = Literal["Jupiter", "Saturn", "Rahu", "Ketu", "Mars"]`
  - `models.TransitRequest`, `models.TransitStay`, `models.TransitPlanet`, `models.TransitScanResult`
  - `service.build_transit_scan(natal_chart=None, dob=None, tob=None, location=None, as_of_date=None, as_of_time="12:00", planets=None, stays=4, years=30) -> dict[str, Any]`

- [ ] **Step 1: Write the failing tests**

```python
# tests/public/test_transits_route.py
def _body(chart, **extra):
    return {"natal_chart": chart, "as_of_date": "2026-12-09", **extra}


def _error(response):
    assert response.status_code == 400, response.text
    return response.json()["error"]


def test_the_scan_answers_every_planet(client, chart):
    response = client.post("/v1/transits", json=_body(chart, stays=2))
    assert response.status_code == 200, response.text
    result = response.json()["result"]
    assert [row["planet"] for row in result["planets"]] == ["Jupiter", "Saturn", "Rahu", "Ketu", "Mars"]
    assert all(len(row["stays"]) == 2 for row in result["planets"])
    assert result["planets"][0]["stays"][0]["is_current"]


def test_one_planet_can_be_asked_for(client, chart):
    response = client.post("/v1/transits", json=_body(chart, planets=["Saturn"], stays=1))
    assert [row["planet"] for row in response.json()["result"]["planets"]] == ["Saturn"]


def test_an_as_of_date_before_birth_is_out_of_range(client, chart):
    response = client.post("/v1/transits", json={"natal_chart": chart, "as_of_date": "1980-01-01"})
    assert _error(response)["code"] == "DATE_OUT_OF_RANGE"


def test_an_as_of_date_past_the_ephemeris_is_out_of_range(client, chart):
    response = client.post("/v1/transits", json={"natal_chart": chart, "as_of_date": "2200-01-01"})
    assert _error(response)["code"] == "DATE_OUT_OF_RANGE"


def test_a_thirteenth_stay_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, stays=13)))
    assert error["code"] == "INVALID_INPUT" and "stays" in error["message"]


def test_a_thirty_first_year_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, years=31)))
    assert error["code"] == "INVALID_INPUT" and "years" in error["message"]


def test_an_unscanned_planet_is_invalid_input(client, chart):
    assert _error(client.post("/v1/transits", json=_body(chart, planets=["Moon"])))["code"] == "INVALID_INPUT"


def test_an_empty_planet_list_is_invalid_input(client, chart):
    assert _error(client.post("/v1/transits", json=_body(chart, planets=[])))["code"] == "INVALID_INPUT"


def test_an_unknown_field_is_refused(client, chart):
    assert _error(client.post("/v1/transits", json=_body(chart, horizon_years=5)))["code"] == "INVALID_INPUT"


def test_a_far_future_as_of_date_names_the_ephemeris_wall(client, chart):
    body = {"natal_chart": chart, "as_of_date": "2140-01-01", "planets": ["Saturn"], "stays": 12}
    response = client.post("/v1/transits", json=body)
    assert response.status_code == 200, response.text
    assert response.json()["result"]["planets"][0]["reason_code"] == "EPHEMERIS_END"
```

`client` and `chart` are `tests/public/conftest.py`'s; `chart` is the Gadag engine
chart. If the error envelope names the field somewhere other than `message`,
assert on that key instead and say so in the ledger.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/public/test_transits_route.py -v`
Expected: FAIL, 404 on `/v1/transits`

- [ ] **Step 3: Add the models to `jyotish_api/public/models.py`**

```python
class TransitStay(Strict):
    """One stay of a planet in a sign, dated in the birth place's own timezone."""

    sign: Sign
    sign_number: SignNumber
    house_from_lagna: House
    house_from_moon: House
    start: str | None  # None when the stay began before 1850
    end: str | None  # None when it ends past the wall the scan stopped at
    is_current: bool


class TransitPlanet(Strict):
    planet: ScanPlanet
    stays: list[TransitStay] = Field(max_length=MAX_TRANSIT_STAYS)
    reason_code: Literal["YEAR_LIMIT", "EPHEMERIS_END"] | None


class TransitScanResult(Strict):
    as_of: str
    horizon: str
    stays_requested: int
    planets: list[TransitPlanet] = Field(max_length=5)
```

`TransitRequest(Strict)`: `natal_chart: NatalChart`,
`as_of_date: str | None = Field(default=None, max_length=10)`,
`as_of_time: str = Field(default="12:00", max_length=5)`,
`planets: list[ScanPlanet] | None = Field(default=None, min_length=1, max_length=5)`,
`stays: int = Field(default=4, ge=1, le=MAX_TRANSIT_STAYS)`,
`years: int = Field(default=30, ge=1, le=MAX_TRANSIT_YEARS)`.

- [ ] **Step 4: Add `build_transit_scan` to `service.py` and the route to `routes_calc.py`**

The service resolves the chart and delegates, like `build_dasha_table`. The route
calls `_check_target_date(body.as_of_date, body.natal_chart.metadata.dob, "as-of date")`
when a date was sent, then `service.build_transit_scan(_saved(body.natal_chart), …)`
with every request field passed through.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/public/test_transits_route.py -v`
Expected: PASS

- [ ] **Step 6: Regenerate both artefacts**

```bash
MSYS_NO_PATHCONV=1 docker run --rm --network none -v "$(pwd -W):/app" -w /app jyotish-dev python scripts/export_openapi.py
(cd mobile && npm run generate)
```

Expected: `openapi.v1.json` gains `/v1/transits` and the four schemas;
`mobile/src/api/generated/contract.ts` gains the same. No other diff in either.

- [ ] **Step 7: Put `/v1/transits` in the load test**

`scripts/load_test.py`: `"transits": 3000.0` in `LIMITS_MS`; `"transits": "/v1/transits"`
in `PATHS`; a transit body built from the chart the forecasts already use,
`{"natal_chart": <that chart>, "as_of_date": "2027-01-01", "stays": 4}`; the measured
mix rotates over `("panchanga", "chart", "transits")[index % 3]`.
`tests/test_load_test.py`: `test_a_healthy_server_passes_and_gets_the_whole_mix`
asserts the counts a three-way rotation of 10 requests gives (panchanga 4,
chart 3 plus the setup call, transits 3).

- [ ] **Step 8: Document the route**

`README.md`: a row in the API table and a `### The transit scan` section giving the
request fields and their bounds, what a stay is, the two reason codes, and the
one-step dip the search cannot see. `FUNCTIONS.md`: a row in the engine table and
one in the service table.

- [ ] **Step 9: Run the whole suite**

Run: `DOCKER_PYTEST`
Expected: PASS

- [ ] **Step 10: Commit**

```bash
git add jyotish_api mobile/src/api/generated scripts/load_test.py tests README.md FUNCTIONS.md
git commit -m "feat: serve the transit scan over the API"
```

---

### Task 5: The MCP server

**Files:**
- Create: `mcp_servers/transit_server.py`
- Modify: `jyotish_api/serve_all.py`, `jyotish_api/main.py`, `docker-compose.yml`, `Dockerfile`, `README.md`, `FUNCTIONS.md`, `docs/mobile-app-design.md`
- Test: `tests/test_mcp.py`

**Interfaces:**
- Consumes: Task 4's `service.build_transit_scan`; `mcp_servers.runtime.add_health`, `explain_input_errors`, `serve`.
- Produces: tool `get_transit_scan` on port **8752**.

- [ ] **Step 1: Write the failing tests**

In `tests/test_mcp.py`: `"get_transit_scan": "transit_server"` in `SERVERS`;
`("get_transit_scan", lambda c: {"natal_chart": c, "as_of_date": "2026-12-09", "stays": 2})`
in the answering list; and in the refusing list:

```python
(
    "get_transit_scan",
    lambda c: {"natal_chart": c, "as_of_date": "09-12-2026"},
    "Invalid target date '09-12-2026'. Expected format YYYY-MM-DD.",
),
```

The wording is `_localize_birth(…, moment="target")`'s, the path the timing tool's
refusal already pins.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/test_mcp.py -v -k transit`
Expected: FAIL with `ModuleNotFoundError: No module named 'mcp_servers.transit_server'`

- [ ] **Step 3: Write `mcp_servers/transit_server.py`**

Mirror `dasha_server.py`: `MCPServer(name="jyotish-transits", title="Jyotish Transit Scan", instructions=…)`,
`add_health(server, "jyotish-transits")`, one `@server.tool(name="get_transit_scan")`
over `build_transit_scan` taking `natal_chart` or `dob`/`tob`/`location`, and
`serve(server, 8752)` under `__main__`. The instructions say: what a stay is; that a
retrograde dip stays inside one stay; that only Jupiter, Saturn, Rahu, Ketu and Mars
are scanned; what `YEAR_LIMIT` and `EPHEMERIS_END` mean; that `start` or `end` is
null only at those walls or before 1850; and that the scan says when a planet
occupies a sign, never what it means. Do not compute these dates yourself.

- [ ] **Step 4: Register the server**

- `serve_all.py`: `[sys.executable, "-m", "mcp_servers.transit_server"]` after the dasha line.
- `main.py`: `TRANSIT_MCP_PORT = 8752` after `DASHA_MCP_PORT`; `"transits": f"http://{host}:{TRANSIT_MCP_PORT}/mcp"` in the card after `"dasha"`.
- `docker-compose.yml`: an `mcp-transits` service copied from `mcp-dasha`, with `MCP_PORT: "8752"`, `"8752:8752"`, and the healthcheck on 8752.
- `Dockerfile`: `8752` at the end of the `EXPOSE` line.
- `README.md`: the service table row; every `8742–8751` becomes `8742–8752`; the `docker run` port list; the no-Docker command list; the Cursor config block; the health range.
- `FUNCTIONS.md`: the MCP table row.
- `docs/mobile-app-design.md`: "ten MCP servers on ports 8742 to 8751" becomes "eleven MCP servers on ports 8742 to 8752".

- [ ] **Step 5: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/test_mcp.py -v`
Expected: PASS

- [ ] **Step 6: Run the whole suite**

Run: `DOCKER_PYTEST`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add mcp_servers jyotish_api docker-compose.yml Dockerfile README.md FUNCTIONS.md docs/mobile-app-design.md tests/test_mcp.py
git commit -m "feat: serve the transit scan over MCP"
```

---

### Task 6: One source for sign changes

**Files:**
- Modify: `kundli.py` (`generate_forecast_window`)
- Test: `tests/test_transits.py`

**Interfaces:**
- Consumes: Task 1's `transits.sign_crossings`; Task 3's `kundli.get_transit_scan` (tests only).
- Produces: no new names. `major_transits.sign_changes` rows keep exactly `date`, `planet`, `from_sign`, `to_sign`, so `models.SignChange` and the mobile contract do not change.

- [ ] **Step 1: Write the failing tests**

```python
INGRESS_WINDOW = "2027-01-01"  # holds an ingress of Jupiter, Saturn, Rahu or Ketu
QUIET_WINDOW = "2027-02-01"  # three days with none


def test_the_forecast_and_the_scan_name_the_same_day_for_an_ingress(gadag):
    forecast = kundli.generate_forecast_window(gadag, INGRESS_WINDOW, days=90, include_panchanga=False)
    change = forecast["major_transits"]["sign_changes"][0]
    scan = kundli.get_transit_scan(gadag, INGRESS_WINDOW, as_of_time="09:00", planets=[change["planet"]], stays=2)
    current, following = scan["planets"][0]["stays"]
    assert following["start"][:10] == change["date"]
    assert (current["sign"], following["sign"]) == (change["from_sign"], change["to_sign"])


def test_a_quiet_window_lists_no_sign_change(gadag):
    forecast = kundli.generate_forecast_window(gadag, QUIET_WINDOW, days=3, include_panchanga=False)
    assert forecast["major_transits"]["sign_changes"] == []


def test_sign_changes_come_in_time_order_with_four_keys(gadag):
    forecast = kundli.generate_forecast_window(gadag, INGRESS_WINDOW, days=90, include_panchanga=False)
    rows = forecast["major_transits"]["sign_changes"]
    assert [row["date"] for row in rows] == sorted(row["date"] for row in rows)
    assert all(set(row) == {"date", "planet", "from_sign", "to_sign"} for row in rows)
```

Both window dates are guesses. Set them from a scan run, so the first holds an
ingress that is not a retrograde return and the second holds none, and say which
ingress in the comment. Choose the ingress window so the crossing falls in the
evening, chart time: that is the case the day-sampled list dates a day late, so
the first test fails before the rewrite.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `DOCKER_PYTEST tests/test_transits.py -v -k "forecast or quiet or order"`
Expected: FAIL in `test_the_forecast_and_the_scan_name_the_same_day_for_an_ingress`, the date one day late. The other two may already pass.

- [ ] **Step 3: Rewrite the `sign_changes` block in `generate_forecast_window`**

`import transits` inside the function. Before the `positions_prepared` block, call
`transits.sign_crossings(name, instants[0], instants[days - 1])` for each name in
`major_names`, while `instants` still holds only the daily instants. One row per
crossing: `date` is the crossing's civil date in the chart's own zone; `from_sign`
is the sign the previous element of that planet's crossings held; `to_sign` the
new sign. Sort by instant, then planet name. Delete `previous_signs` and its
comparison from the daily loop; `major_at_start` still comes from the first day's
telemetry. Update the docstring: sign changes are searched for, so each is dated
the day it happens in the chart's zone, and one falling between two daily samples
is no longer missed.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `DOCKER_PYTEST tests/test_transits.py -v`
Expected: PASS

- [ ] **Step 5: Run the whole suite**

Run: `DOCKER_PYTEST`
Expected: PASS. No existing test asserts `sign_changes`, so any other failure is a regression.

- [ ] **Step 6: Commit**

```bash
git add kundli.py tests/test_transits.py
git commit -m "feat: the forecast reads its sign changes from the transit search"
```
