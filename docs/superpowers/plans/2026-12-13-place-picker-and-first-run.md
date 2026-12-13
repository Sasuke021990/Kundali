# Place Picker and First Run Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Choose a birth place by four dropdowns with no typing, mark one profile as your own, and open the profile form on first run instead of a tab that cannot answer.

**Architecture:** Two additive GET routes list a state's districts and a district's towns, so the app can offer a town list without a search term; the existing search route and its minimum query length are untouched. `PlacePicker` becomes Country → State → District → Town, each a `ChoiceList`. The store's default-profile flag is reworded as "own" with no schema change. A redirect in the tabs layout sends a reader with nothing saved to the form.

**Tech Stack:** FastAPI + Pydantic v2, SQLite (`data/places.sqlite`), Expo Router, React Native, Ajv standalone validators generated from the committed OpenAPI schema.

**Spec:** `docs/mobile-app-design.md` — D7 (place search), D13 (confirmed place), U5 (data lives on the phone). **This plan has no spec section of its own:** it implements observations from a device test on 2026-12-13 and three decisions taken then. Where the design is silent, those decisions are the authority:

1. Choosing a town is Country → State → District → Town, all dropdowns, no typing.
2. "Own" is the existing default-profile flag reworded, not a second field — so exactly one profile is yours by construction.
3. First run with nothing saved opens the profile form; the tabs keep their own empty sentences for the case where every profile is later deleted.

## Global Constraints

- All user-facing text in `mobile/src/copy.ts` or a sibling under `mobile/src/copy/`. Whole sentences with `{placeholders}`; never fragments joined at runtime.
- No `console.` anywhere in `mobile/src` outside tests: birth details, coordinates and place text are never logged.
- 44-point minimum tap targets (`MIN_TAP`); dark mode and the largest system text size must hold.
- Contract changes are additive within `/v1` (C7). These two routes are new, so no app build is refused and `JYOTISH_MIN_APP_VERSION` does not move.
- `MIN_SEARCH_LENGTH` on `/v1/places/search` stays as it is: it stops a caller scanning the table by name, and the new routes are scoped to one district rather than replacing it.
- The generated client, validators and fixtures are regenerated, never hand-edited.

## Review Focus

1. **A district with more towns than one page.** Hassan holds 2,431 and the search page size is 20. A town list that silently shows its first page is a picker that cannot reach most of a large district — the list must either page or state its own limit.
2. **A state whose places carry no district.** 36,842 rows hold `''` for `district` — Iran, Syria, Somalia, Ethiopia, Yemen and Libya among them. The district step must not become a dead end that hides every town in such a state.
3. **A country with no states at all.** 19 countries have places but no row in `states`: Aruba, Saint Barthélemy, the Cocos Islands, Curaçao, Christmas Island, Western Sahara, the Falklands and Gibraltar among them. Country → State must fall through rather than strand the reader.
4. **The last profile deleted.** The first-run redirect fires on an empty list; deleting the only profile must not trap a reader in a form they cannot leave.
5. **A saved profile whose place predates this change.** Profiles store a confirmed place, not the picker's path to it. Editing one must open without a district or state that the new dropdowns can no longer resolve.

---

### Task 1: The server lists districts and towns

**Files:**
- Modify: `jyotish_api/public/places.py` (add `districts` and `towns` beside `states`, line 109)
- Modify: `jyotish_api/public/routes_places.py` (two routes beside `/places/states`, line 116)
- Modify: `scripts/build_places.py` (the index the two routes need)
- Test: `tests/public/test_places_routes.py`, `tests/places/test_places_store.py`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `GET /v1/places/districts?country=IN&state=19` → `Envelope[list[str]]`, district names sorted, `''` omitted. `GET /v1/places/towns?country=IN&state=19&district=Gadag&offset=0` → `Envelope[SearchResult]`, reusing `CandidateRecord` and `total` so the app's existing candidate handling is unchanged.

- [ ] **Step 1: Write the failing store tests**

```python
def test_districts_of_a_state_are_named_once_and_sorted(places):
    found = places.districts("IN", "19")
    assert found == sorted(set(found))
    assert "" not in found

def test_towns_of_a_district_are_listed_without_a_search_term(places):
    towns, total = places.towns("IN", "19", "Gadag", offset=0, limit=20)
    assert total > 0
    assert [t.name for t in towns] == sorted(t.name for t in towns)

def test_towns_page_past_the_first_twenty(places):
    first, total = places.towns("IN", "19", "Gadag", offset=0, limit=20)
    second, _ = places.towns("IN", "19", "Gadag", offset=20, limit=20)
    assert {t.id for t in first}.isdisjoint({t.id for t in second})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `.venv/Scripts/python -m pytest tests/places/test_places_store.py -k "districts or towns" -v`
Expected: FAIL, `AttributeError: 'Places' object has no attribute 'districts'`

- [ ] **Step 3: Add `districts(country, state) -> list[str]` and `towns(country, state, district, offset, limit) -> tuple[list[Candidate], int]` to `places.py`**

`towns` builds the same `Candidate` rows `search` does, so factor the row-to-`Candidate` mapping rather than repeating it. Order by name. `districts` omits `''`.

- [ ] **Step 4: Add the index `places_by_district` on `(country, state, district, name)` in `build_places.py`**

Without it the town listing is `SCAN places` over 779,460 rows plus a temp B-tree for the sort — confirmed by `EXPLAIN QUERY PLAN` on the built database.

- [ ] **Step 5: State in the module docstring that an already-built database needs the index once**

`CREATE INDEX IF NOT EXISTS places_by_district ON places (country, state, district, name);` — seconds on an existing file, and the next full build carries it anyway.

- [ ] **Step 6: Write the failing route tests**

```python
def test_the_districts_of_a_state_are_served(client_installed):
    answer = client_installed.get("/v1/places/districts?country=IN&state=19")
    assert answer.status_code == 200
    assert "Gadag" in answer.json()["result"]

def test_a_district_serves_its_towns_without_a_query(client_installed):
    answer = client_installed.get("/v1/places/towns?country=IN&state=19&district=Gadag")
    assert answer.status_code == 200
    assert answer.json()["result"]["total"] > 0

def test_a_town_listing_still_refuses_an_unknown_country(client_installed):
    assert client_installed.get("/v1/places/towns?country=XX&state=1&district=A").status_code == 200
    assert client_installed.get("/v1/places/towns?country=iN&state=1&district=A").status_code == 422
```

- [ ] **Step 7: Run them and watch them fail**

Run: `.venv/Scripts/python -m pytest tests/public/test_places_routes.py -k "districts or towns" -v`
Expected: FAIL with 404

- [ ] **Step 8: Add both routes to `routes_places.py`**

`districts` takes `country` and `state` as `Query` with the same patterns `states` uses. `towns` takes `country`, `state`, `district` and `offset`, and returns `SearchResult`. Both go through `_answer`, as `states` does.

- [ ] **Step 9: Run both test files and the whole Python suite**

Run: `.venv/Scripts/python -m pytest -q --ignore=tests/test_mcp.py`
Expected: PASS, with only the two known machine-local failures (`test_png_chart_still_renders`, `test_the_app_needs_only_what_the_image_installs_and_copies`)

- [ ] **Step 10: Regenerate the contract and the fixtures**

Run: `.venv/Scripts/python scripts/export_openapi.py` then `.venv/Scripts/python scripts/export_app_fixtures.py` then `npm --prefix mobile run generate-api`
Expected: the schema gains both paths; `tests/public/test_schema.py` passes

- [ ] **Step 11: Commit**

```bash
git add jyotish_api scripts tests mobile/src/api/generated jyotish_api/public/openapi.v1.json
git commit -m "feat(api): a state lists its districts, and a district its towns"
```

---

### Task 2: The picker is four dropdowns

**Files:**
- Modify: `mobile/src/api/client.ts` (two methods beside `states`, line 79)
- Modify: `mobile/scripts/generate-api.mjs` (two validators)
- Modify: `mobile/src/places/PlacePicker.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/places/__tests__/PlacePicker.test.tsx`

**Interfaces:**
- Consumes: Task 1's two routes.
- Produces: `districts(country, state)` and `towns(country, state, district, offset)` on `ApiClient`.

- [ ] **Step 1: Write the failing picker test**

```tsx
it('reaches a town by four choices and no typing', async () => {
  await showPicker();
  await choose(copy.placeCountry, 'India');
  await choose(copy.placeState, 'Karnataka');
  await choose(copy.placeDistrict, 'Gadag');
  await choose(copy.placeTown, 'Gadag');
  expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: 'Gadag' }));
  expect(screen.queryByPlaceholderText(copy.placeTown)).toBeNull();
});

it('says how much of a large district it is showing', async () => {
  // Review Focus 1: Hassan holds 2,431 towns and a page is 20.
  await showPicker(withTowns({ total: 2431 }));
  expect(screen.getByText(fill(copy.placeMoreTowns, { shown: 20, total: 2431 }))).toBeTruthy();
});

it('skips the district step in a state whose towns have none', async () => {
  // Review Focus 2: district is '' for some rows outside India.
  await showPicker(withDistricts([]));
  expect(screen.queryByText(copy.placeDistrict)).toBeNull();
});

it('skips the state step in a country that has none', async () => {
  // Review Focus 3: 19 countries have places but no states at all.
  await showPicker(withStates([]));
  expect(screen.queryByText(copy.placeState)).toBeNull();
});

it('opens a saved place for editing without re-deriving its path', async () => {
  // Review Focus 5: a profile stores a confirmed place, not the four choices
  // that reached it. A place saved before this change has no district or
  // state the dropdowns can resolve, and editing must still show the place.
  await showPicker({ chosen: SAVED_PLACE_FROM_SEARCH });
  expect(screen.getByText(SAVED_PLACE_FROM_SEARCH.name)).toBeTruthy();
  expect(screen.queryByText(copy.placeNoTowns)).toBeNull();
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- places/__tests__/PlacePicker`
Expected: FAIL, `copy.placeDistrict` is not a function of the module

- [ ] **Step 3: Add `districts` and `towns` to `ApiClient` and register both validators**

Follow the `states` entry exactly: a `GET` through `send`, `asIs<...>` for the result type.

- [ ] **Step 4: Add the copy**

`placeDistrict`, `placeTown` as a choice label rather than a field placeholder, `placeMoreTowns` as a whole sentence with `{shown}` and `{total}`, and `placeNoTowns`.

- [ ] **Step 5: Rebuild `PlacePicker` as four `ChoiceList`s**

Each step fetches when the one above it is chosen and clears the ones below. A step with no choices is not rendered and does not block the next. The `TextInput`, `usePlaceSearch` and the derived-district list go.

- [ ] **Step 6: Run the picker tests and the whole mobile suite**

Run: `npm --prefix mobile test` and `npm --prefix mobile run typecheck`
Expected: PASS, clean

- [ ] **Step 7: Commit**

```bash
git add mobile/src mobile/scripts
git commit -m "feat(app): a birth place is chosen by country, state, district and town"
```

---

### Task 3: One profile is your own

**Files:**
- Modify: `mobile/src/copy.ts`
- Modify: `mobile/src/screens/ProfilesScreen.tsx`
- Modify: `mobile/src/screens/ProfileFormScreen.tsx`
- Test: `mobile/src/screens/__tests__/Profiles.test.tsx`

**Interfaces:**
- Consumes: nothing. `getDefaultProfileId` and `setDefaultProfile` keep their names — this is wording, not schema. Say so in the commit, so a reader of the diff does not look for a migration.

- [ ] **Step 1: Write the failing test**

```tsx
it('calls the chosen profile your own, and the rest other people', async () => {
  await showProfiles([MINE, THEIRS], MINE.id);
  expect(screen.getByText(copy.profileMine)).toBeTruthy();
  expect(screen.getByText(copy.profileOthers)).toBeTruthy();
});

it('moves "your own" when another profile is chosen', async () => {
  await showProfiles([MINE, THEIRS], MINE.id);
  await fireEvent.press(screen.getByTestId(`make-own-${THEIRS.id}`));
  expect(await store.getDefaultProfileId()).toBe(THEIRS.id);
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- screens/__tests__/Profiles`
Expected: FAIL, no text matching `copy.profileMine`

- [ ] **Step 3: Reword the copy and the list**

`profileMine`, `profileOthers`, `profileMakeOwn`. The list groups the one whose id is the default under the first heading and the rest under the second. Both headings are `accessibilityRole="header"`, as every card title now is.

- [ ] **Step 4: Run the suite**

Run: `npm --prefix mobile test` and `npm --prefix mobile run typecheck`
Expected: PASS, clean

- [ ] **Step 5: Commit**

```bash
git add mobile/src
git commit -m "feat(app): the profile the app opens on is called your own"
```

---

### Task 4: First run opens the form

**Files:**
- Modify: `mobile/src/app/(tabs)/_layout.tsx` or `mobile/src/app/_layout.tsx`
- Test: `mobile/src/screens/__tests__/FirstRun.test.tsx`

**Interfaces:**
- Consumes: Task 3's wording only for the form's own text; no code dependency.

- [ ] **Step 1: Write the failing test**

```tsx
it('opens the profile form when nothing is saved', async () => {
  await renderApp(await freshStore());
  expect(screen.getByText(copy.profileFirstRun)).toBeTruthy();
});

it('opens the tabs when a profile is saved', async () => {
  const store = await freshStore();
  await store.saveProfile(MINE, CHART, VERSIONS);
  await renderApp(store);
  expect(screen.queryByText(copy.profileFirstRun)).toBeNull();
});

it('does not trap a reader who deleted their last profile', async () => {
  // Review Focus 4: the redirect fires on an empty list, which is also the
  // state right after a deletion.
  const store = await freshStore();
  await store.saveProfile(MINE, CHART, VERSIONS);
  await renderApp(store);
  await store.deleteProfile(MINE.id);
  expect(screen.queryByText(copy.profileTrapped)).toBeNull();
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- screens/__tests__/FirstRun`
Expected: FAIL, `copy.profileFirstRun` undefined

- [ ] **Step 3: Redirect on an empty profile list**

A `Redirect` to the form while the list is empty, after the list has loaded — not before, or the first frame redirects every launch. The form says why it opened, in `profileFirstRun`.

- [ ] **Step 4: Run the suite**

Run: `npm --prefix mobile test` and `npm --prefix mobile run typecheck`
Expected: PASS, clean

- [ ] **Step 5: Update `mobile/README.md`**

Its "Not in this stage" line still names Future and Match, which both shipped. Correct it in this commit rather than leaving a reader of the repository misled.

- [ ] **Step 6: Commit**

```bash
git add mobile
git commit -m "feat(app): a first run opens the profile form, not an empty tab"
```
