# KP Machinery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Compute KP cuspal sub lords that match Jagannatha Hora, and serve them over `/v1/kp` and an MCP tool.

**Architecture:** `ephemeris.py` gains the KP ayanamsa and Placidus cusps, because both need the sidereal frame it already builds. A new `kp.py` beside `ashtakavarga.py` and `navamsha.py` turns longitudes into star lords and sub lords and assembles the answer. The existing Lahiri path, whole-sign houses and every current route are untouched.

**Tech Stack:** Python 3.12, Skyfield with JPL DE440s, FastAPI, Pydantic v2, MCP 2.3.0.

**Spec:** `docs/kp-module-spec.md`

## Decisions this plan adds to the spec

| # | Decision | Why |
|---|---|---|
| K1 | The KP ayanamsa rides the engine's existing IAU 2006 precession curve, anchored at 22.363889° on JD 2415020.0. | Measured 0.096603° behind Traditional Lahiri in Jagannatha Hora; the anchor gives 0.096623°, so 0.07 arcsec apart. |
| K2 | Cusp 1 is the ascendant, not the middle of the first house. | KP convention, and the setting the spike's reference values were read under. |
| K3 | A birth inside the polar circle returns `reason_code: "NO_PLACIDUS"` with null cusps, HTTP 200. | Placidus has no answer there. Matches how panchanga answers a day with no sunrise. |
| K4 | Every point reports `sub_margin_arcsec`, its distance to the nearer edge of its sub. | The engine's ascendant sits 12 to 15 arcsec from Jagannatha Hora's, so a cusp near an edge may take the wrong sub lord. The margin makes that visible instead of silent. |
| K5 | `/v1/kp` takes birth details, not a saved chart. | A saved `NatalChart` carries no Placidus cusps, and adding them would change a stored shape. |
| K6 | No interpretation in this plan: no significators, no rules. | Both rest on terms the rule book never defines. See the spec's Scope. |

## Global Constraints

- Public routes are under `/v1`; changes within `/v1` are additive only.
- Every successful response is `{"result": ..., "versions": ...}`.
- No external lookups, no network in tests.
- Do not widen a test tolerance. Do not edit `tests/reference/jhora.json`.
- Do not change `tests/baseline/engine_baseline.json`; it records the pre-migration engine.
- `pyswisseph` must not appear in requirements or any image.
- The rule book is not in this repository. Cite it by chapter and page; never copy its text.
- Files are LF.
- Tests run only in Docker:
  `MSYS_NO_PATHCONV=1 docker run --rm --network none -v "$(pwd -W):/app" jyotish-dev python -m pytest -q -p no:cacheprovider <paths>`
- Base branch: `main`. Commit after every task with the session's attribution trailer.
- Reading values out of Jagannatha Hora (Task 5) needs the Windows desktop. Its settings are in `tests/reference/README.md`; put the program back to Traditional Lahiri and equal houses afterwards.

## Review Focus

1. A birth in the southern hemisphere (sydney, 33.9°S): the ascensional difference changes sign, and the cusps must still run in zodiacal order. (Task 2)
2. A cusp within an arcsecond of a sub-lord edge: the sub lord is whichever side it falls, and `sub_margin_arcsec` is near zero rather than the margin being reported from the wrong edge. (Task 4)
3. A cusp that wraps past 0° Aries, so cusp 2 is numerically smaller than cusp 1: ordering, spacing and the opposite-cusp relation all still hold. (Task 2)
4. A birth just inside the polar circle where the iteration can wander instead of settling: it raises `PlacidusUndefined`, never loops or returns a silently clamped cusp. (Task 2)
5. Births at the ephemeris edges, 1850-01-01 and 2149-12-31: the KP ayanamsa stays on the same curve and the range check fires outside them. (Task 1)

## File map

| File | Responsibility |
|---|---|
| `ephemeris.py` (modify) | `kp_ayanamsa`, `placidus_cusps`, `PlacidusUndefined`, a shared precession helper |
| `kp.py` (create) | sub-lord division, `star_and_sub`, `sub_margin_arcsec`, `compute_kp` |
| `jyotish_api/public/models.py` (modify) | `KpRequest`, `KpPoint`, `KpResult` |
| `jyotish_api/public/routes_calc.py` (modify) | `POST /v1/kp` |
| `jyotish_api/public/openapi.v1.json` (regenerate) | the committed schema |
| `mcp_servers/kp_server.py` (create) | the MCP tool, port 8750 |
| `tests/test_kp.py` (create) | ayanamsa, cusps, sub lords, `compute_kp` |
| `tests/reference/jhora_kp.json` (create) | cusps and sub lords read from Jagannatha Hora |
| `tests/reference/README.md` (modify) | the KP settings, and the ascendant gap |
| `tests/public/test_kp_route.py` (create) | the route |

---

### Task 1: The KP ayanamsa

**Files:**
- Modify: `ephemeris.py`
- Test: `tests/test_kp.py`

**Interfaces:**
- Consumes: `ephemeris._centuries`, `ephemeris._check_range`, `ephemeris.lahiri_ayanamsa`
- Produces: `ephemeris.kp_ayanamsa(jd_ut: float) -> float`

- [ ] **Step 1: Write the failing tests**

```python
def test_kp_ayanamsa_matches_the_krishnamurti_anchor():
    assert ephemeris.kp_ayanamsa(2415020.0) == pytest.approx(22.363889, abs=1e-6)


def test_kp_ayanamsa_sits_behind_lahiri_by_the_gap_jagannatha_hora_shows():
    jd = ephemeris.julian_day(datetime(1990, 4, 2, 1, 0, tzinfo=timezone.utc))
    gap = ephemeris.lahiri_ayanamsa(jd) - ephemeris.kp_ayanamsa(jd)
    assert gap == pytest.approx(0.096603, abs=0.0001)


def test_kp_ayanamsa_rejects_a_date_outside_the_ephemeris():
    with pytest.raises(ValueError):
        ephemeris.kp_ayanamsa(2396758.0)
```

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/test_kp.py -v`
Expected: FAIL, `module 'ephemeris' has no attribute 'kp_ayanamsa'`

- [ ] **Step 3: Implement it**

In `ephemeris.py`, extract the IAU 2006 polynomial out of `_ayanamsa` into
`_precession_degrees(centuries)` and have `_ayanamsa` call it, so both
ayanamsas share one curve. Add `KP_ANCHOR_JD = 2415020.0` and
`KP_ANCHOR_AYANAMSA = 22.363889`, then `kp_ayanamsa(jd_ut)`: range-check,
and return the anchor value carried from the anchor's centuries to this
date's.

- [ ] **Step 4: Run the tests and the suite**

Run: `python -m pytest tests/test_kp.py tests/test_reference.py -v`
Expected: PASS, and Lahiri unchanged.

- [ ] **Step 5: Commit**

```bash
git add ephemeris.py tests/test_kp.py
git commit -m "feat: the KP ayanamsa"
```

---

### Task 2: Placidus cusps

**Files:**
- Modify: `ephemeris.py`
- Create: `tests/reference/jhora_kp.json`
- Test: `tests/test_kp.py`

**Interfaces:**
- Consumes: `ephemeris.kp_ayanamsa`, the frame already built inside `sidereal_ascendant` (apparent sidereal time, true obliquity, nutation in longitude)
- Produces: `ephemeris.PlacidusUndefined(ValueError)` and
  `ephemeris.placidus_cusps(jd_ut: float, latitude: float, longitude: float, ayanamsa: float) -> tuple[float, ...]`,
  twelve sidereal longitudes in degrees, index 0 being cusp 1

- [ ] **Step 1: Write the reference file**

Create `tests/reference/jhora_kp.json` holding what the program showed,
with a `settings` block naming the three settings from the spec and the
date they were read. Cusps in degrees:

```json
{
  "gadag":  [349.636842, 22.769256, 50.652608, 76.257967, 102.958408, 133.800917,
             169.636842, 202.769256, 230.652608, 256.257967, 282.958408, 313.800917],
  "london": [55.870769, 73.807631, 90.564056, 110.188903, 138.173133, 183.452667,
             235.870769, 253.807631, 270.564056, 290.188903, 318.173133, 3.452667]
}
```

- [ ] **Step 2: Write the failing tests**

```python
def test_placidus_cusps_match_jagannatha_hora(kp_case):
    cusps = ephemeris.placidus_cusps(...)
    for ours, theirs in zip(cusps, kp_case["cusps"]):
        assert abs((ours - theirs + 180) % 360 - 180) < 0.01


def test_placidus_cusp_spacing_matches_jagannatha_hora(kp_case):
    """Independent of the ascendant gap: only the shape of the division."""
    cusps = ephemeris.placidus_cusps(...)
    for ours, theirs in zip(cusps, kp_case["cusps"]):
        assert abs(((ours - cusps[0]) - (theirs - kp_case["cusps"][0])) % 360) < 0.001


def test_placidus_cusps_run_in_zodiacal_order(non_polar_birth):
    ...


def test_placidus_cusp_seven_is_opposite_cusp_one(non_polar_birth):
    ...


def test_placidus_is_undefined_inside_the_polar_circle():
    with pytest.raises(ephemeris.PlacidusUndefined):
        ephemeris.placidus_cusps(jd, 78.2232, 15.6267, ayanamsa)
```

Two fixtures live at the top of `tests/test_kp.py`:

- `kp_case`, parametrised over the ids in `tests/reference/jhora_kp.json`,
  returns that entry together with the birth of the same id from
  `tests/baseline/engine_baseline.json`, so the tests call
  `placidus_cusps` with the birth's own julian day, latitude, longitude and
  `kp_ayanamsa`.
- `non_polar_birth`, over the eight baseline charts outside the polar
  circle, sydney included.

- [ ] **Step 3: Run them and watch them fail**

Run: `python -m pytest tests/test_kp.py -v`
Expected: FAIL, no attribute `placidus_cusps`

- [ ] **Step 4: Implement it**

Cusps 11, 12, 2 and 3 are found by the iteration in the spec: from the
equal-division guess, take the point's declination, its semi-diurnal arc
`90° + asin(tan φ · tan δ)`, the right ascension the cusp must then sit
at, and the ecliptic longitude of that right ascension
(`λ = atan2(sin α, cos α · cos ε)`), until the move is under 1e-11
degrees. Cusp 1 is the ascendant and cusp 10 the midheaven; 4 to 9 are
the opposite points. Convert each with `tropical − nutation − ayanamsa`.
Raise `PlacidusUndefined` when `|tan φ · tan δ| > 1` for any cusp, or
when the iteration has not settled after 200 rounds — never clamp.

- [ ] **Step 5: Run the tests and the suite**

Run: `python -m pytest tests/ -q`
Expected: PASS, nothing else changed.

- [ ] **Step 6: Commit**

```bash
git add ephemeris.py tests/test_kp.py tests/reference/jhora_kp.json
git commit -m "feat: Placidus house cusps"
```

---

### Task 3: Account for the ascendant gap

**Files:**
- Modify: `tests/reference/README.md`
- Modify (only if a cause is found): `ephemeris.py`
- Test: `tests/test_kp.py`

**Interfaces:**
- Consumes: `tests/reference/jhora.json` (Lahiri lagna for the four births)
- Produces: nothing new; either a smaller gap or a recorded bound

- [ ] **Step 1: Measure it three ways**

Write a throwaway script, outside the repository, that prints for each of
the four births in `tests/reference/jhora.json` the difference between
the engine's Lahiri ascendant and the program's, computed as now; then
with mean obliquity instead of true; then with mean sidereal time instead
of apparent.

Expected: the first column shows 12 to 15 arcsec, the known gap.

- [ ] **Step 2: Decide from what it prints**

If one variant brings every birth under 2 arcsec, that is the cause: go
to Step 3. If none does, go to Step 4.

- [ ] **Step 3 (cause found): Fix it under test**

Write `test_ascendant_matches_jagannatha_hora_within_two_arcseconds` over
the four births, run it and watch it fail at about 12 arcsec, change
`sidereal_ascendant`, run it and watch it pass, then run the whole suite
and confirm `tests/test_reference.py` still passes.

- [ ] **Step 4 (no cause found): Record the bound**

Write `test_ascendant_gap_from_jagannatha_hora_stays_under_twenty_arcseconds`
over the four births. In `tests/reference/README.md` record the measured
gap per birth and the three variants tried, so nobody repeats the search.

- [ ] **Step 5: Commit**

```bash
git add ephemeris.py tests/test_kp.py tests/reference/README.md
git commit -m "fix: account for the ascendant gap against Jagannatha Hora"
```

---

### Task 4: The sub-lord division

**Files:**
- Create: `kp.py`
- Test: `tests/test_kp.py`

**Interfaces:**
- Consumes: `kundli.NAKSHATRAS`, `kundli.NAKSHATRA_SPAN`, `kundli.DASHA_ORDER`, `kundli.DASHA_YEARS`
- Produces:
  `kp.star_and_sub(sidereal_longitude: float) -> tuple[str, str, str]`, returning nakshatra name, star lord and sub lord;
  `kp.sub_margin_arcsec(sidereal_longitude: float) -> float`, the distance to the nearer edge of that sub

- [ ] **Step 1: Write the failing tests**

```python
def test_every_nakshatra_holds_nine_subs_that_fill_its_span():
    ...  # widths sum to NAKSHATRA_SPAN for all 27, to 1e-9

def test_a_nakshatra_opens_with_a_sub_of_its_own_lord():
    ...  # for all 27

def test_the_subs_of_ashwini_follow_the_vimshottari_order():
    assert subs("Ashwini") == ["Ketu", "Venus", "Sun", "Moon", "Mars",
                               "Rahu", "Jupiter", "Saturn", "Mercury"]

def test_the_zodiac_holds_249_subs():
    ...

def test_zero_aries_is_ashwini_under_ketu_and_ketu():
    assert kp.star_and_sub(0.0) == ("Ashwini", "Ketu", "Ketu")

def test_the_margin_falls_to_zero_at_a_sub_edge():
    ...  # Ketu's sub of Ashwini ends at 13.3333 * 7/120 degrees

def test_the_margin_is_measured_from_the_nearer_edge():
    ...
```

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/test_kp.py -v`
Expected: FAIL, no module named `kp`

- [ ] **Step 3: Implement it**

Each nakshatra divides into nine subs in Vimshottari order starting from
its own lord, each `NAKSHATRA_SPAN × years / 120` wide. Build the edges
once at import.

- [ ] **Step 4: Run the tests**

Run: `python -m pytest tests/test_kp.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add kp.py tests/test_kp.py
git commit -m "feat: the KP sub-lord division"
```

---

### Task 5: Cuspal and planetary sub lords

**Files:**
- Modify: `kp.py`, `tests/reference/jhora_kp.json`, `tests/reference/README.md`
- Test: `tests/test_kp.py`

**Interfaces:**
- Consumes: `kp.star_and_sub`, `kp.sub_margin_arcsec`, `ephemeris.placidus_cusps`, `ephemeris.kp_ayanamsa`, `kundli.compute_chart_at`
- Produces:
  `kp.compute_kp(dob: str, tob: str, *, latitude: float, longitude: float, timezone_name: str, elevation_m: float | None = None) -> dict[str, Any]`

  with keys `ayanamsa` (`system`, `value_deg`), `house_system`, `cusps`
  (`"1"` to `"12"`, or None), `planets` (the nine grahas, or None) and
  `reason_code` (None or `"NO_PLACIDUS"`). Each point carries
  `sidereal_longitude`, `sign`, `sign_number`, `degree_in_sign`,
  `nakshatra`, `star_lord`, `sub_lord`, `sub_margin_arcsec`.

- [ ] **Step 1: Finish the reference file**

In Jagannatha Hora, under the settings in the spec, enter hubli
(1998-04-10 17:25, 15.3647N 75.1240E, 671 m) and newyork (1955-11-03
23:45, 40.7128N 74.0060W, 10 m, 5 hours west) and read the Houses tab and
the KP tab. Add their cusps, and the star and sub lord of every cusp and
planet for all four births. London's cusps are already there; its sub
lords are, cusp 1 to 12: Ma/Ra, Ra/Me, Ju/Ma, Me/Ve, Ve/Ra, Ma/Ve, Me/Ra,
Ve/Ve, Su/Ra, Mo/Ke, Ra/Mo, Ke/Su.

- [ ] **Step 2: Write the failing tests**

```python
def test_cuspal_sub_lords_match_jagannatha_hora(kp_case):
    ...  # star lord and sub lord of all 12 cusps, as a dict of mismatches

def test_planet_sub_lords_match_jagannatha_hora(kp_case):
    ...  # the nine grahas

def test_a_polar_birth_is_answered_not_refused():
    result = kp.compute_kp("1995-10-05", "12:00", latitude=78.2232,
                           longitude=15.6267, timezone_name="Arctic/Longyearbyen")
    assert result["reason_code"] == "NO_PLACIDUS"
    assert result["cusps"] is None
```

- [ ] **Step 3: Run them and watch them fail**

Run: `python -m pytest tests/test_kp.py -v`
Expected: FAIL, `kp` has no attribute `compute_kp`

- [ ] **Step 4: Implement it**

Catch `PlacidusUndefined` and answer with the reason code rather than
letting it escape.

- [ ] **Step 5: Run the tests and the suite**

Run: `python -m pytest tests/ -q`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add kp.py tests/test_kp.py tests/reference/jhora_kp.json tests/reference/README.md
git commit -m "feat: KP cuspal and planetary sub lords"
```

---

### Task 6: The route and the MCP tool

**Files:**
- Modify: `jyotish_api/public/models.py`, `jyotish_api/public/routes_calc.py`, `jyotish_api/public/openapi.v1.json`
- Create: `mcp_servers/kp_server.py`
- Test: `tests/public/test_kp_route.py`

**Interfaces:**
- Consumes: `kp.compute_kp`, `_route`, `_run`, `_check_birth_date`, `Envelope`
- Produces: `POST /v1/kp`, and an MCP tool on port 8750

- [ ] **Step 1: Write the failing tests**

```python
def test_kp_returns_twelve_cusps_with_sub_lords(client):
    ...  # 200, result["cusps"]["7"]["sub_lord"] is a planet name

def test_kp_answers_a_polar_birth_with_a_reason_code(client):
    ...  # 200, reason_code NO_PLACIDUS, cusps null

def test_kp_rejects_a_birth_before_1900(client):
    ...  # 400 DATE_OUT_OF_RANGE

def test_kp_rejects_an_unknown_field(client):
    ...  # 400, Strict forbids extras
```

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/public/test_kp_route.py -v`
Expected: FAIL, 404

- [ ] **Step 3: Implement the models and the route**

`KpRequest` carries the same fields as `ChartRequest`. `KpPoint` and
`KpResult` are `Strict`, and `cusps` and `planets` are optional so the
polar answer stays valid. The route is `@_route("/kp", KpResult)` and
calls `_check_birth_date` first.

- [ ] **Step 4: Regenerate the schema**

Run: `python scripts/export_openapi.py`
Expected: `tests/public/test_schema.py` passes; the diff adds only `/v1/kp`.

- [ ] **Step 5: Write the MCP server**

`mcp_servers/kp_server.py`, modelled on `mcp_servers/navamsha_server.py`,
one tool returning `compute_kp`, served on port 8750.

- [ ] **Step 6: Run the whole suite**

Run: `python -m pytest tests/ -q`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add jyotish_api/public/models.py jyotish_api/public/routes_calc.py \
        jyotish_api/public/openapi.v1.json mcp_servers/kp_server.py \
        tests/public/test_kp_route.py
git commit -m "feat: serve KP over the API and MCP"
```

---

## What this plan does not do

The eighty rules in the book. They need `significator` and `untenanted
planet` defined from a source first. That is the next plan, and it needs
no new astronomy once this one lands.
