# Vimshottari dasha table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every birth a dated table of its nine mahadashas and their nine antardashas, over the API and over MCP, from the same walk that answers which period is running now.

**Architecture:** One new function in `kundli.py` walks the Vimshottari cycle and emits dated periods; `_calculate_vimshottari_triple` is rewritten to read its maha and antar out of that walk, so the Today card and the table can never disagree. A service builder turns a saved chart into local-time rows, served by `POST /v1/dasha` and by a new MCP server on port 8751.

**Tech Stack:** Python 3.12, FastAPI, Pydantic v2, MCP 2.3.0, pytest. No new dependency. No ephemeris call: the table is arithmetic on the natal Moon.

**Spec:** `docs/dasha-table-spec.md`

## Global Constraints

- Tests run **only** in Docker, from the worktree root, in bash:
  `MSYS_NO_PATHCONV=1 docker run --rm --network none -v "$(pwd -W):/app" -w /app jyotish-dev python -m pytest -q -p no:cacheprovider`
- `DASHA_ORDER`, `DASHA_YEARS` and `VIMSHOTTARI_YEAR_DAYS` in `kundli.py` are the source of the numbers and are not edited.
- Do not widen a test tolerance. Do not edit `tests/reference/jhora.json` or `tests/baseline/engine_baseline.json`.
- Response models subclass `Strict` (`extra="forbid"`), and every new response field is optional on models an app may send back.
- Two generated artefacts must be regenerated or CI fails: `jyotish_api/public/openapi.v1.json` via `python scripts/export_openapi.py`, and `mobile/src/api/generated/` via `npm run generate` in `mobile/`. The mobile job runs `git diff --exit-code src/api/generated`.
- Commit messages end with `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`.
- The table is not capped by the ephemeris range; an as-of date is, by the existing `_check_target_date`.

## Review Focus

1. A Moon exactly on a nakshatra boundary (0°, or 13°20'): the first lord is the opening lord of that nakshatra with its whole span ahead, never the previous one. (Task 1)
2. A birth in 1900 asked about today: the as-of date lies in the second 120-year cycle, so the table must extend to hold it and still mark a row current. (Task 1)
3. A moment exactly on a period boundary: the row holding it is the later one, and the running-period answer agrees with the table. (Task 1)
4. A birth place whose UTC offset changes later in life: a boundary's instant must not move, and its printed local time carries the offset in force at that boundary. (Task 2)
5. The birth moment itself, nothing elapsed: the first mahadasha is current, its antardasha is the one holding the balance point, and nothing raises. (Task 1)

---

## File map

| File | Responsibility |
|---|---|
| `kundli.py` (modify) | `vimshottari_periods`, and `_calculate_vimshottari_triple` rewritten on top of it |
| `jyotish_api/service.py` (modify) | `build_dasha_table`, from a saved chart or birth details |
| `jyotish_api/public/models.py` (modify) | `DashaRequest`, `DashaPeriod`, `DashaMahadasha`, `DashaResult` |
| `jyotish_api/public/routes_calc.py` (modify) | `POST /v1/dasha` |
| `jyotish_api/public/openapi.v1.json` (regenerate) | the committed schema |
| `mobile/src/api/generated/` (regenerate) | the generated client CI compares |
| `mcp_servers/dasha_server.py` (create) | the MCP tool, port 8751 |
| `tests/test_dasha.py` (create) | the walk, the dates, the rewrite |
| `tests/public/test_dasha_route.py` (create) | the route |

---

### Task 1: The dated walk

**Files:**
- Modify: `kundli.py` (near `_calculate_vimshottari_triple`, line 2001)
- Test: `tests/test_dasha.py`

**Interfaces:**
- Consumes: `DASHA_ORDER`, `DASHA_YEARS`, `VIMSHOTTARI_YEAR_DAYS`, `NAKSHATRA_SPAN`, `normalize_longitude`
- Produces:
  `kundli.vimshottari_periods(natal_moon_deg: float, birth_utc: datetime, until_utc: datetime | None = None) -> list[dict]`
  — a list of mahadashas, each `{"lord": str, "start": datetime, "end": datetime, "antardashas": [{"lord": str, "start": datetime, "end": datetime}, ...]}`, all datetimes UTC-aware. Whole 120-year cycles only: one cycle, or as many as needed for `until_utc` to fall inside the last one.

- [ ] **Step 1: Write the failing tests**

```python
def test_the_first_mahadasha_is_the_birth_nakshatra_lord_and_starts_before_birth(gadag_birth):
    first = vimshottari_periods(MOON, BIRTH_UTC)[0]
    assert first["lord"] == "Rahu"   # jhora.json: Jupiter follows, and Rahu precedes Jupiter
    assert first["start"] < BIRTH_UTC < first["end"]

def test_the_mahadashas_follow_the_vimshottari_order_with_their_full_spans():
    ...  # nine rows, DASHA_ORDER rotated to the first lord,
         # each (end - start).days == DASHA_YEARS[lord] * 365.2425, to a second

def test_each_mahadasha_holds_nine_antardashas_that_fill_it():
    ...  # order starts at the maha lord; first antar start == maha start;
         # last antar end == maha end; no gaps, each end == next start

def test_the_table_ends_a_full_cycle_after_it_starts():
    ...  # last end - first start == 120 * 365.2425 days, to a second

def test_the_table_extends_to_hold_a_date_in_a_later_cycle():
    ...  # mumbai1900 birth, until_utc = 2026-12-08: 18 mahadashas, last end > until

def test_the_first_boundary_matches_jagannatha_hora(reference_case):
    ...  # for all four births in tests/reference/jhora.json:
         # the local date of mahadashas[0]["end"] is within one day of
         # first_mahadasha_end, and mahadashas[1]["lord"] == next_mahadasha_lord

def test_a_moon_on_a_nakshatra_boundary_opens_that_nakshatras_lord():
    ...  # moon 13.3333333 (Bharani's start): first lord Venus, and
         # first["end"] - BIRTH_UTC == 20 * 365.2425 days, to a second

def test_the_running_triple_agrees_with_the_table(sample_dates):
    ...  # for gadag at birth, birth+1 day, and ten dates spread over 100 years:
         # _calculate_vimshottari_triple's mahadasha and antardasha equal the
         # lords of the rows holding that instant

def test_a_boundary_instant_belongs_to_the_later_period():
    ...  # at exactly mahadashas[0]["end"], the triple names mahadashas[1]["lord"]

def test_the_birth_moment_itself_resolves():
    ...  # _calculate_vimshottari_triple(MOON, BIRTH_UTC, BIRTH_UTC) raises nothing
         # and names mahadashas[0]["lord"]
```

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/test_dasha.py -v`
Expected: FAIL, `kundli` has no attribute `vimshottari_periods`

- [ ] **Step 3: Implement `vimshottari_periods` in `kundli.py`**

The first mahadasha's start is `birth_utc` minus the elapsed part of the birth lord's span: `(degree_in_nakshatra / NAKSHATRA_SPAN) * DASHA_YEARS[first_lord] * VIMSHOTTARI_YEAR_DAYS` days. From there each lord in `DASHA_ORDER` order gets `DASHA_YEARS[lord] * VIMSHOTTARI_YEAR_DAYS` days, and each antardasha `_dasha_span_days(maha_span, lord)` days starting from the maha's own lord. Accumulate each level from its parent's start so the last child lands exactly on the parent's end. Append whole cycles until `until_utc` is inside the last mahadasha, minimum one cycle.

- [ ] **Step 4: Rewrite `_calculate_vimshottari_triple` on top of it**

Same signature, same four keys. Find the mahadasha and antardasha rows holding `target_utc` with `until_utc=target_utc`, keeping the half-open rule (a boundary instant belongs to the later period); resolve pratyantardasha by `_walk_dasha_cycle` inside the antardasha's own span. Keep raising `ValueError("Target date cannot precede birth date.")` for a target before birth.

- [ ] **Step 5: Run the dasha tests, then the whole suite**

Run: `python -m pytest tests/test_dasha.py -v`, then the Docker command above.
Expected: PASS, and the existing count plus the new tests. `tests/test_reference.py::test_first_mahadasha_change`, `tests/test_baseline.py` and `tests/test_kundli.py` must pass untouched — they are the proof the rewrite changed no answer.

- [ ] **Step 6: Commit**

```bash
git add kundli.py tests/test_dasha.py
git commit -m "feat: a dated Vimshottari period walk"
```

---

### Task 2: The route

**Files:**
- Modify: `jyotish_api/service.py`, `jyotish_api/public/models.py`, `jyotish_api/public/routes_calc.py`
- Regenerate: `jyotish_api/public/openapi.v1.json`, `mobile/src/api/generated/`
- Test: `tests/public/test_dasha_route.py`

**Interfaces:**
- Consumes: `kundli.vimshottari_periods`, `resolve_natal_chart`, `_route`, `_run`, `_check_target_date`, `Envelope`, `NatalChart`
- Produces:
  `service.build_dasha_table(natal_chart=None, dob=None, tob=None, location=None, as_of_date: str | None = None, as_of_time: str = "12:00") -> dict[str, Any]`
  and `POST /v1/dasha`, whose result is
  `{"system": "Vimshottari", "as_of": <local ISO>, "mahadashas": [{"lord", "start", "end", "is_current", "started_before_birth", "ended_before_birth", "antardashas": [same six keys]}]}`

- [ ] **Step 1: Write the failing tests**

```python
def test_dasha_returns_nine_mahadashas_each_with_nine_antardashas(client, chart):
    ...  # 200; len(mahadashas) == 9; every row has nine antardashas

def test_exactly_one_mahadasha_and_one_antardasha_are_current(client, chart):
    ...  # one is_current at each level, and the current antardasha is inside
         # the current mahadasha

def test_the_first_mahadasha_is_marked_as_started_before_birth(client, chart):
    ...  # mahadashas[0]["started_before_birth"] is True and
         # mahadashas[0]["ended_before_birth"] is False; the ninth is False, False

def test_an_as_of_date_moves_which_period_is_current(client, chart):
    ...  # as_of_date far in the future marks a different mahadasha

def test_boundaries_carry_the_birth_places_utc_offset(client, chart):
    ...  # every start and end ends in the offset the chart's timezone had at
         # that instant; a London chart's rows show both +00:00 and +01:00

def test_dasha_rejects_an_as_of_date_before_birth(client, chart):
    ...  # 400 DATE_OUT_OF_RANGE

def test_dasha_rejects_an_unknown_field(client, chart):
    ...  # 400 INVALID_INPUT
```

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/public/test_dasha_route.py -v`
Expected: FAIL, 404

- [ ] **Step 3: Implement the service builder**

`build_dasha_table` resolves the chart the way `build_timing` does, reads the natal Moon's `total_degree` and the chart's `metadata.dob`, `metadata.tob` and `metadata.timezone` to get `birth_utc`, calls `vimshottari_periods` with `until_utc` from the as-of moment (default: now), and formats each row. Each timestamp is rendered in the chart's own zone with `astimezone(ZoneInfo(timezone))`, so the offset is the one in force at that boundary. `is_current` is the row holding the as-of instant; `started_before_birth` and `ended_before_birth` compare the row to the birth instant.

- [ ] **Step 4: Implement the models and the route**

`DashaRequest(Strict)` carries `natal_chart: NatalChart`, `as_of_date: str | None = None` and `as_of_time: str = "12:00"`, as `AshtakavargaRequest` does. `DashaPeriod` and `DashaMahadasha` are `Strict`; `lord` is `Planet`, the timestamps are strings, the three flags are `bool`, and `antardashas` has `max_length=9`. `DashaResult` is `Strict` with `system`, `as_of` and `mahadashas` (`max_length=36`). The route is `@_route("/dasha", DashaResult)` and calls `_check_target_date(body.as_of_date, body.natal_chart.metadata.dob, "as-of date")` when one is given.

- [ ] **Step 5: Regenerate both clients**

Run: `python scripts/export_openapi.py`, then `npm run generate` in `mobile/`.
Expected: the schema diff adds only `/v1/dasha` and its models; `git diff --exit-code src/api/generated` is clean afterwards, and `npm run typecheck` and `npm test` in `mobile/` pass.

- [ ] **Step 6: Run the whole suite**

Run: the Docker command above.
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add jyotish_api tests/public/test_dasha_route.py mobile/src/api/generated
git commit -m "feat: serve the dasha table over the API"
```

---

### Task 3: The MCP tool

**Files:**
- Create: `mcp_servers/dasha_server.py`
- Modify: `jyotish_api/serve_all.py`, `jyotish_api/main.py`, `docker-compose.yml`, `Dockerfile`, `README.md`, `FUNCTIONS.md`, `tests/test_mcp.py`

**Interfaces:**
- Consumes: `service.build_dasha_table`, `mcp_servers.runtime.add_health`, `explain_input_errors`, `serve`
- Produces: the MCP tool `get_dasha_table` on port 8751

- [ ] **Step 1: Write the failing tests**

Add to `tests/test_mcp.py`: `"get_dasha_table": "dasha_server"` in `SERVERS`, `("get_dasha_table", lambda c: {"natal_chart": c})` to the answers list, and `("get_dasha_table", lambda c: {}, MISSING_BIRTH)` to the bad-request list.

- [ ] **Step 2: Run them and watch them fail**

Run: `python -m pytest tests/test_mcp.py -v`
Expected: FAIL, no module named `mcp_servers.dasha_server`

- [ ] **Step 3: Write the server**

`mcp_servers/dasha_server.py`, modelled on `mcp_servers/kp_server.py`: one tool `get_dasha_table` taking `natal_chart`, or `dob`, `tob` and `location`, plus `as_of_date` and `as_of_time`, returning `build_dasha_table`. Served on 8751. The instructions tell the assistant these are Vimshottari periods with dates, that the first mahadasha began before birth, and that the table says when a period runs, never what it means.

- [ ] **Step 4: Register it where it has to run**

`serve_all.py` (one more command), `docker-compose.yml` (an `mcp-dasha` service copied from `mcp-kp`, port 8751), `Dockerfile` (`EXPOSE` gains 8751), `main.py` (`DASHA_MCP_PORT = 8751` and one line in the connection card's `mcp` block), `README.md` (the service table, the port range 8742–8751, the `docker run` port list, the no-Docker command list, the Cursor config block, the health-check range) and `FUNCTIONS.md` (both tables). `Dockerfile.public` needs nothing: the code lives in `kundli.py`, which it already copies.

- [ ] **Step 5: Run the whole suite**

Run: the Docker command above.
Expected: PASS, including `tests/test_production.py`.

- [ ] **Step 6: Commit**

```bash
git add mcp_servers/dasha_server.py jyotish_api docker-compose.yml Dockerfile README.md FUNCTIONS.md tests/test_mcp.py
git commit -m "feat: serve the dasha table over MCP"
```

---

## What this plan does not do

Pratyantardasha as a listed level, a mobile screen, and any reading of what a
period means. The spec names all three as non-goals. Antardasha boundaries are
also not yet checked against Jagannatha Hora; only the first mahadasha change
is, from values already in `tests/reference/jhora.json`.
