# Plain-Language Readings, Phase 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every figure the app shows carries a word, and Today says what the day is for, with the reason openable.

**Architecture:** The engine keeps its vocabulary untouched — it is verified against Jagannatha Hora and has baseline snapshots. The public API gains a mapping layer that turns the engine's glossed English into bare codes and types every interpreted field as a `Literal`; the app owns the words. On the phone, one copy store holds a sentence per value of every closed set, a glossary store holds a term's meaning, and Today's verdict comes from a written precedence ladder rather than a rule engine — Phase 2's engine is for life areas, where rules genuinely contradict.

**Tech Stack:** Python 3.12, FastAPI, Pydantic v2 (`jyotish_api/public/`); Expo SDK 58.1.1, React Native 0.88.1, TypeScript 6.0.3 strict, jest-expo, @testing-library/react-native 14 (async) (`mobile/`).

**Spec:** `docs/superpowers/specs/2026-12-09-plain-language-readings-design.md`

**Phase 2** (the rule engine over five life areas) is a separate plan, written once this one lands. Its content also gates on spec §10.3, which is still open.

## Global Constraints

- All app code under `mobile/`. `EXPO_PUBLIC_API_URL`; `X-App-Version` on every request.
- No `console.` calls in `mobile/src` outside tests. Birth details, coordinates and place text are never logged.
- No raw error codes on screen.
- 44-point tap targets. Dark mode and the largest system text size must hold.
- Dates `YYYY-MM-DD`, times `HH:MM`.
- All user-facing text in one place, as `mobile/src/copy.ts` already requires.
- Whole sentences with `{placeholders}`; never fragments concatenated.
- English only. The structure must permit a second language; the content is not in scope.
- Closed sets are enforced in TypeScript types only. The runtime Ajv schema stays permissive for them (Task 5), so an engine wording change can never reject a response or an old saved chart.
- The app never invents a band label where the server has one (spec anti-goal 6).
- No new ephemeris or root-finding work. Task 4 is arithmetic over values `_calculate_vimshottari_triple` already computes.
- `NatalChart` is also a request model: new response fields must be optional, so older saved charts still validate.

## Review Focus

Five conditions the spec implies that no task's happy path exercises. Each has a test in the task that owns the code.

1. **A code with no sentence.** The runtime schema is permissive, so a newer server can send a value the installed app has never seen. It must render a readable fallback, not blank or a crash. → Task 6.
2. **A saved chart from an older build.** `NatalChart` validates charts the app sends back. A chart saved before Task 1 carries no new fields and must still pass `/v1/timing`. → Task 4.
3. **Today with no profile saved.** Ladder rows 1, 2 and 4 need a chart. With no profile they must be skipped, not evaluated against missing data. → Task 8.
4. **Two ladder rows matching at once** (Chandrashtama on a day with a window running). First match must win, and the *Why* panel must name the row that won. → Task 8.
5. **A cached forecast that no longer covers today.** Coming markers must disappear rather than show stale dates. → Task 11.

---

## File Structure

**Server** — `jyotish_api/public/`
- `codes.py` *(new)*: the engine-string → code maps, and `to_codes()`, which rewrites named paths in a response payload. Pure functions, no FastAPI.
- `models.py`: new `Literal` aliases beside the existing `Sign`, `Nakshatra`, `Planet` (lines 19–21); interpreted fields retyped; `RiskFlag`, `DashaPeriod`, `TransitPotencyRecord` added.
- `routes_calc.py`: `_run()` applies `to_codes()`.
- `openapi.v1.json`: regenerated, committed.

**Engine** — one file
- `kundli.py`: `_calculate_vimshottari_triple` returns the boundaries it already computes. Additive keys only.

**App** — `mobile/src/`
- `copy.ts`: keeps the screen strings it has today.
- `copy/values.ts` *(new)*: a sentence per value of every closed set. One `Record<Union, string>` per set, so a gap is a compile error.
- `copy/glossary.ts` *(new)*: `GlossaryKey` and two sentences per term.
- `domain/dayVerdict.ts` *(new)*: the precedence ladder. Pure; no React.
- `ui/Term.tsx` *(new)*: a tappable term that opens its glossary entry.
- `ui/VerdictBand.tsx` *(new)*: the band and its *Why* list.
- `ui/PanchangaCard.tsx`, `ui/DashaCard.tsx`, `screens/TodayScreen.tsx`, `screens/ChartScreen.tsx`: wired to the above.
- `api/client.ts`: a `forecast()` method.
- `domain/forecast.ts` *(new)*: fetch, cache and read the 90-day forecast.

---

## Task 1: Interpreted fields become codes

**Files:**
- Create: `jyotish_api/public/codes.py`
- Modify: `jyotish_api/public/models.py:19-21` (aliases), `SolarDay`, `Tithi`, `Yoga`, `Karana`, `PlanetPlacement`, `TransitPotency`, `SadeSati`, `SaturnPhase`, `LunarTrigger`, `ForecastDay`
- Modify: `jyotish_api/public/routes_calc.py:47-52` (`_run`)
- Test: `tests/public/test_codes.py`

**Interfaces:**
- Produces: `to_codes(payload: dict[str, Any]) -> dict[str, Any]` — returns a new payload with every interpreted field replaced by its code. `TARA_CODES`, `POTENCY_CODES`, `DAY_LORD_CODES`, `SADE_SATI_PHASE_CODES`: `dict[str, str]` from engine string to code. `CODED_PATHS: tuple[tuple[str, ...], ...]` — the dotted paths `to_codes` rewrites.

Four fields are glossed and need mapping; four are already clean and need typing only.

| Field | Engine value | Code |
|---|---|---|
| `tara_bala` | `"Vipat (Obstacles / Unplanned losses)"` (`kundli.py:148`) | `"VIPAT"` |
| `transit_potency` | `"Very High (Protected)"` (`ashtakavarga.py:113`) | `"VERY_HIGH"` |
| `day_lord` | `"Moon (Monday)"` (`panchanga.py:440`) | `"MOON"` |
| `sade_sati.current_phase` | `"Rising (12th)"` (`saturn_cycles.py:38`) | `"RISING"` |
| `dignity` | `"Exalted"` | typed only |
| tithi / yoga / karana `name` | `"Shukla Ashtami"` | typed only |

**Paths are explicit, never matched by field name.** `PanchangaPlace.name` is a user-entered place name and must survive untouched; a name-keyed walk would corrupt it.

- [ ] **Step 1: Write the failing test**

```python
def test_tara_bala_is_a_code(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    data = client.post("/v1/timing", json=body).json()["result"]
    assert data["daily_lunar_trigger"]["tara_bala"] == "VIPAT"

def test_day_lord_is_a_code(client):
    data = client.post("/v1/panchanga", json=GADAG_DAY).json()["result"]
    assert data["daily_panchanga"]["solar_day"]["day_lord"] == "MOON"

def test_place_name_is_not_rewritten():
    payload = {"place": {"name": "Moon (Monday)"}, "solar_day": {"day_lord": "Moon (Monday)"}}
    assert to_codes(payload)["place"]["name"] == "Moon (Monday)"

def test_every_engine_value_has_a_code():
    assert set(TARA_CODES) == set(TARA_NAMES)
    assert set(POTENCY_CODES) == {sav_potency(n) for n in range(0, 57)}
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `.venv\Scripts\python -m pytest tests/public/test_codes.py -v`
Expected: FAIL — `codes` does not exist.

- [ ] **Step 3: Write `codes.py`**

The four maps, built from the engine's own constants (`TARA_NAMES`, `sav_potency`, `SADE_SATI_PHASES`, the vara table) so a new engine value fails the test above rather than passing through silently. `to_codes` walks `CODED_PATHS`, where a path segment of `"*"` means every key of a dict or every item of a list.

- [ ] **Step 4: Add the `Literal` aliases to `models.py` and retype the fields**

Beside `Sign`, `Nakshatra` and `Planet` at lines 19–21: `Dignity`, `TaraBala`, `Potency`, `DayLord`, `SadeSatiPhase`, `TithiName`, `YogaName`, `KaranaName`. Derive each from the engine constant or from `codes.py`, in that file's existing style.

- [ ] **Step 5: Apply `to_codes` in `_run`**

- [ ] **Step 6: Run the tests to verify they pass, then the whole suite**

Run: `.venv\Scripts\python -m pytest tests/public tests/places -q`
Expected: PASS, no regressions.

- [ ] **Step 7: Regenerate and commit**

```bash
.venv\Scripts\python scripts/export_openapi.py
git add jyotish_api/public/codes.py jyotish_api/public/models.py jyotish_api/public/routes_calc.py jyotish_api/public/openapi.v1.json tests/public/test_codes.py
git commit -m "feat(api): return codes for interpreted fields, not glossed English"
```

`scripts/export_openapi.py` writes `jyotish_api/public/openapi.v1.json`; Tasks 2, 3 and 4 end the same way, and Task 5 regenerates the app's client from the committed result.

---

## Task 2: `risk_flags` become objects

**Files:**
- Modify: `jyotish_api/public/codes.py`, `jyotish_api/public/models.py` (`ForecastDay`)
- Test: `tests/public/test_codes.py`

**Interfaces:**
- Produces: `class RiskFlag(Strict)` with `code: RiskCode` and `planets: list[Planet] = []`. `RiskCode = Literal["CHANDRASHTAMA", "NAIDHANA_TARA", "VIPAT_TARA", "COMBUSTION"]`. `parse_risk_flag(text: str) -> dict` in `codes.py`.

`kundli.py:2355-2375` emits strings, one of them parameterised:
`"COMBUSTION (Mercury, Venus within solar orb)"`. A bare code loses the planets the sentence needs, so the planets travel as a field.

- [ ] **Step 1: Write the failing test**

```python
def test_combustion_flag_carries_its_planets():
    flag = parse_risk_flag("COMBUSTION (Mercury, Venus within solar orb)")
    assert flag == {"code": "COMBUSTION", "planets": ["Mercury", "Venus"]}

def test_plain_flag_has_no_planets():
    assert parse_risk_flag("VIPAT_TARA (Unplanned delays / losses)") == {
        "code": "VIPAT_TARA", "planets": []
    }

def test_forecast_day_flags_are_objects(client, chart):
    body = {"natal_chart": chart, "start_date": "2026-12-08", "days": 1}
    day = client.post("/v1/forecast", json=body).json()["result"]["timeline"][0]
    assert all(isinstance(flag, dict) and "code" in flag for flag in day["risk_flags"])
```

- [ ] **Step 2: Run to verify they fail**

Run: `.venv\Scripts\python -m pytest tests/public/test_codes.py -k risk -v`
Expected: FAIL — `parse_risk_flag` does not exist.

- [ ] **Step 3: Implement `parse_risk_flag` and add `RiskFlag` to the coded paths**

- [ ] **Step 4: Run the tests and the suite**

- [ ] **Step 5: Regenerate the contract and commit**

---

## Task 3: `transit_filter_status` becomes a list

**Files:**
- Modify: `jyotish_api/public/codes.py`, `jyotish_api/public/models.py` (`TransitPotency`, `TimingResult`, `ForecastResult`)
- Test: `tests/public/test_codes.py`

**Interfaces:**
- Produces: `class TransitPotencyRecord(Strict)` with `planet: Planet`, `sign: Sign`, `bindus: int`, `transit_potency: Potency`, `planet_bindus: int | None`. The field becomes `list[TransitPotencyRecord]`.

Today it is `dict[str, TransitPotency]` keyed by composite strings (`"Jupiter_in_Pisces"`, `ashtakavarga.py:184`), which generates awkwardly and forces the app to parse a key.

- [ ] **Step 1: Write the failing test**

```python
def test_transit_filter_is_a_list_with_planet_named(client, chart):
    body = {"natal_chart": chart, "target_date": "2026-12-08"}
    rows = client.post("/v1/timing", json=body).json()["result"]["ashtakavarga"][
        "transit_filter_status"
    ]
    assert isinstance(rows, list)
    assert {row["planet"] for row in rows} == {"Jupiter", "Saturn", "Rahu", "Ketu"}
    assert all(row["transit_potency"] == row["transit_potency"].upper() for row in rows)
```

- [ ] **Step 2: Run to verify it fails**

Expected: FAIL — the value is a dict.

- [ ] **Step 3: Convert in `codes.py`, splitting the composite key into `planet` and `sign`**

- [ ] **Step 4: Run the tests and the suite**

- [ ] **Step 5: Regenerate the contract and commit**

---

## Task 4: Dasha dates and the next lords

**Files:**
- Modify: `kundli.py:2001-2060` (`_calculate_vimshottari_triple`)
- Modify: `jyotish_api/public/models.py` (`ActiveDasha`)
- Test: `tests/test_kundli.py`, `tests/public/test_app.py`

**Interfaces:**
- Produces: `ActiveDasha` gains `periods: dict[Level, DashaPeriod]` and `next_lords: dict[Level, Planet]`, where `Level = Literal["mahadasha", "antardasha", "pratyantardasha"]` and `class DashaPeriod(Strict)` has `start: str` and `end: str` (`YYYY-MM-DD`). **Both optional**, so a chart saved by an older build still validates (Review Focus 2).

`_calculate_vimshottari_triple` already computes every boundary it needs — `md_elapsed`, `md_span_days`, `days_into_ad`, `ad_span_days` and the running cursor. This returns them as dates. Arithmetic only; no ephemeris call. Keys are additive.

- [ ] **Step 1: Write the failing test**

The reference file records the Gadag birth's first mahadasha ending 1999-04-08 with Jupiter next (`tests/reference/jhora.json`), which pins the arithmetic:

```python
def test_first_mahadasha_end_matches_the_reference():
    triple = _calculate_vimshottari_triple(GADAG_MOON_DEG, GADAG_BIRTH_UTC, GADAG_BIRTH_UTC)
    assert triple["periods"]["mahadasha"]["end"] == "1999-04-08"
    assert triple["next_lords"]["mahadasha"] == "Jupiter"

def test_an_older_saved_chart_still_validates(client, chart):
    older = {**chart}
    body = {"natal_chart": older, "target_date": "2026-12-08"}
    assert client.post("/v1/timing", json=body).status_code == 200
```

- [ ] **Step 2: Run to verify they fail**

Run: `.venv\Scripts\python -m pytest tests/test_kundli.py -k mahadasha_end -v`
Expected: FAIL — `periods` is not in the returned dict.

- [ ] **Step 3: Return the boundaries from `_calculate_vimshottari_triple`**

Convert each boundary from days-since-birth to a date in UTC, formatted `YYYY-MM-DD`. The next lord at each level is the following entry in `DASHA_ORDER`, wrapping at 9.

- [ ] **Step 4: Add `DashaPeriod` and the two optional fields to `ActiveDasha`**

- [ ] **Step 5: Run the tests, then the whole suite including the baseline**

Run: `.venv\Scripts\python -m pytest -q`
Expected: PASS. The baseline test checks completeness rather than deep equality (`tests/test_baseline.py`), so additive keys are safe — if it fails, the snapshot needs regenerating with `tests/baseline/capture_baseline.py`, not the change reverting.

- [ ] **Step 6: Regenerate the contract and commit**

---

## Task 5: The generator keeps the runtime schema permissive

**Files:**
- Modify: `jyotish_api/public/models.py` (the new `Literal` aliases gain a marker)
- Modify: `mobile/scripts/generate-api.mjs:46-60`
- Modify: `mobile/src/api/generated/contract.ts`, `validators.js`, `validators.d.ts` (regenerated)
- Test: `mobile/src/api/__tests__/validators.test.ts`

**Interfaces:**
- Consumes: the contract from Tasks 1–4.
- Produces: `contract.ts` with union types for every interpreted field, and validators that accept any string for them.

Closing these enums at runtime would mean an unexpected value rejects the whole response — `invalid-response` on screen rather than a missing word — and the same enums would be applied to charts saved by older builds, because `NatalChart` is a request model. So the types close and the validator does not. `generate-api.mjs` already does exactly this shape of thing for `additionalProperties: false` (`openClosedObjects`), and this is its sibling.

Mark the soft sets in Pydantic with `json_schema_extra={"x-open-enum": True}`; `openapi-typescript` ignores unknown `x-` keys, so the types are unaffected. The generator strips `enum` wherever that marker appears, and **only** there — `Sign`, `Nakshatra` and `Planet` stay strictly validated, as they are today.

- [ ] **Step 1: Write the failing test**

```ts
test('an unknown tara code does not reject the response', () => {
  const body = { result: timingWith({ tara_bala: 'FUTURE_CODE' }), versions };
  expect(Timing(body)).toBe(true);
});

test('an unknown sign still rejects the response', () => {
  const body = { result: timingWith({ sign: 'Ophiuchus' }), versions };
  expect(Timing(body)).toBe(false);
});
```

- [ ] **Step 2: Run to verify the first fails**

Run: `npm --prefix mobile test -- validators`
Expected: FAIL — the compiled validator rejects `FUTURE_CODE`.

- [ ] **Step 3: Add `x-open-enum` to the soft aliases, and `openOpenEnums()` to the generator**

Call it next to `openClosedObjects(document)` inside `writeValidators()` only, never before `writeTypes()`, which reads the committed schema from disk.

- [ ] **Step 4: Regenerate and run both tests**

Run: `npm --prefix mobile run generate && npm --prefix mobile test -- validators && npm --prefix mobile run typecheck`
Expected: PASS, and `contract.ts` shows `tara_bala: "JANMA" | "SAMPAT" | ...`.

- [ ] **Step 5: Commit**

```bash
git add jyotish_api/public/models.py jyotish_api/public/openapi.v1.json mobile/scripts/generate-api.mjs mobile/src/api/generated mobile/src/api/__tests__/validators.test.ts
git commit -m "feat(mobile): close the interpreted enums in types, not at runtime"
```

---

## Task 6: A sentence for every value

**Files:**
- Create: `mobile/src/copy/values.ts`
- Create: `mobile/src/copy/__tests__/values.test.ts`
- Modify: `mobile/src/copy.ts` (re-export, so `copy` stays one import for callers)

**Interfaces:**
- Consumes: the union types from Task 5.
- Produces: `sentenceFor` tables, one per set — `TITHI: Record<TithiName, string>`, `NAKSHATRA: Record<Nakshatra, string>`, `YOGA`, `KARANA`, `DAY_LORD`, `DIGNITY`, `TARA`, `POTENCY`, `SADE_SATI_PHASE`, `SIGN`, `PLANET`, `BAND` — and `describe<K extends string>(table: Record<K, string>, value: string): string`, which falls back when `value` is not a key.

`Record<Union, string>` is what makes coverage provable: a missing value is a compile error, which is goal 7. `describe()` is the runtime counterpart, for the case the types cannot catch — a newer server sending a code this build has never seen (Review Focus 1).

- [ ] **Step 1: Write the failing test**

```ts
test('every tara code has a sentence', () => {
  // The Record type proves this at compile time; this asserts none is empty.
  expect(Object.values(TARA).every((s) => s.length > 0)).toBe(true);
});

test('an unknown code falls back to something readable', () => {
  expect(describe(TARA, 'FUTURE_CODE')).toBe(copy.valueUnknown);
  expect(describe(TARA, 'FUTURE_CODE')).not.toContain('FUTURE_CODE');
});

test('no sentence names a planet or house the caller did not supply', () => {
  const unfilled = Object.values({ ...TARA, ...POTENCY }).filter((s) => s.includes('{'));
  expect(unfilled).toEqual([]);
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npm --prefix mobile test -- copy/values`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Write the tables and `describe()`**

One whole sentence per value, plain English, no Sanskrit beyond the term itself. `copy.valueUnknown` is the fallback: *"We don't have a description for this yet."* Nothing in these tables may state a consequence for illness, death, lifespan, divorce or infertility (spec anti-goal 4).

- [ ] **Step 4: Run the tests and typecheck**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS. A set with a missing value fails `typecheck`, not `test`.

- [ ] **Step 5: Commit**

---

## Task 7: The glossary, and a tappable term

**Files:**
- Create: `mobile/src/copy/glossary.ts`, `mobile/src/ui/Term.tsx`
- Create: `mobile/src/ui/__tests__/Term.test.tsx`

**Interfaces:**
- Produces: `type GlossaryKey` (a union of the ~40 keys); `GLOSSARY: Record<GlossaryKey, { what: string; why: string }>`; `<Term name="tithi">Tithi</Term>`, which renders its child as a 44-point tappable and opens a sheet showing `what` then `why`.

Roughly 40 terms, bounded by what the app renders: tithi, nakshatra, yoga, karana, dasha and its three levels, bindu, benchmark, exalted, own sign, debilitated, combust, retrograde, vargottama, lagna, house, aspect, Rahu Kaalam, Gulika Kaalam, Yamaganda, Chandrashtama, Tara Bala, Sade Sati, Ashtama Shani, Kantaka Shani, navamsha, D1, D9, ayanamsa, pada, solar day, day lord, rikta, bhadra, sunrise, sunset.

Phase 2's `Rule.explain` is a `GlossaryKey`, so every term is written once here and reached from wherever it appears. That is why this task is in Phase 1 (spec §8).

- [ ] **Step 1: Write the failing test**

```tsx
test('tapping a term shows what it is and why it is here', async () => {
  const { getByText } = await render(<Term name="tithi">Tithi</Term>);
  await fireEvent.press(getByText('Tithi'));
  expect(getByText(GLOSSARY.tithi.what)).toBeTruthy();
  expect(getByText(GLOSSARY.tithi.why)).toBeTruthy();
});

test('every entry has both halves filled', () => {
  for (const entry of Object.values(GLOSSARY)) {
    expect(entry.what.length).toBeGreaterThan(0);
    expect(entry.why.length).toBeGreaterThan(0);
  }
});
```

- [ ] **Step 2: Run to verify they fail**

- [ ] **Step 3: Write `glossary.ts` and `Term.tsx`**

- [ ] **Step 4: Run the tests and typecheck**

- [ ] **Step 5: Commit**

---

## Task 8: Today says what the day is for

**Files:**
- Create: `mobile/src/domain/dayVerdict.ts`, `mobile/src/ui/VerdictBand.tsx`
- Create: `mobile/src/domain/__tests__/dayVerdict.test.ts`
- Modify: `mobile/src/screens/TodayScreen.tsx`, `mobile/src/ui/PanchangaCard.tsx`
- Modify: `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces:**
- Consumes: `describe()` and the tables from Task 6; `<Term>` from Task 7; `TodayView` from `domain/today.ts`; `TimingResult` from the client.
- Produces:

```ts
export type DayBand = 'avoid-deciding' | 'mixed' | 'good' | 'ordinary';
export interface DayVerdict {
  band: DayBand;
  /** The ladder row that decided it, for the Why panel. */
  reason: GlossaryKey;
  /** Every fact the ladder saw, in ladder order, matched one first. */
  seen: { reason: GlossaryKey; matched: boolean }[];
}
export function dayVerdict(day: DailyPanchanga, timing: TimingResult | null, now: Date): DayVerdict;
```

The ladder, first match winning (spec §6.3):

| Order | Condition | Band | Needs a chart? |
|---|---|---|---|
| 1 | Chandrashtama | `avoid-deciding` | yes |
| 2 | Tara Bala is `NAIDHANA` or `VIPAT` | `mixed` | yes |
| 3 | A window is running now | `mixed` | no |
| 4 | Mercury or the Moon combust | `mixed` | yes |
| 5 | Tara Bala is `PARAMA_MITRA`, `SAMPAT` or `KSHEMA` | `good` | yes |
| 6 | otherwise | `ordinary` | no |

With `timing === null` (no profile saved) the chart-dependent rows are **skipped, not evaluated** — rows 3 and 6 remain, and the band carries `copy.todayAddDetails`.

- [ ] **Step 1: Write the failing test**

```ts
test('Chandrashtama wins over a window running at the same moment', () => {
  const verdict = dayVerdict(dayWithWindowNow, timingWith({ is_chandrashtama: true }), NOON);
  expect(verdict.band).toBe('avoid-deciding');
  expect(verdict.reason).toBe('chandrashtama');
});

test('with no profile the chart rows are skipped, not failed', () => {
  const verdict = dayVerdict(dayWithWindowNow, null, NOON);
  expect(verdict.band).toBe('mixed');
  expect(verdict.seen.map((row) => row.reason)).toEqual(['window', 'ordinary']);
});

test('a quiet day with a profile reads as ordinary', () => {
  expect(dayVerdict(quietDay, timingWith({ tara_bala: 'MITRA' }), NOON).band).toBe('ordinary');
});
```

And on the screen:

```tsx
test('Today shows the band and names the row that decided it', async () => {
  const { getByTestId, getByText } = await render(<Today />);
  await fireEvent.press(getByText(copy.todayWhy));
  expect(getByTestId('day-band')).toHaveTextContent(copy.bandMixed);
  expect(getByText(GLOSSARY.taraBala.why)).toBeTruthy();
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npm --prefix mobile test -- dayVerdict`
Expected: FAIL — `dayVerdict` does not exist.

- [ ] **Step 3: Write `dayVerdict()`**

A list of ladder rows, each a predicate plus its band and `GlossaryKey`; the chart-dependent rows return `null` rather than `false` when `timing` is null, so they are recorded as skipped and not as not-matching.

- [ ] **Step 4: Write `VerdictBand.tsx` and wire it into `TodayScreen`**

The band sits above the existing panchanga rows. *Why* expands to the ladder in order with the matched row marked. Every detail row's label becomes a `<Term>`.

- [ ] **Step 5: Run the tests, the suite and typecheck**

- [ ] **Step 6: Commit**

---

## Task 9: Ashtakavarga reads as bands

**Files:**
- Modify: `mobile/src/screens/ChartScreen.tsx`
- Modify: `mobile/src/screens/charts/__tests__/ChartScreen.test.tsx`

**Interfaces:**
- Consumes: `POTENCY` and `BAND` from Task 6; `transit_filter_status` as a list from Task 3.

The server's `sav_potency` label is rendered as-is through `describe(POTENCY, …)`; the app computes no threshold of its own (spec anti-goal 6). The transiting-planet section is headed as the four planets the server actually covers — Jupiter, Saturn, Rahu, Ketu — not "the major planets". The Chart tab makes no network call today: it uses Today's cached timing when present, and shows the natal grid alone when not.

- [ ] **Step 1: Write the failing test**

```tsx
test('each sign shows its band, not just its number', async () => {
  const { getByTestId } = await render(<Chart tab="ashtakavarga" />);
  expect(getByTestId('sav-Capricorn')).toHaveTextContent(copy.bandVeryHigh);
});

test('with no cached timing the transit section is absent', async () => {
  const { queryByTestId } = await render(<Chart tab="ashtakavarga" timing={null} />);
  expect(queryByTestId('sav-transits')).toBeNull();
});
```

- [ ] **Step 2: Run to verify they fail**

- [ ] **Step 3: Render the bands and the four-planet section**

- [ ] **Step 4: Run the tests and typecheck**

- [ ] **Step 5: Commit**

---

## Task 10: The period card says what the chapter is

**Files:**
- Modify: `mobile/src/ui/DashaCard.tsx`, `mobile/src/screens/TodayScreen.tsx`
- Modify: `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces:**
- Consumes: `ActiveDasha.periods` and `.next_lords` from Task 4; `PLANET` and `DIGNITY` from Task 6.

`DashaCard` today shows `Saturn-Moon-Saturn` and nothing else. It gains: what the chapter is, whether its lord is strong in this chart (read from the saved chart's `dignity`, no new call), and the next change with its date. When `periods` is absent — an older server, or a cached response from before Task 4 — the card renders as it does today rather than showing a gap.

- [ ] **Step 1: Write the failing test**

```tsx
test('the card names the chapter, its lord’s strength and the next change', async () => {
  const { getByTestId } = await render(<Today />);
  const card = getByTestId('dasha');
  expect(card).toHaveTextContent(PLANET.Saturn);
  expect(card).toHaveTextContent(DIGNITY.Own);
  expect(card).toHaveTextContent('12 February 2027');
});

test('a response without period dates renders the old card', async () => {
  const { getByTestId, queryByText } = await render(<Today timing={timingWithoutPeriods} />);
  expect(getByTestId('dasha')).toBeTruthy();
  expect(queryByText(copy.todayNextChange)).toBeNull();
});
```

- [ ] **Step 2: Run to verify they fail**

- [ ] **Step 3: Extend `DashaCard`**

- [ ] **Step 4: Run the tests and typecheck**

- [ ] **Step 5: Commit**

---

## Task 11: The forecast, fetched and cached

**Files:**
- Modify: `mobile/src/api/client.ts:68-76` (the `ApiClient` interface and its implementation)
- Create: `mobile/src/domain/forecast.ts`, `mobile/src/domain/__tests__/forecast.test.ts`
- Modify: `mobile/scripts/generate-api.mjs` (`VALIDATORS` gains `Forecast`)

**Interfaces:**
- Produces: `forecast(request: ForecastRequest): Promise<ApiResult<ForecastResult>>` on `ApiClient`; and in `domain/forecast.ts`:

```ts
export function cacheKey(profileId: string, startDate: string): string; // `forecast:<id>:<date>`
export function covers(saved: ForecastResult, on: string): boolean;
export function loadForecast(deps: ForecastDeps, profileId: string, now: Date): Promise<ForecastResult | null>;
```

Phase 1 fetches and caches; nothing renders it yet. Phase 2's coming markers read it. `loadForecast` returns the cached forecast when it still covers `now`, refetches when it does not, and returns `null` when there is neither — so a stale forecast never produces a date (Review Focus 5). Cached through the existing `Store.putResult` / `listResults` under the key above, like `timing:` already is.

- [ ] **Step 1: Write the failing test**

```ts
test('a forecast that no longer covers today is not returned', async () => {
  await store.putResult(cacheKey('p1', '2026-09-01'), ninetyDaysFrom('2026-09-01'), versions);
  const got = await loadForecast({ ...deps, api: offlineApi }, 'p1', new Date('2026-12-11'));
  expect(got).toBeNull();
});

test('a covering forecast is served from the cache without a call', async () => {
  await store.putResult(cacheKey('p1', '2026-12-08'), ninetyDaysFrom('2026-12-08'), versions);
  const got = await loadForecast({ ...deps, api: countingApi }, 'p1', new Date('2026-12-11'));
  expect(got).not.toBeNull();
  expect(countingApi.calls).toBe(0);
});
```

- [ ] **Step 2: Run to verify they fail**

- [ ] **Step 3: Add `forecast()` to the client, register its validator, write `domain/forecast.ts`**

- [ ] **Step 4: Regenerate, run the suite and typecheck**

Run: `npm --prefix mobile run generate && npm --prefix mobile test && npm --prefix mobile run typecheck`

- [ ] **Step 5: Add one line to `docs/mobile-app-design.md` §9 recording where these phases land, and commit**

---

## Self-review

**Spec coverage.** §6.1 verdict layer → Task 6; glossary → Task 7; `ChartFacts` and the reading layer → Phase 2's plan. §6.2 server bands → Tasks 1, 9. §6.3 day ladder → Task 8; area tally → Phase 2. §6.4 ranking, §6.5 families, §6.6 areas → Phase 2. §6.7 Today → Task 8, Ashtakavarga → Task 9, period card → Task 10, Areas section → Phase 2. §7 changes 1–4 → Tasks 1, 2, 3, 4; the compatibility decision → Task 5. §8 forecast plumbing → Task 11; the design-doc line → Task 11 step 5. §10.1 and §10.2 are decided as no-ops. §11 → Global Constraints.

**Gap found and closed:** nothing in the spec said what happens when a code has no sentence, though its permissive runtime schema guarantees the case. `describe()` and `copy.valueUnknown` in Task 6 answer it, and it is Review Focus 1.

**Type consistency.** `Potency` names the type in Tasks 1 and 3 and `POTENCY` the table in Tasks 6 and 9. `DashaPeriod` is defined in Task 4 and consumed in Task 10. `GlossaryKey` is defined in Task 7 and used by `DayVerdict.reason` in Task 8 and by Phase 2's `Rule.explain`. `to_codes` is Task 1's and extended by Tasks 2 and 3. Two names checked against the codebase and corrected: the store method is `putResult(key, value, versions, profileId?)`, not `saveResult`, and the contract is regenerated by `scripts/export_openapi.py`.

**Proportion.** Eleven tasks over 630 lines against the spec's 534 — 1.2×, not a transcript. Code blocks are tests and signatures throughout; the only fixed prose is the ladder table, which the spec pins, and the fallback string.
