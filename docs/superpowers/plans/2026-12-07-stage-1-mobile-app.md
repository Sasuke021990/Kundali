# Stage 1 Mobile App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A first Expo app for iOS and Android with profiles, place entry, the Today screen and the Chart screen, running on a real phone against the public API.

**Architecture:** A new `mobile/` folder in this repository. Screens talk to small domain functions, which use a typed API client (generated from `jyotish_api/public/openapi.v1.json`) and a SQLite store on the phone. Domain functions and the store are plain TypeScript with injected dependencies, so they are tested without a phone or a server.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript (strict), Expo Router, expo-sqlite, expo-secure-store, expo-location, react-native-svg, `@react-native-community/datetimepicker`, openapi-typescript, Ajv, Jest with React Native Testing Library.

**Spec:** `docs/mobile-app-design.md` (sections 5, 6, 7, 8 and 9). Stage 0A and 0B are done and merged.

---

## In plain words

At the end of this stage you can, on your own phone:

1. Open the app and see today's panchanga and Rahu Kaalam for where you are.
2. Add a person's birth details and pick their birth place from a list.
3. See their birth chart in North or South Indian style, with the planet table, Navamsha and Ashtakavarga.
4. See their current dasha on the Today screen.
5. Open saved charts without internet.

Not in this stage: the Future tab (Stage 2); Match, backup and restore, "Delete all data", About and licences, privacy policy and store submission (Stage 3). The Future and Match tabs show "Arrives in a later build". The web app is not touched or tested.

## Before you approve: questions for you

| # | Question | What the plan assumes if you say nothing |
|---|---|---|
| Q1 | Indian-script place search is incomplete (many towns have only English names). Ask users to type in English? | Yes. A hint says so. Other scripts are still sent and searched, so nothing is blocked. |
| Q2 | Which phone will you test on, Android or iPhone? This PC has no Android tools or Java and cannot build iPhone apps. | Test with the Expo Go app. If the store copy of Expo Go does not open an SDK 58 project, stop and ask before making any other kind of build. |
| Q3 | Is "done" for this stage "it runs on your phone, with the server on this PC"? Builds you can send to other testers also need a hosted HTTPS server and store or Expo accounts. | Yes. Shareable test builds and hosting are a separate piece of work. |
| Q4 | You wrote the tagline as "Smile Planetary Math. No Guesswork." Is "Smile" meant to be "Simple"? | Yes: "Simple Planetary Math. No Guesswork." It is one string in `copy.ts`. |

**Name (decided):** GrahaGanita. Store identifiers are chosen when the first store build is made.

**Installs that need your OK before they happen:** the app's npm packages (Task 1); a Python virtual environment with `requirements-public.txt` to run the server locally (Task 2); a copy of `data/places.sqlite` (240 MB, already built in the `project-analysis-550de5` worktree) into the checkout you run the server from (Task 12); Maestro and Java, only if you want the automated phone test to run (Task 12).

## Choices made here that the design did not make

- The app asks the server for the chart **before** showing the confirm card, so the card can show the server's UTC offset and handle repeated or missing clock times. Nothing is saved until you confirm.
- "Depends on exact time" note: shown when the lagna is within 1 degree of a sign edge (about 4 minutes of birth time), and on Navamsha within 0.5 degree of a division edge (about 2 minutes).
- Device coordinates are rounded to 2 decimals (about 1 km) before they are sent, and only approximate location permission is asked.
- If the server rejects a saved chart (this happens if a server release is rolled back), the app rebuilds the chart from the saved birth details and tries once more.
- The app ignores response fields it does not know, so a later server release cannot break installed apps.

---

## Global Constraints

- All app code is under `mobile/`. Server code changes only where a task names a file.
- Expo SDK 58 (`npm view expo version` gave 58.1.1 on 2026-12-07), React Native 0.88, TypeScript strict. Node `^22.13.0 || ^24.3.0 || >=26.0.0`.
- SDK 58 is newer than most model training data. Before using an Expo or React Native API, read its page under `https://docs.expo.dev/versions/v58.0.0/`. Add native packages with `npx expo install`, never by hand-picked version.
- Ask the user before any download or install.
- Birth details live on the device only. No login, no analytics or crash SDK in this stage.
- No `console.` calls in `mobile/src` outside tests: birth details, coordinates and place text are never logged.
- API base URL comes from `EXPO_PUBLIC_API_URL`. Every request except `/v1/install` sends `Authorization: Bearer <token>`; every request sends `X-App-Version` as digits only (`0.1.0`).
- Dates are sent as `YYYY-MM-DD`, times as 24-hour `HH:MM`.
- Birth date from 1900-01-01 to today. Birth date, time and place are mandatory.
- Place search: at least 3 characters, 300 ms after typing stops, 20 results per page.
- Tap targets at least 44 points. Text follows the system text size.
- Look (D5): ivory light, indigo dark, saffron or gold accent, serif headings. Five tabs (D6): Today, Chart, Future, Match, Profiles. The app opens on Today (D7).
- Every personal screen shows the profile name with a switcher. The first saved profile is the default; viewing or adding another does not change it.
- No raw error codes on screen. No mention of remedies. Masa and festivals are not shown.
- English only. All user-facing text is in `mobile/src/copy.ts`.
- Tests: React Native Testing Library 14 is async (`await render(...)`, `await fireEvent.press(...)`).
- Commit after each task. Commits go on a branch, not `main`.

## Review Focus

1. A user in India picks 2 April 1990, 00:15: exactly that date and time are sent, not shifted by the phone's timezone or daylight saving. (Task 5)
2. A newer server adds a field to a response: installed apps keep working. (Task 2)
3. Slow network while typing a town: an older search answer never replaces a newer one. (Task 6)
4. The app stays open or comes back from the background after sunrise or midnight: Today never marks yesterday's window as active. (Tasks 10, 11)
5. A saved chart is rejected after a server rollback: it is rebuilt once and no profile is lost; no retry loop. (Task 5)

## Copy

Used verbatim in `mobile/src/copy.ts`.

| Key | Text |
|---|---|
| `appName` | GrahaGanita |
| `tagline` | Simple Planetary Math. No Guesswork. |
| `privacyNotice` | To work out your results, the app sends birth details and places to our server. The server does not keep them. It keeps an anonymous ID for this install and, for up to 14 days, your internet address. Saved profiles stay on this phone and in the phone's own backup. |
| `locationWhy` | Sunrise and Rahu Kaalam depend on where you are. The app uses your approximate location, rounded to about 1 km. |
| `exactTimeNeeded` | Enter the exact birth time. A guessed time gives a wrong chart. |
| `firstSave` | Saved on this phone. This profile is stored on your phone and its backup, not in an account. |
| `placeHint` | Type the town name in English letters for best results. |
| `placeNotFound` | No match. Try the present-day state name or the nearest town, or enter coordinates under Advanced. |
| `updateRequired` | Update the app to continue. Your saved charts are still here. |
| `serviceBusy` | Service busy, try again in {seconds} seconds. |
| `offline` | No internet connection. |
| `serviceDown` | The service is not answering. Try again. |
| `noSunrise` | The Sun does not rise here today, so there are no daytime windows. |
| `beforeSunrise` | The traditional day changes at sunrise. This is the coming day. |
| `chartChanged` | This chart was recalculated and some positions changed. |
| `timeNote` | This result depends on the exact birth time. |
| `laterBuild` | Arrives in a later build. |

## File structure

| Path under `mobile/` | Responsibility |
|---|---|
| `src/app/` | Expo Router routes only; each file renders one screen |
| `src/screens/` | Today, Chart, Profiles, ProfileForm |
| `src/api/` | Generated contract and validators, HTTP client, token, failure text |
| `src/store/` | SQLite schema, profiles, cached results |
| `src/domain/` | Birth input, time and offsets, chart refresh, Today logic |
| `src/places/` | Country list, place search hook, place picker |
| `src/charts/` | Chart model, geometry, North and South charts, tables |
| `src/theme/`, `src/ui/` | Colours, type, shared components |
| `src/services.tsx` | React context that provides the client, store and selected profile |
| `scripts/` | `generate-api.mjs`, `generate-countries.mjs` |

Outside `mobile/`: `scripts/export_app_fixtures.py` (records real server responses for app tests), `.github/workflows/ci.yml`, `.gitignore`, `.dockerignore`.

---

### Task 1: App shell, theme and CI

**Files:**
- Create: `mobile/` (from the `blank-typescript@sdk-58` template), `mobile/src/app/_layout.tsx`, `mobile/src/app/(tabs)/_layout.tsx` and five tab files, `mobile/src/theme/tokens.ts`, `mobile/src/theme/ThemeProvider.tsx`, `mobile/src/ui/{Text,Button,Card,Notice,Screen}.tsx`, `mobile/src/copy.ts`, `mobile/jest.config.js` (preset `jest-expo`), `.dockerignore`
- Modify: `.gitignore`, `.github/workflows/ci.yml`
- Test: `mobile/src/theme/__tests__/tokens.test.ts`, `mobile/src/__tests__/privacy.test.ts`

**Interfaces — Produces:**
- `palettes: Record<'light' | 'dark', Palette>`; `Palette` keys `background, surface, text, textMuted, accent, accentFill, onAccent, border, danger`
- `useTheme(): { palette: Palette; headingFont: string }` (follows the system light or dark setting)
- `copy` object with the keys in the Copy table
- npm scripts `start`, `test`, `typecheck`

- [ ] **Step 1: Ask the user to approve the installs**, then scaffold:

```powershell
npx create-expo-app@latest mobile --template blank-typescript@sdk-58
```

```powershell
cd mobile; npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-sqlite expo-secure-store expo-location expo-crypto react-native-svg @react-native-community/datetimepicker
```

```powershell
cd mobile; npm install ajv; npm install --save-dev jest-expo jest @types/jest @testing-library/react-native openapi-typescript
```

Set up Expo Router as the v58 docs describe, with routes in `src/app/`. In `app.json`: name "GrahaGanita", slug and scheme `grahaganita`, version "0.1.0".

- [ ] **Step 2: Write the failing tests**

```ts
// tokens.test.ts: contrast() is the WCAG 2.1 ratio, written in the test file
const pairs = (['text', 'textMuted', 'accent', 'danger'] as const)
  .flatMap(fg => (['background', 'surface'] as const).map(bg => [fg, bg] as const));
it.each(['light', 'dark'] as const)('%s theme is readable', mode => {
  const p = palettes[mode];
  for (const [fg, bg] of pairs) expect(contrast(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5);
  expect(contrast(p.onAccent, p.accentFill)).toBeGreaterThanOrEqual(4.5);
});
```

```ts
// privacy.test.ts: walk mobile/src, skipping __tests__ and generated
it('never writes to the console', () => expect(filesContaining(/\bconsole\./)).toEqual([]));
```

- [ ] **Step 3: Run** `npm test` in `mobile/`. Expected: FAIL, `palettes` not found.

- [ ] **Step 4: Implement theme, shared components and tabs.** Palettes:

| Key | light | dark |
|---|---|---|
| background | `#FBF6EA` | `#14152E` |
| surface | `#FFFDF7` | `#1E2044` |
| text | `#2A2118` | `#F2EEE2` |
| textMuted | `#6B5D4B` | `#B7B4CF` |
| accent | `#9A4F00` | `#F2B544` |
| accentFill | `#F29A1F` | `#F2B544` |
| onAccent | `#2A2118` | `#14152E` |
| border | `#E4D8BF` | `#35386A` |
| danger | `#9B1C1C` | `#FF9B9B` |

Heading font: `Georgia` on iOS, `serif` on Android (no font download). `Button` has `minHeight: 44` and `minWidth: 44`. Each tab file renders a title; Future and Match show `copy.laterBuild`. Set `userInterfaceStyle: "automatic"` in `app.json`.

- [ ] **Step 5: Keep the app out of server builds and add CI.** `.gitignore`: `mobile/node_modules/`, `mobile/.expo/`. `.dockerignore`: `mobile`. New CI job `mobile` on `ubuntu-24.04`, `actions/setup-node@v4` with Node 24, in `mobile/`: `npm ci`, `npm run typecheck`, `npm test`.

- [ ] **Step 6: Run** `npm test; npm run typecheck` in `mobile/`, and `python -m pytest -q tests/test_production.py tests/test_licensing.py` at the root if the Python environment exists. Expected: PASS.

- [ ] **Step 7: Commit** `feat(mobile): app shell, theme and tabs`.

---

### Task 2: API types, response validators and recorded fixtures

**Files:**
- Create: `mobile/scripts/generate-api.mjs`, `mobile/src/api/generated/{contract.ts,validators.js,validators.d.ts}`, `scripts/export_app_fixtures.py`, `mobile/src/api/__fixtures__/*.json`
- Modify: `mobile/package.json` (script `generate`), `.github/workflows/ci.yml`
- Test: `mobile/src/api/__tests__/validators.test.ts`

**Interfaces — Produces:**
- `contract.ts` from openapi-typescript (`components['schemas'][...]`)
- `validators.js` exports (CommonJS) `Install, StateList, Search, Resolve, NatalChart, Panchanga, Timing, ErrorBody`, each `(body: unknown) => boolean`, one per envelope schema (`Envelope_Install_`, `Envelope_list_StateRecord__`, `Envelope_SearchResult_`, `Envelope_ResolveResult_`, `Envelope_NatalChart_`, `Envelope_PanchangaResult_`, `Envelope_TimingResult_`, `ErrorBody`)
- Fixtures `install, states, search, resolve, chart, timing, panchanga-now, panchanga-day, panchanga-no-sunrise, error-ambiguous, error-invalid-chart, error-unauthorized` (`.json`, each `{status, body}`)

- [ ] **Step 1: Record real responses.** After the user approves it, create the server environment:

```powershell
py -3.12 -m venv .venv; .venv\Scripts\pip install -r requirements-public.txt pytest==9.2.0 httpx2==2.18.0; .venv\Scripts\python scripts\fetch_ephemeris.py
```

(`fetch_ephemeris.py` downloads 32 MB; skip it and copy `data/de440s.bsp` from `F:\Projects\Kundali\Kundali\data\` if it is still there.) Write `scripts/export_app_fixtures.py`: `create_app` with a temporary place database built by `build_places.build(ROOT / "tests/places/fixtures", ...)`, the test client address exempt from limits, requests for birth `1990-04-02 06:30` at 15.4298, 75.6297, `Asia/Kolkata`; search `hosur` in `IN`/`19`; Panchanga on `2026-12-07` with and without `at_time="12:00:00"`; no-sunrise at 78.22, 15.65, `Arctic/Longyearbyen` on `2026-12-21`; ambiguous time `2021-11-07 01:30 America/New_York`. Run it.

- [ ] **Step 2: Write the failing tests**

```ts
it.each(okFixtures)('%s passes its validator', (_name, validate, fixture) =>
  expect(validate(fixture.body)).toBe(true));
it.each(errorFixtures)('%s is a well-formed error', (_name, fixture) =>
  expect(ErrorBody(fixture.body)).toBe(true));
it('accepts fields a newer server added', () => {
  const body = structuredClone(chart.body) as any;
  body.result.added_later = { x: 1 };
  body.result.planets.Sun.added_later = true;
  expect(NatalChart(body)).toBe(true);
});
it('rejects a missing field, a bad house entry and a web page', () => {
  const noSign = structuredClone(chart.body) as any; delete noSign.result.lagna.sign;
  const badHouse = structuredClone(chart.body) as any; badHouse.result.houses['1'] = {};
  expect([NatalChart(noSign), NatalChart(badHouse), NatalChart('<html></html>')]).toEqual([false, false, false]);
});
```

- [ ] **Step 3: Run** `npm test -- validators`. Expected: FAIL, module not found.

- [ ] **Step 4: Write `generate-api.mjs`.** Read `../jyotish_api/public/openapi.v1.json`. Write the types with openapi-typescript. For validators, first delete every `additionalProperties` whose value is exactly `false` (keep the object-valued ones, which type `houses` and the sign tables), then use `Ajv2020` with `{ strict: false, code: { source: true } }` and `ajv/dist/standalone` to emit CommonJS (register the whole document first, because every `$ref` points into `components`). Standalone code is needed because validators must not be compiled on the phone.

- [ ] **Step 5: Run** `npm run generate; npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 6: Add to the CI mobile job**, after `npm ci`: `npm run generate` then `git diff --exit-code src/api/generated`.

- [ ] **Step 7: Commit** `feat(mobile): generated API types and response validators`.

---

### Task 3: API client

**Files:**
- Create: `mobile/src/api/{client.ts,tokenStore.ts,failures.ts}`
- Test: `mobile/src/api/__tests__/{client.test.ts,failures.test.ts}`

**Interfaces — Consumes:** validators, contract types (Task 2). **Produces:**

```ts
type Versions = components['schemas']['Versions'];
type Failure =
  | { kind: 'offline' } | { kind: 'timeout' } | { kind: 'invalid-response' }
  | { kind: 'api'; status: number; code: string; details: Record<string, unknown>; retryAfter?: number };
type ApiResult<T> = { ok: true; data: T; versions: Versions } | { ok: false; failure: Failure };

interface TokenStore { get(): Promise<string | null>; set(token: string): Promise<void> }
const secureTokenStore: TokenStore;            // expo-secure-store

interface ApiClient {
  states(country: string): Promise<ApiResult<StateRecord[]>>;
  searchPlaces(body: SearchRequest): Promise<ApiResult<SearchResult>>;
  locate(latitude: number, longitude: number): Promise<ApiResult<LocatedRecord>>;  // POST /v1/place/resolve
  chart(body: ChartRequest): Promise<ApiResult<NatalChart>>;
  timing(body: TimingRequest): Promise<ApiResult<TimingResult>>;
  panchanga(body: PanchangaRequest): Promise<ApiResult<PanchangaResult>>;
}
createApiClient(deps: { baseUrl: string; appVersion: string; fetch: typeof fetch; tokens: TokenStore;
  timeoutMs?: number /* 10000 */; onVersions?(v: Versions): void; onUpdateRequired?(): void }): ApiClient;
messageFor(failure: Failure): string;          // text from copy.ts
```

- [ ] **Step 1: Write the failing tests** with a fake `fetch` that answers from the Task 2 fixtures and records calls:

| Test | Assert |
|---|---|
| first call with no token | `/v1/install` is called, then the request carries `Authorization: Bearer <token>` and `X-App-Version: 0.1.0` |
| 401 then 200 | one new `/v1/install`, request replayed, `ok: true` |
| 401 always | exactly two attempts at the route, `code: 'UNAUTHORIZED'` |
| three different requests get 401 together | exactly one new `/v1/install` |
| 500 then 200; network error then 200; timeout then 200 | `ok: true`, two attempts |
| 503 twice | failure, two attempts |
| 429 with `Retry-After: 7`; 400 | one attempt; `retryAfter === 7` |
| two identical requests at once | one `fetch`, both get the result |
| status 200 with an HTML body | `kind: 'invalid-response'` |
| 426 | `onUpdateRequired` called once |
| success | `onVersions` receives the envelope's `versions` |

```ts
expect(messageFor({ kind: 'api', status: 429, code: 'RATE_LIMITED', details: {}, retryAfter: 7 }))
  .toBe('Service busy, try again in 7 seconds.');
expect(messageFor({ kind: 'offline' })).toBe(copy.offline);
expect(messageFor({ kind: 'api', status: 500, code: 'INTERNAL', details: {} })).toBe(copy.serviceDown);
```

- [ ] **Step 2: Run** `npm test -- api`. Expected: FAIL.

- [ ] **Step 3: Implement.** Timeout with `AbortController`. One retry for offline, timeout and status 500 and above; none for other statuses. De-duplicate by `method + path + body` while in flight. Share one in-flight install promise. `BUSY` and `RATE_LIMITED` both use `copy.serviceBusy`; `UPDATE_REQUIRED` uses `copy.updateRequired`; any other code uses `copy.serviceDown` (screens handle the birth-input codes themselves).

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): API client with token, retry and validation`.

---

### Task 4: Store on the phone

**Files:**
- Create: `mobile/src/store/{db.ts,expoDb.ts,migrations.ts,store.ts}`, `mobile/src/store/__tests__/nodeDb.ts`
- Test: `mobile/src/store/__tests__/store.test.ts`

**Interfaces — Produces:**

```ts
interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: unknown[]): Promise<void>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  transaction(work: (tx: Db) => Promise<void>): Promise<void>;
}
interface ConfirmedPlace { name: string; latitude: number; longitude: number; elevationM: number | null; timezone: string }
interface Profile { id: string; name: string; dob: string; tob: string; place: ConfirmedPlace; utcOffsetMinutes: number | null; createdAt: string }
interface Saved<T> { value: T; versions: Versions; savedAt: string }

migrate(db: Db): Promise<void>;          // PRAGMA user_version = 1
createStore(db: Db): Store;
// Store:
listProfiles(): Promise<Profile[]>;                    // oldest first
getProfile(id: string): Promise<Profile | null>;
saveProfile(profile: Profile, chart: NatalChart, versions: Versions): Promise<void>;  // insert or replace, one transaction
deleteProfile(id: string): Promise<void>;
getDefaultProfileId(): Promise<string | null>;
setDefaultProfile(id: string): Promise<void>;
getChart(profileId: string): Promise<Saved<NatalChart> | null>;
putResult<T>(key: string, value: T, versions: Versions, profileId?: string): Promise<void>;
getResult<T>(key: string): Promise<Saved<T> | null>;
latestResult<T>(prefix: string): Promise<Saved<T> | null>;
getMeta(key: string): Promise<string | null>;
setMeta(key: string, value: string): Promise<void>;
```

Tables: `profiles` (one column per field, place fields flattened), `results (key TEXT PRIMARY KEY, profile_id TEXT, json TEXT, versions TEXT, saved_at TEXT)`, `meta (key TEXT PRIMARY KEY, value TEXT)`. The chart is the result with key `chart:<profileId>`.

- [ ] **Step 1: Write `nodeDb.ts`**, a `Db` over an in-memory database from `process.getBuiltinModule('node:sqlite')`, so the real SQL is tested (this call avoids Jest's module resolver).

- [ ] **Step 2: Write the failing tests:** `migrate` twice is harmless; the first saved profile becomes the default and a second does not change it; deleting the default makes the oldest remaining one the default, deleting the last leaves `null`; deleting a profile removes its chart and cached results; saving an edited profile replaces the chart and removes its other cached results; a save that fails part way (a chart containing a `BigInt`) leaves no profile; names in Kannada and Devanagari round-trip unchanged.

- [ ] **Step 3: Run** `npm test -- store`. Expected: FAIL.

- [ ] **Step 4: Implement.** `expoDb.ts` wraps `expo-sqlite` (`grahaganita.db` in the default documents folder, which the phone backs up; D25); use its exclusive transaction call.

- [ ] **Step 5: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 6: Commit** `feat(mobile): profiles and results stored on the device`.

---

### Task 5: Birth input and chart rules

**Files:**
- Create: `mobile/src/domain/{birth.ts,time.ts,charts.ts}`
- Modify: `mobile/jest.config.js`
- Test: `mobile/src/domain/__tests__/{birth.test.ts,time.test.ts,charts.test.ts}`

**Interfaces — Consumes:** `ApiClient`, `Store`, `Profile`, `ConfirmedPlace`. **Produces:**

```ts
toDobText(picked: Date): string;                 // from local year, month, day
toTobText(picked: Date): string;                 // from local hour, minute
timePickerValue(tob: string): Date;              // on 2000-01-01, never a clock-change day
birthDateProblem(dob: string, today: string): 'too-early' | 'future' | null;
describeDob(dob: string): string;
describeTime(tob: string): string;
formatOffset(minutes: number): string;
nowInZone(timezone: string, now: Date): { date: string; time: string; seconds: string };  // seconds = 'HH:MM:SS'

interface BirthDraft { name: string; dob: string; tob: string; place: ConfirmedPlace; utcOffsetMinutes: number | null }
type Preview =
  | { kind: 'ready'; chart: NatalChart; versions: Versions; offsetMinutes: number }
  | { kind: 'ambiguous'; beforeMinutes: number; afterMinutes: number }
  | { kind: 'nonexistent' }
  | { kind: 'failed'; failure: Failure };
previewChart(api: ApiClient, draft: BirthDraft): Promise<Preview>;
isStale(saved: Versions, current: Versions): boolean;       // any of the four differs
chartDiffers(a: NatalChart, b: NatalChart): boolean;
refreshChart(api: ApiClient, store: Store, profile: Profile): Promise<{ kind: 'updated'; changed: boolean } | { kind: 'kept'; failure: Failure }>;
withSavedChart<T>(api: ApiClient, store: Store, profile: Profile, call: (chart: NatalChart) => Promise<ApiResult<T>>): Promise<ApiResult<T>>;
```

- [ ] **Step 1: Set `process.env.TZ = 'Asia/Kolkata'`** at the top of `jest.config.js`, so date tests run east of UTC.

- [ ] **Step 2: Write the failing tests**

```ts
it('keeps the picked calendar date and clock time', () => {
  const picked = new Date(1990, 3, 2, 0, 15);
  expect([toDobText(picked), toTobText(picked)]).toEqual(['1990-04-02', '00:15']);
  expect(toTobText(timePickerValue('02:30'))).toBe('02:30');
});
it.each([['00:00', '12:00 midnight'], ['12:00', '12:00 noon'], ['00:30', '12:30 AM'], ['18:25', '6:25 PM']])(
  '%s reads %s', (tob, text) => expect(describeTime(tob)).toBe(text));
expect(describeDob('1990-04-02')).toBe('2 April 1990');
expect([formatOffset(330), formatOffset(-240), formatOffset(0)]).toEqual(['UTC+5:30', 'UTC-4:00', 'UTC+0:00']);
expect(birthDateProblem('1899-12-31', '2026-12-07')).toBe('too-early');
expect(birthDateProblem('2026-12-08', '2026-12-07')).toBe('future');
expect(birthDateProblem('2026-12-07', '2026-12-07')).toBeNull();
expect(nowInZone('Asia/Kolkata', new Date('2026-12-06T18:30:05Z')))
  .toEqual({ date: '2026-12-07', time: '00:00', seconds: '00:00:05' });
expect(nowInZone('America/New_York', new Date('2026-12-07T03:00:00Z')).date).toBe('2026-12-06');
```

Chart tests with a fake `ApiClient`:

| Test | Assert |
|---|---|
| `previewChart` request | body has the draft's exact `dob`, `tob`, coordinates, `timezone`, `elevation_m: null` when unknown, `place_name` cut to 200 characters |
| server says `AMBIGUOUS_TIME` with `offsets_minutes: [-300, -240]` | `{kind:'ambiguous', beforeMinutes:-240, afterMinutes:-300}` (before the change is the larger offset) |
| `NONEXISTENT_TIME` | `{kind:'nonexistent'}` |
| success | `offsetMinutes` equals `metadata.utc_offset_minutes` |
| `refreshChart`, planet moved sign | `changed: true`, new chart stored |
| `refreshChart`, only `ayanamsa.value_deg` differs | `changed: false`, new chart stored |
| `refreshChart` while offline | old chart still stored |
| `withSavedChart`, first answer `INVALID_CHART` | chart rebuilt and stored, call repeated once with the new chart, success returned |
| `withSavedChart`, `INVALID_CHART` both times | the call ran twice only; failure returned; profile still there |

- [ ] **Step 3: Run** `npm test -- domain`. Expected: FAIL.

- [ ] **Step 4: Implement.** Never use `toISOString` for birth input. `nowInZone` uses `Intl.DateTimeFormat(...).formatToParts` with `hourCycle: 'h23'`, and maps an hour of `24` to `00`. `chartDiffers` compares `metadata.utc_datetime`, lagna sign, nakshatra and pada, and each planet's sign, house, nakshatra, pada, `is_retrograde` and `is_combust`.

- [ ] **Step 5: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 6: Commit** `feat(mobile): birth input and saved chart rules`.

---

### Task 6: Place picker

**Files:**
- Create: `mobile/scripts/generate-countries.mjs`, `mobile/src/places/{countries.json,usePlaceSearch.ts,PlacePicker.tsx,ChoiceList.tsx,toPlace.ts}`
- Test: `mobile/src/places/__tests__/{countries.test.ts,usePlaceSearch.test.ts,PlacePicker.test.tsx}`

**Interfaces — Consumes:** `ApiClient`, `ConfirmedPlace`. **Produces:**

```ts
usePlaceSearch(api: ApiClient, country: string, state: string | null): {
  query: string; setQuery(text: string): void;
  district: string | null; setDistrict(name: string | null): void;
  candidates: CandidateRecord[]; total: number; loadMore(): void;
  status: 'idle' | 'searching' | 'done' | 'failed'; failure: Failure | null;
};
toPlace(candidate: CandidateRecord): ConfirmedPlace;
<PlacePicker api={ApiClient} onPick={(place: ConfirmedPlace) => void} />
```

- [ ] **Step 1: Write the failing tests** (Jest fake timers):

```ts
const first = countries[0];
expect(first).toEqual({ code: 'IN', name: 'India' });
expect(new Set(countries.map(c => c.name)).size).toBe(countries.length);
expect(countries.map(c => c.code)).toEqual(expect.arrayContaining(['US', 'GB', 'AE', 'MM']));
expect(toPlace({ ...candidate, elevation_assumed: true }).elevationM).toBeNull();
expect(toPlace(candidate).name).toBe('Hubli, Dharwad, Karnataka, India');
```

| Test | Assert |
|---|---|
| 2 characters typed | no request |
| `hub`, `hubl`, `hubli` typed within 300 ms | one request, for `hubli` |
| answer for the older query arrives after the newer one | newer candidates stay |
| district chosen | request has `district` and `offset: 0` |
| `loadMore` | request has `offset: 20`, candidates are appended |
| zero results | `copy.placeNotFound` is shown |
| Kannada text typed | sent unchanged |
| Advanced: latitude `15.43`, longitude `75.63` | `locate` called; `onPick` gets name `15.4300, 75.6300` and the server's timezone |
| Advanced: latitude `95` | not sent; field marked invalid |

- [ ] **Step 2: Run** `npm test -- places`. Expected: FAIL.

- [ ] **Step 3: Implement.** `toPlace` joins name, district, state and the country's name from `countries.json` (the server sends only the code), skipping empty parts. `generate-countries.mjs` uses Node's `Intl.DisplayNames(['en'], {type:'region'})` over `AA`..`ZZ`, keeps a code when it has a name and `new Intl.Locale('und-' + code).region === code`, drops `EU EZ UN ZZ XA XB`, sorts by name with India first, and writes `countries.json` (committed). The picker is: country, then state (from `api.states`, optional), then the town field with `copy.placeHint`. Each row shows name, district, state and "N km from X" when `near` is set. District chips come from the loaded rows. "Advanced" opens the coordinate fields. Rows are at least 44 points high.

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): country, state and town picker`.

---

### Task 7: Profiles screens

**Files:**
- Create: `mobile/src/services.tsx`, `mobile/src/screens/{ProfilesScreen,ProfileFormScreen}.tsx`, `mobile/src/ui/{ConfirmCard,ProfileSwitcher,PrivacyNotice}.tsx`, routes `src/app/profile/new.tsx`, `src/app/profile/[id].tsx`
- Test: `mobile/src/screens/__tests__/{ProfileForm.test.tsx,Profiles.test.tsx}`

**Interfaces — Consumes:** Tasks 3 to 6. **Produces:**

```ts
<ServicesProvider value={{ api, store }}>                       // tests pass fakes
useServices(): { api: ApiClient; store: Store };
useSelectedProfile(): { profiles: Profile[]; selected: Profile | null; select(id: string): void; reload(): Promise<void> };
<ProfileSwitcher />                                            // name of `selected`, tap to change for this session only
<PrivacyNotice onAccept={() => void} />                        // sets meta 'privacy_seen' = '1'
```

- [ ] **Step 1: Write the failing tests:**

| Test | Assert |
|---|---|
| missing name, date, time or place | Continue is disabled; `copy.exactTimeNeeded` is visible |
| `privacy_seen` unset | the notice is shown and no request is made until it is accepted |
| valid draft | confirm card shows `2 April 1990`, `6:30 AM`, the place name, `Asia/Kolkata`, `UTC+5:30` |
| ambiguous preview | two buttons, `Before the clock change (UTC-4:00)` and `After the clock change (UTC-5:00)`; choosing one repeats the preview with that offset |
| nonexistent preview | explains that the clocks skipped that time; asks for a new one |
| Advanced offset `291` | sent as `utc_offset_minutes: 291` and saved in the profile |
| Save pressed twice quickly | one profile in the store |
| first ever save | `copy.firstSave` is shown once |
| edit and save | same profile id, chart replaced |
| delete | asks for confirmation first, then removes |
| "Make default" | default changes; switching in `ProfileSwitcher` does not change the default |
| preview fails offline | `copy.offline`, form values kept |

- [ ] **Step 2: Run** `npm test -- screens`. Expected: FAIL.

- [ ] **Step 3: Implement.** The date picker has `minimumDate` 1 January 1900 and `maximumDate` today. Flow: form, `previewChart`, confirm card, `store.saveProfile`. Name is at most 60 characters. Ids come from `expo-crypto` `randomUUID`. The Profiles tab lists profiles with the default marked "Default".

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): add, edit and delete profiles`.

---

### Task 8: Chart screen, birth chart

**Files:**
- Create: `mobile/src/charts/{model.ts,geometry.ts,NorthIndianChart.tsx,SouthIndianChart.tsx,HouseSheet.tsx,PlanetTable.tsx,AbbreviationKey.tsx}`, `mobile/src/screens/ChartScreen.tsx`
- Test: `mobile/src/charts/__tests__/{model.test.ts,geometry.test.ts,ChartScreen.test.tsx}`

**Interfaces — Consumes:** `NatalChart`, `useSelectedProfile`, `store.getChart`. **Produces:**

```ts
interface Graha { name: string; abbr: 'Su'|'Mo'|'Ma'|'Me'|'Ju'|'Ve'|'Sa'|'Ra'|'Ke'; retrograde: boolean }
interface ChartModel { lagnaSign: number; houses: { house: number; sign: number; grahas: Graha[] }[] }  // 12, house order
chartModel(chart: NatalChart, division: 'd1' | 'd9'): ChartModel;   // 'd9' is added in Task 9
type Point = [number, number];                                     // unit square
NORTH_HOUSES: Record<number, Point[]>;
SOUTH_CELLS: Record<number, { col: number; row: number }>;          // sign number to cell in a 4 by 4 grid
cellLabels(grahas: Graha[]): string[];
// both charts: { model: ChartModel; size: number; onPressHouse(house: number): void }
```

North Indian polygons (house 1 at top centre, anticlockwise). With `T=[.5,0] R=[1,.5] B=[.5,1] L=[0,.5] O=[.5,.5] a=[.25,.25] b=[.75,.25] c=[.75,.75] d=[.25,.75]` and corners `NW=[0,0] NE=[1,0] SE=[1,1] SW=[0,1]`:
1 `T b O a`, 2 `NW T a`, 3 `NW a L`, 4 `L a O d`, 5 `L d SW`, 6 `d B SW`, 7 `O c B d`, 8 `B c SE`, 9 `c R SE`, 10 `b R c O`, 11 `NE R b`, 12 `T NE b`.

South Indian cells as `(col,row)` by sign number: 12 `(0,0)`, 1 `(1,0)`, 2 `(2,0)`, 3 `(3,0)`, 4 `(3,1)`, 5 `(3,2)`, 6 `(3,3)`, 7 `(2,3)`, 8 `(1,3)`, 9 `(0,3)`, 10 `(0,2)`, 11 `(0,1)`.

- [ ] **Step 1: Write the failing tests**

```ts
const model = chartModel(fixtureChart, 'd1');
expect(model.houses[0].sign).toBe(fixtureChart.lagna.sign_number);
expect(model.houses.flatMap(h => h.grahas).map(g => g.name).sort()).toEqual([...PLANETS].sort());
expect(sum(Object.values(NORTH_HOUSES).map(shoelaceArea))).toBeCloseTo(1, 6);   // no gaps or overlaps
expect(new Set(Object.values(SOUTH_CELLS).map(c => `${c.col},${c.row}`)).size).toBe(12);
expect(Object.values(SOUTH_CELLS).some(c => [1, 2].includes(c.col) && [1, 2].includes(c.row))).toBe(false);
expect(cellLabels(nineGrahas)).toEqual(['Su', 'Mo', 'Ma', '+6']);
expect(cellLabels([{ name: 'Saturn', abbr: 'Sa', retrograde: true }])).toEqual(['Sa(R)']);
```

Screen tests: pressing house 1 lists every graha in it by full name; each house has a pressable of at least 44 by 44 at chart size 320 with an accessibility label such as `House 1, Aries, Sun, Mercury`; the style switch changes the chart and is remembered (`meta 'chart_style'`, default `north`); the planet table lists nine planets with sign, degree, nakshatra, pada, house, and marks retrograde and combust in words; with an `api` that always fails, the saved chart still renders; with no profile, an "Add a profile" button is shown.

- [ ] **Step 2: Run** `npm test -- charts`. Expected: FAIL.

- [ ] **Step 3: Implement.** Draw lines and labels with `react-native-svg`; put the tap targets as `Pressable` views positioned over each region's centre, so they are accessible and testable. `cellLabels` shows up to 4 grahas, otherwise the first 3 and `+n`. North cells show the sign number; South cells mark the lagna cell "As".

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): North and South Indian birth charts`.

---

### Task 9: Navamsha, Ashtakavarga and chart notices

**Files:**
- Create: `mobile/src/charts/{AshtakavargaTable.tsx,exactTime.ts}`, `mobile/src/ui/UpdateBanner.tsx`
- Modify: `mobile/src/charts/model.ts`, `mobile/src/screens/ChartScreen.tsx`, `mobile/src/services.tsx`
- Test: `mobile/src/charts/__tests__/{model.test.ts,exactTime.test.ts,ChartScreen.test.tsx}`

**Interfaces — Consumes:** `refreshChart`, `isStale`, `onVersions`, `onUpdateRequired`. **Produces:** `exactTimeMatters(chart: NatalChart, division: 'd1' | 'd9'): boolean`; `<UpdateBanner />`.

- [ ] **Step 1: Write the failing tests**

```ts
const d9 = chartModel(fixtureChart, 'd9');
expect(d9.lagnaSign).toBe(signNumber(fixtureChart.navamsha_d9.lagna.d9_sign));
expect(d9.houses.find(h => h.grahas.some(g => g.name === 'Moon'))!.sign)
  .toBe(signNumber(fixtureChart.navamsha_d9.planets.Moon.d9_sign));
it.each([[0.9, 'd1', true], [29.1, 'd1', true], [15, 'd1', false], [3.0, 'd9', true], [1.7, 'd9', false]] as const)(
  'lagna at %s in %s', (degree, division, expected) =>
    expect(exactTimeMatters(withLagnaDegree(fixtureChart, degree), division)).toBe(expected));
```

Screen tests: a tab switch shows Chart, Navamsha, Ashtakavarga; Ashtakavarga shows twelve sign totals, the total 337 and the benchmark, and one row per planet; `copy.timeNote` shows only when `exactTimeMatters`; a saved chart with older versions is refreshed in the background and `copy.chartChanged` appears only if it differs; if that refresh fails, the old chart stays with "Calculated on <date>"; after `onUpdateRequired`, `copy.updateRequired` shows and the saved chart is still visible.

- [ ] **Step 2: Run** `npm test -- charts`. Expected: FAIL.

- [ ] **Step 3: Implement.** In D9, a graha's house is `((d9 sign − d9 lagna sign + 12) % 12) + 1`. The thresholds are 1° from a sign edge (d1) and 0.5° from a multiple of 10/3° (d9). `services.tsx` stores the latest `versions` in `meta 'versions'`; the Chart screen calls `refreshChart` once per profile when `isStale`.

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): navamsha, ashtakavarga and chart notices`.

---

### Task 10: Today logic

**Files:**
- Create: `mobile/src/domain/{today.ts,observer.ts}`
- Test: `mobile/src/domain/__tests__/{today.test.ts,observer.test.ts}`

**Interfaces — Consumes:** `ApiClient`, `Store`, `nowInZone`. **Produces:**

```ts
interface Observer { latitude: number; longitude: number; elevationM: number | null; timezone: string; label: string }
observerFromDevice(api: ApiClient, position: { latitude: number; longitude: number }): Promise<Observer | Failure>;
observerFromPlace(place: ConfirmedPlace): Observer;
wallClock(iso: string): { date: string; time: string };             // read from the text, no timezone maths
windowStatus(window: { start: string; end: string }, now: Date): 'upcoming' | 'active' | 'elapsed';
type TodayView =
  | { kind: 'live'; day: DailyPanchanga; now: Instant | null; coming: DailyPanchanga | null }
  | { kind: 'no-sunrise'; date: string }
  | { kind: 'cached'; day: DailyPanchanga; savedAt: string; current: boolean; failure: Failure }
  | { kind: 'failed'; failure: Failure };
loadToday(api: ApiClient, store: Store, observer: Observer, now: Date): Promise<TodayView>;
nextChange(view: TodayView, now: Date): Date | null;                 // next window start or end, or next sunrise
```

- [ ] **Step 1: Write the failing tests** (observer `Asia/Kolkata`, fixtures from Task 2):

```ts
expect(wallClock('2026-12-07T06:39:12.250+05:30')).toEqual({ date: '2026-12-07', time: '06:39' });
const w = { start: '2026-12-07T08:00:00+05:30', end: '2026-12-07T09:30:00+05:30' };
expect(windowStatus(w, new Date('2026-12-07T07:59:59+05:30'))).toBe('upcoming');
expect(windowStatus(w, new Date('2026-12-07T08:00:00+05:30'))).toBe('active');
expect(windowStatus(w, new Date('2026-12-07T09:30:00+05:30'))).toBe('elapsed');
expect(await observerFromDevice(api, { latitude: 15.42987, longitude: 75.62971 }))
  .toMatchObject({ latitude: 15.43, longitude: 75.63, timezone: 'Asia/Kolkata' });
```

| `loadToday` test | Assert |
|---|---|
| after sunrise | one request with today's `date` and `at_time` `HH:MM:SS`; `coming` is null |
| before sunrise (server returns yesterday's solar day) | a second request with today's date and no `at_time`; `coming` set |
| stored result | has no `instant` |
| offline, `now` before the cached `sunrise_next` | `cached`, `current: true` |
| offline, `now` at or after `sunrise_next` | `cached`, `current: false` |
| offline, other observer, nothing cached | `failed` |
| `reason_code: 'NO_SUNRISE'` | `no-sunrise` |

- [ ] **Step 2: Run** `npm test -- today observer`. Expected: FAIL.

- [ ] **Step 3: Implement.** Cache key `panchanga:<lat>,<lon>,<timezone>:<solar day date>`, where the solar day date is `wallClock(solar_day.sunrise).date`. Strip `instant` before storing (S6). `nextChange` returns the earliest of the window starts and ends and `sunrise_next` that is after `now`.

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): solar day, windows and offline rules for Today`.

---

### Task 11: Today screen and first launch

**Files:**
- Create: `mobile/src/screens/TodayScreen.tsx`, `mobile/src/ui/{LocationGate,DashaCard,PanchangaCard,WindowList}.tsx`
- Modify: `mobile/app.json`
- Test: `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces — Consumes:** `loadToday`, `nextChange`, `observerFromDevice`, `PlacePicker`, `PrivacyNotice`, `withSavedChart`, `nowInZone`, `ProfileSwitcher`. Device location is injected as `locationPort: { request(): Promise<'granted' | 'denied'>; current(): Promise<{ latitude: number; longitude: number }> }`.

- [ ] **Step 1: Write the failing tests** (fake timers):

| Test | Assert |
|---|---|
| first launch | `copy.appName`, `copy.tagline`, `copy.privacyNotice` and `copy.locationWhy` shown; no permission request and no API call yet |
| "Use my location" | permission asked, then Panchanga shown for the rounded position |
| permission denied, or "Choose a place" | `PlacePicker` shown; picked place is remembered (`meta 'observer'`) |
| live view | tithi, nakshatra, yoga, karana labelled "at sunrise"; instant tithi and karana labelled "now" |
| inside Rahu Kaalam | banner "Rahu Kaalam now, until h:mm" |
| after Rahu Kaalam | banner gone; the window is marked "Ended" |
| before sunrise | leads with the coming day and `copy.beforeSunrise` |
| clock passes `sunrise_next` with the screen open | reloads |
| app returns to the foreground | reloads |
| offline with an expired day | shows its date; nothing is marked active; no "now" values; Retry button |
| offline on first launch, nothing saved | `copy.offline` and a Retry button |
| no sunrise | `copy.noSunrise`, no windows |
| no profile | panchanga shown, plus "Add your birth details" |
| with a profile | dasha card with the profile name, the dasha string, and "Calculated in <birth timezone>"; the panchanga says which place it is for |
| timing request | `target_date` and `target_time` are now in the **birth** timezone |
| timing fails offline | last saved dasha with its date |

- [ ] **Step 2: Run** `npm test -- Today`. Expected: FAIL.

- [ ] **Step 3: Implement.** Reload on `AppState` becoming `active` and with a timer set to `nextChange`. Cache timing under `timing:<profileId>:<date>` with the profile id; read it back with `latestResult('timing:<profileId>:')`. In `app.json` configure the `expo-location` plugin with `copy.locationWhy` as the iOS reason, request low accuracy, and block `android.permission.ACCESS_FINE_LOCATION` under `android.blockedPermissions`.

- [ ] **Step 4: Run** `npm test; npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit** `feat(mobile): Today screen and first launch`.

---

### Task 12: Check against the real server and a real phone

**Files:**
- Create: `mobile/src/api/__tests__/live.test.ts`, `mobile/.maestro/add-profile.yaml`, `mobile/README.md`
- Modify: `docs/mobile-app-design.md` (status line only)

**Interfaces — Consumes:** everything above.

- [ ] **Step 1: Write `live.test.ts`** (`@jest-environment node`), skipped unless `JYOTISH_SMOKE_URL` is set. With `createApiClient` and an in-memory token store it runs states, search `hubli`, locate, chart, timing with that chart, and Panchanga, and expects `ok: true` from each.

- [ ] **Step 2: Start the server** (after the user approves copying `places.sqlite`):

```powershell
$env:JYOTISH_TOKEN_SECRET = -join ((48..57 + 97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ }); .venv\Scripts\python -m uvicorn --factory jyotish_api.public.app:from_env --host 0.0.0.0 --port 8800
```

Windows will ask whether to let other devices reach it. The user answers that prompt; allow private networks only.

- [ ] **Step 3: Run the live test.**

```powershell
cd mobile; $env:JYOTISH_SMOKE_URL = "http://127.0.0.1:8800"; npm test -- live
```

Expected: PASS, not skipped.

- [ ] **Step 4: Run on the phone.** Put `EXPO_PUBLIC_API_URL=http://<this PC's address>:8800` in `mobile/.env.local` (add to `.gitignore`), then `npx expo start` and open it in Expo Go. Check with the user and record each result in `mobile/README.md`:
  1. Today loads with location allowed, and with it denied.
  2. Add a profile with a real birth place; the chart matches what the user expects.
  3. Aeroplane mode: the saved chart opens; Today shows its dated copy.
  4. Dark mode, and the largest system text size: nothing is cut off on Chart or Today.
  5. Screen reader (TalkBack or VoiceOver) can reach each chart house.
  6. The date and time on the confirm card match what was picked, and Today's clock times match the phone's.

- [ ] **Step 5: Write the Maestro flow** for add-profile (name, date, time, place, confirm, chart visible). Run it only if the user wants Maestro and Java installed and has an installable build; otherwise write "not run" in the README.

- [ ] **Step 6: Write `mobile/README.md`** (how to run server and app, the `generate` script, what is and is not in this stage). Change the design's status line to "Stage 0 done; Stage 1 built, internal testing".

- [ ] **Step 7: Run the whole set**: `npm test; npm run typecheck` in `mobile/`, and `.venv\Scripts\python -m pytest -q tests/public tests/places` at the root. Expected: PASS.

- [ ] **Step 8: Commit** `test(mobile): live server check and run notes`.
