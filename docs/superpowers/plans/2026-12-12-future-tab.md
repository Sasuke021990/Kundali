# Future Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Stage 2's Future tab — the dasha timeline, the notable dates from the 90-day forecast, and the Saturn cycles — replacing the placeholder that shows `copy.laterBuild`.

**Architecture:** Three sections over data the server already returns. `ForecastResult` already carries `timeline`, `critical_windows` and `saturn_cycles`, and `loadForecast` already fetches and caches it, so two of the three sections need no new call. The dasha timeline needs one new `ApiClient` method against `/v1/dasha`, whose validator is already generated but has no caller. Nothing is computed from the ephemeris on the phone; the app selects, dates and words what the server sent.

**Tech Stack:** Expo SDK 58.1.1, React Native 0.88.1, TypeScript 6.0.3 strict, Expo Router, jest-expo + @testing-library/react-native 14.

**Spec:** `docs/mobile-app-design.md` — section 7 line 141 ("**Future:** dasha timeline, up to 90-day forecast with critical dates, Saturn cycles. No daytime windows."), decision D26, and section 9 Stage 2. The plain-language rules in `docs/superpowers/specs/2026-12-09-plain-language-readings-design.md` sections 4 and 11 govern every sentence this tab prints.

**Settled with the user before planning:** the dasha timeline shows nine mahadasha rows, each expandable to its antardashas (they arrive nested in the same response, so depth costs an expander, not a call). The forecast section shows only the notable dates, not all 90 days.

## Global Constraints

- All app code under `mobile/`. No `console.` calls in `mobile/src` outside tests: birth details, coordinates and place text are never logged.
- All user-facing text in `mobile/src/copy.ts` or a sibling under `mobile/src/copy/`. Whole sentences with `{placeholders}`; never fragments concatenated at runtime.
- No raw error codes on screen. Dates `YYYY-MM-DD`, times `HH:MM`.
- 44-point minimum tap targets (`MIN_TAP`); dark mode and the largest system text size must hold.
- Every interpreted term on screen is tappable through `Term`, against `GLOSSARY`. All 38 terms this tab needs already exist — `dasha`, `mahadasha`, `antardasha`, `chandrashtama`, `combust`, `sadeSati`, `ashtamaShani`, `kantakaShani`. Add none.
- **D26: this tab shows no daytime windows.** `rahu_kaalam`, `gulika_kaalam` and `yamaganda` belong to the Panchanga and stay on Today. `critical_windows` are four arrays of dates, not times, and are what line 141 means by "critical dates".
- Anti-goal 4: no sentence about illness, death, lifespan, divorce, infertility, or legal and medical decisions.
- Everything that can work offline does (goal 8). A section whose data is not cached says so; it does not block the others.
- One profile is the default and every personal screen shows its name with a switcher (U2). The Future tab is a personal screen.

## Review Focus

- **No cached forecast and the fetch fails.** Two of the three sections come from the forecast, so the tab is dasha-only. Neither section may render empty furniture or throw; each says it has nothing yet.
- **A forecast with no notable dates at all.** All four critical lists can be empty over 90 quiet days, with no sign changes and no dasha transition. The section must say the next three months look unremarkable, not render an empty list.
- **Mahadashas that ended before birth.** `ended_before_birth` is true for the cycle's earlier entries. They are not past chapters of this life and must not be listed as such.
- **The first mahadasha, which started before birth.** `started_before_birth` means its `start` predates the birth date, so printing it raw shows a date before the person existed.
- **A dasha answer cached months ago.** Its `is_current` was true when saved and may be false now. The current chapter must be decided from today's date against each period's span, never from the saved flag.

## File Structure

| File | Responsibility |
|---|---|
| `mobile/src/api/client.ts` | gains `dasha(request)`, the method the generated `Dasha` validator has been waiting for |
| `mobile/src/domain/dasha.ts` | fetch-or-serve-cached mahadashas, and which period is current *today* |
| `mobile/src/domain/future.ts` | the notable dates: merge the server's four date lists, the timeline's transitions and the sign changes into one dated list |
| `mobile/src/ui/DashaTimeline.tsx` | nine rows, the current one marked, each opening to its antardashas |
| `mobile/src/ui/NotableDates.tsx` | the dated list, one sentence per entry |
| `mobile/src/ui/SaturnCycles.tsx` | the current sign and the three named transits |
| `mobile/src/screens/FutureScreen.tsx` | the three sections, the profile switcher, and what each says with nothing cached |
| `mobile/src/app/(tabs)/future.tsx` | renders the screen in place of the placeholder |
| `mobile/src/copy.ts` | the tab's sentences |

---

### Task 1: `dasha()`, and the timeline it serves

**Files:**
- Modify: `mobile/src/api/client.ts`
- Create: `mobile/src/domain/dasha.ts`
- Test: `mobile/src/domain/__tests__/dasha.test.ts`
- Test: `mobile/src/api/__tests__/validators.test.ts` (add the fixture to `SUCCESSES`)
- Create: `mobile/src/api/__fixtures__/dasha.json` (record from the running server, as the others were)

**Interfaces:**
- Consumes: `ApiResult`, `Store`, `Profile`, `dateInZone(instant, timezone)`, and the `Dasha` validator already registered in `mobile/scripts/generate-api.mjs`.
- Produces:
  - `dasha(request: DashaRequest): Promise<ApiResult<DashaResult>>` on `ApiClient`
  - `loadDashas(deps: DashaDeps, profile: Profile, now: Date): Promise<DashaMahadasha[] | null>` — the mahadashas of this life, earliest first, with those whose `ended_before_birth` is true dropped
  - `currentPeriod(periods: readonly DashaPeriod[], today: string): DashaPeriod | null` — decided from `today` against `start`/`end`, never from `is_current`
  - `startedAt(period: DashaPeriod, birthDate: string): string` — `period.start`, or the birth date when `started_before_birth`

- [ ] **Step 1: Write the failing tests**

```ts
it('drops the chapters that ended before this life began', async () => {
  const kept = await loadDashas(deps, ASHA, new Date('2026-12-12T06:00:00Z'));
  expect(kept?.every((m) => !m.ended_before_birth)).toBe(true);
  expect(kept?.length).toBeGreaterThan(0);
});

it('decides the current chapter from today, not from what was true when it was saved', () => {
  const periods = [
    { lord: 'Saturn', start: '2015-04-07', end: '2034-04-07', is_current: true },
    { lord: 'Mercury', start: '2034-04-07', end: '2051-04-07', is_current: false },
  ] as DashaPeriod[];
  expect(currentPeriod(periods, '2040-01-01')?.lord).toBe('Mercury');
});

it('dates the first chapter from birth, not from before it', () => {
  const first = { lord: 'Sun', start: '1988-01-01', end: '1996-01-01', started_before_birth: true } as DashaPeriod;
  expect(startedAt(first, '1990-04-02')).toBe('1990-04-02');
});

it('serves a saved answer rather than calling again', async () => {
  await loadDashas(deps, ASHA, NOW);
  await loadDashas(deps, ASHA, NOW);
  expect(deps.api.calls).toHaveLength(1);
});

it('returns null when nothing is saved and the call fails', async () => {
  const offline = { api: { dasha: async () => ({ ok: false, failure: { kind: 'offline' } }) }, store };
  expect(await loadDashas(offline, ASHA, NOW)).toBeNull();
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npm --prefix mobile test -- domain/__tests__/dasha`
Expected: FAIL, "Cannot find module '../dasha'"

- [ ] **Step 3: Record the fixture**

Start the API as `tests/public/conftest.py` does and POST `/v1/dasha` with the Gadag chart the other fixtures use, saving the envelope to `mobile/src/api/__fixtures__/dasha.json` in the same shape as `timing.json` (a `body.result`). Add its name to `SUCCESSES` in `validators.test.ts`.

- [ ] **Step 4: Add `dasha()` to `ApiClient`**

Beside `timing()`, same shape: `POST /v1/dasha`, the `Dasha` validator, `DashaRequest` carrying `natal_chart` and leaving `as_of_date` unset so the server dates it.

- [ ] **Step 5: Implement `mobile/src/domain/dasha.ts`**

`loadDashas` mirrors `loadForecast`: read the newest saved answer for `dasha:<profile id>:`, serve it when present, else call and save. Unlike the forecast it has no span to expire — the Vimshottari cycle for a birth does not change — so a saved answer is always served and `currentPeriod` supplies the clock.

- [ ] **Step 6: Run the tests and the suite**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS, no new failures.

- [ ] **Step 7: Commit**

---

### Task 2: the notable dates

**Files:**
- Create: `mobile/src/domain/future.ts`
- Test: `mobile/src/domain/__tests__/future.test.ts`

**Interfaces:**
- Consumes: `ForecastResult` (`timeline`, `critical_windows`, `major_transits.sign_changes`), `DashaLevel`.
- Produces:
  - `export type NotableKind = 'chandrashtama' | 'combustion' | 'friction' | 'peak' | 'dasha-change' | 'sign-change';`
  - `export interface Notable { date: string; kind: NotableKind; planet?: PlanetName; sign?: SignName; explain: GlossaryKey }`
  - `notableDates(forecast: ForecastResult, today: string): Notable[]` — soonest first, nothing at or before `today`, one entry per (date, kind)

- [ ] **Step 1: Write the failing tests**

```ts
it('gathers the four lists the server marks, soonest first', () => {
  const dates = notableDates(FORECAST, '2026-12-11').map((n) => n.date);
  expect(dates).toEqual([...dates].sort());
});

it('names a dasha change from the day the timeline turns over', () => {
  const found = notableDates(FORECAST, '2026-12-11').filter((n) => n.kind === 'dasha-change');
  expect(found.every((n) => n.date > '2026-12-11')).toBe(true);
});

it('says nothing for a quiet three months', () => {
  const quiet = {
    ...FORECAST,
    critical_windows: { chandrashtama_dates: [], combustion_dates: [], friction_dates: [], peak_execution_dates: [] },
    major_transits: { ...FORECAST.major_transits, sign_changes: [] },
    timeline: FORECAST.timeline.map((day) => ({ ...day, dasha_transition: false })),
  } as unknown as ForecastResult;
  expect(notableDates(quiet, '2026-12-11')).toEqual([]);
});

it('drops what has already happened', () => {
  expect(notableDates(FORECAST, '2099-01-01')).toEqual([]);
});

it('gives every entry a glossary key the glossary knows', () => {
  for (const entry of notableDates(FORECAST, '2026-12-11')) {
    expect(GLOSSARY[entry.explain]).toBeTruthy();
  }
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npm --prefix mobile test -- domain/__tests__/future`
Expected: FAIL, "Cannot find module '../future'"

- [ ] **Step 3: Implement `notableDates`**

Read `critical_windows`' four arrays by name, each to its kind and glossary key; `timeline` entries whose `dasha_transition` is true to `dasha-change` carrying that day's `active_dasha`; `major_transits.sign_changes` to `sign-change` carrying planet and `to_sign`. Filter `date <= today`, sort by date.

The glossary keys, all five already present: `chandrashtama_dates` to `chandrashtama`, `combustion_dates` to `combust`, `dasha-change` to `dasha`, `sign-change` to `house`. Both remaining lists are Tara Bala judgements in the engine — `friction_days` is the days Tara Bala reads Naidhana or Vipat (`kundli.py:2715-2720`), `execution_days` the days it reads Sadhana without Chandrashtama (`kundli.py:2721`) — so both take `taraBala`. The same two Tara Bala values drive row 2 of the day-verdict ladder the spec prints on Today, so the term a reader taps here says the same thing it says there.

- [ ] **Step 4: Run the tests and the suite**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

---

### Task 3: the three sections

**Files:**
- Create: `mobile/src/ui/DashaTimeline.tsx`, `mobile/src/ui/NotableDates.tsx`, `mobile/src/ui/SaturnCycles.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/FutureSections.test.tsx`

**Interfaces:**
- Consumes: Task 1's `currentPeriod`/`startedAt`, Task 2's `Notable`, `SaturnResult`, `Card`, `Text`, `Term`, `MIN_TAP`, `fill`.
- Produces: `DashaTimeline({ mahadashas, birthDate, today })`, `NotableDates({ entries })`, `SaturnCycles({ cycles })`. testIDs `dasha-timeline`, `mahadasha-<lord>`, `notable-dates`, `saturn-cycles`.

- [ ] **Step 1: Write the failing tests**

```tsx
it('marks the chapter running today and opens it to its sub-periods', async () => {
  await show(<DashaTimeline mahadashas={MAHADASHAS} birthDate="1990-04-02" today="2026-12-12" />);
  const current = within(screen.getByTestId('mahadasha-Saturn'));
  expect(current.getByText(copy.futureRunningNow)).toBeTruthy();
  await fireEvent.press(current.getByRole('button'));
  expect(within(screen.getByTestId('dasha-timeline')).getAllByTestId(/^antardasha-/).length).toBeGreaterThan(0);
});

it('dates the first chapter from the birth, never before it', async () => {
  await show(<DashaTimeline mahadashas={MAHADASHAS} birthDate="1990-04-02" today="2026-12-12" />);
  expect(screen.queryByText(/198\d-/)).toBeNull();
});

it('says the next three months look unremarkable when nothing is marked', async () => {
  await show(<NotableDates entries={[]} />);
  expect(screen.getByText(copy.futureNothingNotable)).toBeTruthy();
});

it('names the three Saturn transits the glossary defines', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  const card = within(screen.getByTestId('saturn-cycles'));
  for (const term of ['sadeSati', 'ashtamaShani', 'kantakaShani'] as const) {
    expect(card.getByText(GLOSSARY[term].what.slice(0, 12), { exact: false })).toBeTruthy();
  }
});

it('shows no daytime window anywhere', async () => {
  await show(<NotableDates entries={NOTABLES} />);
  expect(screen.queryByText(/\d{2}:\d{2}/)).toBeNull();
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npm --prefix mobile test -- ui/__tests__/FutureSections`
Expected: FAIL, module not found.

- [ ] **Step 3: Add the copy**

Whole sentences in `copy.ts`: `futureRunningNow`, `futureNothingNotable`, `futureChapter` ("{lord} runs from {start} to {end}."), one sentence per `NotableKind`, `futureSaturnNow`, and one per named Saturn transit, each naming its dates. No fragment is assembled at runtime.

- [ ] **Step 4: Implement the three components**

`DashaTimeline` keeps one open row in `useState`; the expander is a `Pressable` with `minHeight: MIN_TAP`. Dates come from `startedAt`, the current row from `currentPeriod`, not from `is_current`.

- [ ] **Step 5: Run the tests and the suite**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

---

### Task 4: the screen, and the tab it replaces

**Files:**
- Create: `mobile/src/screens/FutureScreen.tsx`
- Modify: `mobile/src/app/(tabs)/future.tsx`
- Modify: `mobile/src/copy.ts`
- Modify: `docs/mobile-app-design.md` (section 9: Stage 2 is built)
- Test: `mobile/src/screens/__tests__/Future.test.tsx`

**Interfaces:**
- Consumes: `loadDashas`, `loadForecast`, `notableDates`, the three components, `useServices`, `ProfileSwitcher` as `ChartScreen` uses it, `dateInZone`.
- Produces: `FutureScreen()`, reached as the Future tab.

- [ ] **Step 1: Write the failing tests**

```tsx
it('shows the three sections for a saved profile', async () => {
  await openFuture();
  for (const id of ['dasha-timeline', 'notable-dates', 'saturn-cycles']) {
    expect(screen.getByTestId(id)).toBeTruthy();
  }
});

it('still shows the timeline when no forecast is cached', async () => {
  await openFuture({ forecast: { ok: false, failure: { kind: 'offline' } } });
  expect(screen.getByTestId('dasha-timeline')).toBeTruthy();
  expect(screen.getByText(copy.futureForecastNotYet)).toBeTruthy();
  expect(screen.queryByTestId('saturn-cycles')).toBeNull();
});

it('says what it needs when nothing at all is cached', async () => {
  await openFuture({ dasha: OFFLINE, forecast: OFFLINE });
  expect(screen.getByText(copy.futureNothingYet)).toBeTruthy();
});

it('asks for a profile before it can show anything', async () => {
  await renderScreen(<FutureScreen />, screenApi(), await freshStore());
  expect(screen.getByText(copy.chartNone)).toBeTruthy();
});

it('names whose future this is', async () => {
  await openFuture();
  expect(screen.getByText('Asha')).toBeTruthy();
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npm --prefix mobile test -- screens/__tests__/Future`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `FutureScreen`**

Both loads run in one effect, each into its own state, so one failing does not hide the other. `today` is `dateInZone(new Date().toISOString(), profile.place.timezone)` — the birth place's date, as `AreasScreen` does it. The Saturn and notable-dates sections render only with a forecast; the timeline renders with a dasha answer. `screenApi` in the harness gains a `dasha` answer the way it gained `forecast`.

- [ ] **Step 4: Replace the placeholder**

`future.tsx` renders `<FutureScreen />` inside the existing `Screen`. `copy.laterBuild` stays for the Match tab.

- [ ] **Step 5: Run everything**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

- [ ] **Step 6: Record it in the design doc and commit**

One line in section 9: Stage 2 is built, and what the tab shows.

---

## Self-review

**Spec coverage.** Line 141 names three things and forbids a fourth. The dasha timeline is Tasks 1 and 3; the 90-day forecast's critical dates are Tasks 2 and 3; Saturn cycles are Task 3, from `ForecastResult.saturn_cycles`. "No daytime windows" is a Global Constraint and a test in Task 3 — `InauspiciousWindows` is never read by any file this plan touches. D26's reasoning (windows mislead people living elsewhere) is why the test asserts no `HH:MM` renders at all rather than merely that a field goes unread. U2's profile switcher is Task 4.

**Step scan.** Every code step carries a signature and a file; no body appears where the signature and the tests determine it. Task 2 Step 3 deliberately leaves two glossary keys to be settled against the existing 38 rather than inventing terms — the design forbids adding glossary entries for this tab, so the choice is a lookup, not a decision, but it needs the file in front of you.

**Type consistency.** `DashaPeriod` names the generated `jyotish_api__public__models__DashaPeriod__1`; `DashaMahadasha` extends it with `antardashas`. `currentPeriod` takes the narrower `DashaPeriod` so it serves both levels. `Notable.explain` is a `GlossaryKey`, the same type `Rule.explain` uses, so `Term` accepts it unchanged.

**Review Focus.** Each of the five has a test in the task that owns the code: the first two in Tasks 3 and 4, the third and fourth in Task 1 and Task 3, the fifth in Task 1. The fifth is the one a reviewer should check hardest — it is the same defect phase 2 shipped and had caught in review, a cached answer's own flag standing in for a clock.

**Proportion.** The binding spec is two lines of the design doc plus one decision row. This plan is 343 lines for four tasks, most of it test assertions and interface signatures — long against its spec, because the spec names three features in one sentence and says nothing about which of the already-cached fields each one reads. It decides what the implementer cannot: which of the already-cached fields each section reads, that `is_current` is not to be trusted, and that `critical_windows` rather than `InauspiciousWindows` is what "critical dates" means.
