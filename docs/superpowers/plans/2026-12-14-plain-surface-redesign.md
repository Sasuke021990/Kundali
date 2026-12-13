# Plain Surface Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put a plain sentence on every claim the app makes, with the
traditional term quiet beneath it, and let every verdict card open to the
reasons behind it.

**Architecture:** Two small shared components — `PlainHeading` and
`WhyPanel` — are dropped into cards that keep their own bodies.
`EvidenceList` stops being a card-level import and becomes `WhyPanel`'s row
renderer. The five life areas lift out of `ChartScreen` into their own tab
behind a shared `ChartGate`, Chart flattens to one scroll, and Profiles
leaves the tab bar for the header. No server calls change; every reason is
derived on-device from a payload the card already holds.

**Tech Stack:** Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6
strict, expo-router 58, jest-expo + @testing-library/react-native 14.

**Spec:** `docs/superpowers/specs/2026-12-13-plain-surface-redesign.md`

## Precondition

**PR #16 (`claude/place-picker-cascade`) must be merged into `main` before
this plan starts, and this plan's branch cut from the merged `main`.**

The spec's navigation section rests on `mobile/src/leaveForm.ts` and on the
first-run `Redirect` in `mobile/src/app/(tabs)/_layout.tsx`. Neither is on
`main` as of 2026-12-14 — both are in PR #16, which is open and mergeable.
Task 4 edits that same layout file. Starting before the merge means either
a conflict in `_layout.tsx` or a plan that silently drops the redirect.

Verify before Task 1: `ls mobile/src/leaveForm.ts` returns the file, and
`grep -c Redirect "mobile/src/app/(tabs)/_layout.tsx"` returns 1 or more.
If either fails, stop and report rather than proceeding.

## Global Constraints

- All app code under `mobile/`. No `console.` calls anywhere in
  `mobile/src` outside tests — birth details, coordinates and place text
  are never logged.
- All user-facing text lives in `mobile/src/copy.ts` or a sibling under
  `mobile/src/copy/`. New copy may assemble phrases at runtime only where
  plain English needs it (spec assumption 3); the 25 area lines are whole
  sentences and are not assembled.
- A sentence and a `<Term>` are never joined inside one `<Text>`. They are
  siblings in a `View`.
- No raw error codes on screen. Dates `YYYY-MM-DD`, times `HH:MM`, display
  via `describeDob`.
- 44-point minimum tap targets (`MIN_TAP`). Dark mode and the largest
  system text size must both hold.
- Anti-goal 4, verbatim: "Advice near harm. No sentence about illness,
  death, lifespan, divorce, infertility, or legal and medical decisions.
  Rules that touch those houses describe the placement, never the
  consequence."
- Anti-goal 1: no hidden priority table. 2: no confident prose where rules
  disagree. 3: every sentence traces to one rule. 5: length is not
  information. 6: the app never invents a band label where the server has
  one.
- D26: the Future tab shows no daytime windows.
- The glossary key type is `GlossaryKey` (from `mobile/src/copy/glossary.ts`),
  not `GlossaryName`. The spec's signature block names the latter; it is
  wrong, and `GlossaryKey` is what every signature in this plan uses.

## Review Focus

Five input classes the spec implies that no task's own tests would
otherwise exercise, most likely to bite first. Each has its test added to
the task that owns the code.

1. **A `Reason` whose `term` is not a glossary key.** `Term` reads
   `GLOSSARY[name]` and then `entry.what`; a missing entry throws on
   render, taking the whole screen with it. New reasons will name
   techniques the glossary has not covered. — Task 1.
2. **A divided area opened.** `AreaCard` today prints both evidence lists
   *outside* the panel via `verdict.printBothSides`, and again inside when
   opened. After this change each rule must appear once. — Task 2.
3. **The longest sentence at the largest system text size.** "Mostly good
   for partnership. A few rules point the other way." wraps to two lines;
   the heading must not clip and the panel's tap target must still measure
   44 points. — Task 2.
4. **A chart payload with no ashtakavarga block.** Flattening makes that
   table render on every Chart open, where it previously rendered only
   when its sub-tab was chosen. A chart saved by an older build must not
   crash the screen. — Task 3.
5. **The last profile deleted from the Profiles screen.** That screen now
   sits outside the tab bar, so the tabs-layout redirect does not fire
   while the reader is on it. The screen must say what to do rather than
   render an empty list. — Task 4.

---

## File Structure

**Created**

- `mobile/src/ui/PlainHeading.tsx` — the plain line and its quiet term.
- `mobile/src/ui/WhyPanel.tsx` — the affordance, its state, its rows.
- `mobile/src/ui/reason.ts` — the `Reason` type and `reasonsFromRules`.
- `mobile/src/copy/areas.ts` — the 25 area lines, keyed by area and band.
- `mobile/src/screens/ChartGate.tsx` — resolves profile → chart → timing.
- `mobile/src/app/(tabs)/reading.tsx` — the new tab route.
- `mobile/src/app/profiles.tsx` — Profiles, outside the tab bar.

**Modified**

- `mobile/src/ui/EvidenceList.tsx` — becomes `WhyPanel`'s row renderer.
- `mobile/src/ui/AreaCard.tsx` — adopts both components, drops its own
  disclosure and its `printBothSides` branch.
- `mobile/src/ui/VerdictBand.tsx`, `DashaCard.tsx`, `DashaTimeline.tsx`,
  `NotableDates.tsx`, `SaturnCycles.tsx`, `MatchScore.tsx`,
  `ManglikCard.tsx` — adopt `PlainHeading`, and `WhyPanel` where they
  state a verdict.
- `mobile/src/ui/KootaList.tsx` — becomes the Match panel's body.
- `mobile/src/screens/ChartScreen.tsx` — flattens; loses the `Tabs`
  control, the `tab` state and the `AreasScreen` import.
- `mobile/src/screens/AreasScreen.tsx` — gains the gate's props.
- `mobile/src/screens/TodayScreen.tsx` — reorders; gains "what changes
  soon".
- `mobile/src/screens/ProfilesScreen.tsx` — gains its own empty case.
- `mobile/src/app/(tabs)/_layout.tsx` — five tabs, Profiles gone.
- `mobile/src/app/(tabs)/profiles.tsx` — deleted.
- `mobile/src/copy.ts` — the five band notes deleted, the panel label
  added, the plain lines added.

**Tests**

- `mobile/src/ui/__tests__/PlainHeading.test.tsx`
- `mobile/src/ui/__tests__/WhyPanel.test.tsx`
- `mobile/src/copy/__tests__/areas.test.ts`
- `mobile/src/screens/__tests__/Reading.test.tsx`
- plus additions to the existing `AreaCard`, `FutureSections`,
  `MatchSections`, `Today`, `Chart` and `Profiles` test files.

---

### Task 1: The two shared components

**Files:**
- Create: `mobile/src/ui/reason.ts`
- Create: `mobile/src/ui/PlainHeading.tsx`
- Create: `mobile/src/ui/WhyPanel.tsx`
- Modify: `mobile/src/ui/EvidenceList.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/PlainHeading.test.tsx`
- Test: `mobile/src/ui/__tests__/WhyPanel.test.tsx`

**Interfaces:**
- Consumes: `Term` (`name: GlossaryKey`, `children: string`), `Text`,
  `Rule` from `../domain/rules/rule`, `RULE_COPY` from `../copy/rules`,
  `fill` from `../copy`.
- Produces:
  - `interface Reason { id: string; claim: string; term?: GlossaryKey }`
  - `reasonsFromRules(rules: Rule[]): Reason[]`
  - `PlainHeading(props: { line: string; term?: GlossaryKey; termWord?: string })`
  - `WhyPanel(props: { reasons: Reason[]; against?: Reason[]; testID: string })`

`Reason` carries `id` because the rows need React keys and two rules can
share a sentence. `reasonsFromRules` maps `Rule` to `Reason` by
`{ id: rule.id, claim: fill(RULE_COPY[rule.sentence], rule.values), term: rule.explain }`.

- [ ] **Step 1: Write the failing tests for `PlainHeading`**

```tsx
it('renders the line as a heading and the term beneath it', async () => {
  await render(<PlainHeading line="Your Saturn chapter runs to April 2034" term="mahadasha" />);
  const heading = screen.getByText('Your Saturn chapter runs to April 2034');
  expect(heading.props.accessibilityRole).toBe('header');
  expect(screen.getByText('Mahadasha')).toBeTruthy();
});

it('renders no term when none is given', async () => {
  await render(<PlainHeading line="A good day" />);
  expect(screen.getByText('A good day')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});
```

The second test is the one that must not pass vacuously: assert the
heading is present as well as the button absent, so it cannot pass against
a component that renders nothing.

- [ ] **Step 2: Run them and watch both fail**

Run: `npm --prefix mobile test -- ui/__tests__/PlainHeading`
Expected: FAIL, "Cannot find module '../PlainHeading'".

- [ ] **Step 3: Implement `PlainHeading` in `mobile/src/ui/PlainHeading.tsx`**

The line is a `Text` with `variant="title"` and
`accessibilityRole="header"`. The term, when given, is a sibling `Term`
in the same `View` — never inside the heading's `Text`, and never the
heading itself, because a node cannot be both header and button.

`GlossaryEntry` holds `what` and `why` and no display word, so the word a
reader sees is `Term`'s `children`. `termWord` carries it, defaulting to
the capitalised key where a caller gives none.

- [ ] **Step 4: Run them and watch both pass**

Run: `npm --prefix mobile test -- ui/__tests__/PlainHeading`
Expected: PASS, 2 tests.

- [ ] **Step 5: Write the failing tests for `WhyPanel`**

```tsx
it('shows nothing at all when both lists are empty', async () => {
  await render(<WhyPanel reasons={[]} testID="why" />);
  expect(screen.queryByTestId('why')).toBeNull();
  expect(screen.queryByText(copy.whyThis)).toBeNull();
});

it('opens to its reasons and closes again', async () => { /* press, assert a claim, press, assert gone */ });

it('renders the against list under its own label', async () => { /* reasons + against, both visible when open */ });

it('renders a reason whose term is not in the glossary', async () => {
  const reasons = [{ id: 'r1', claim: 'Something the glossary has not met.', term: 'notAKey' as GlossaryKey }];
  await render(<WhyPanel reasons={reasons} testID="why" />);
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getByText('Something the glossary has not met.')).toBeTruthy();
});
```

The fourth is Review Focus 1. It fails today because `Term` reads
`GLOSSARY[name].what` with no guard.

- [ ] **Step 6: Run them and watch all four fail**

Run: `npm --prefix mobile test -- ui/__tests__/WhyPanel`
Expected: FAIL, module not found.

- [ ] **Step 7: Add `copy.whyThis: 'Why this?'` and `copy.whyAgainst` to `mobile/src/copy.ts`**

`copy.whyAgainst` reads `'What works against it'` — the wording
`copy.areaOpposing` already uses, so the two are not two voices for one
thing. Leave `areaSupporting` and `areaOpposing` in place for now; Task 2
decides their fate.

- [ ] **Step 8: Implement `Reason`, `reasonsFromRules` and `WhyPanel`**

`WhyPanel` returns `null` when `reasons.length === 0 && (against?.length ?? 0) === 0`.
The pressable carries `accessibilityRole="button"`, `MIN_TAP` height, and
`accessibilityState={{ expanded }}`.

- [ ] **Step 9: Guard `Term` against an unknown key in `mobile/src/ui/Term.tsx`**

When `GLOSSARY[name]` is undefined, render the word as plain `Text` with
no pressable. A glossary gap must cost the reader a tap, not the screen.

- [ ] **Step 10: Rework `EvidenceList` to take `Reason[]`**

Signature becomes `EvidenceListProps { reasons: Reason[]; testID: string }`.
It keeps rendering a claim and its term as siblings. Its only caller after
this task is `WhyPanel`.

- [ ] **Step 11: Run the whole suite**

Run: `npm --prefix mobile test`
Expected: PASS except `AreaCard` tests, which still pass `rules` to
`EvidenceList`. Those are Task 2's to fix; note the count here.

- [ ] **Step 12: Run typecheck**

Run: `npm --prefix mobile run typecheck`
Expected: errors only in `AreaCard.tsx`, for the same reason.

- [ ] **Step 13: Commit**

```bash
git add mobile/src/ui/PlainHeading.tsx mobile/src/ui/WhyPanel.tsx mobile/src/ui/reason.ts mobile/src/ui/EvidenceList.tsx mobile/src/ui/Term.tsx mobile/src/copy.ts mobile/src/ui/__tests__/PlainHeading.test.tsx mobile/src/ui/__tests__/WhyPanel.test.tsx
git commit -m "feat(ui): a plain heading and a panel that shows the working"
```

---

### Task 2: The area cards say what their band means

**Files:**
- Create: `mobile/src/copy/areas.ts`
- Create: `mobile/src/copy/__tests__/areas.test.ts`
- Modify: `mobile/src/ui/AreaCard.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/AreaCard.test.tsx`

**Interfaces:**
- Consumes: `PlainHeading`, `WhyPanel`, `reasonsFromRules` from Task 1;
  `AreaVerdict` (`band`, `supporting`, `opposing`, `printBothSides`) from
  `../domain/rules/verdict`; `AreaId` from `../domain/rules/areas`.
- Produces: `AREA_LINE: Readonly<Record<AreaId, Readonly<Record<AreaBand, string>>>>`.

- [ ] **Step 1: Write the failing test for the copy table**

```ts
it('has a line for every area at every band', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).toMatch(/\S/);
    }
  }
});

it('gives no two areas the same line', () => {
  const lines = AREA_ORDER.flatMap((a) => AREA_BANDS.map((b) => AREA_LINE[a][b]));
  expect(new Set(lines).size).toBe(lines.length);
});

it('says nothing about illness, death or a relationship ending', () => {
  const forbidden = /\b(ill|illness|sick|death|die|lifespan|divorce|separat|infertil|disease)/i;
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).not.toMatch(forbidden);
    }
  }
});

it('says rules, never signs', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).not.toMatch(/\bsigns?\b/i);
    }
  }
});
```

The second is Review Focus's companion: the 25 are deliberately parallel,
so a copy-paste slip leaves two areas sharing a line and reads as correct.

`AREA_ORDER` is already exported from `../../domain/rules/areas`. There is
no companion list of bands — `AreaBand` is a type only — so export
`AREA_BANDS: readonly AreaBand[]` from `../../domain/rules/verdict`
alongside it, and have a test assert it holds all five, or a band added
later would silently escape every check above.

- [ ] **Step 2: Run them and watch all four fail**

Run: `npm --prefix mobile test -- copy/__tests__/areas`
Expected: FAIL, module not found.

- [ ] **Step 3: Export `AREA_BANDS` from `mobile/src/domain/rules/verdict.ts`**

```ts
export const AREA_BANDS: readonly AreaBand[] = ['strong', 'favourable', 'divided', 'quiet', 'strain'];
```

With a test that its length matches the number of cases `bandFor` can
return, so the two cannot drift apart.

- [ ] **Step 4: Write the 25 lines into `mobile/src/copy/areas.ts`**

Copy them verbatim from the spec's "Appendix: the 25 area lines". Do not
paraphrase and do not assemble them from parts — each is one whole string.

- [ ] **Step 5: Run them and watch all four pass**

Run: `npm --prefix mobile test -- copy/__tests__/areas`
Expected: PASS, 4 tests.

- [ ] **Step 6: Write the failing tests for the card**

```tsx
it('leads with the line for this area and band', async () => { /* money + favourable: assert AREA_LINE.money.favourable is the heading */ });

it('shows the band word and rank beneath the line', async () => { /* 'Favourable', '1 of 5' present, not as the heading */ });

it('prints each rule once when the band is divided', async () => {
  await show(dividedMoney());
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getAllByText(firstSupportingSentence)).toHaveLength(1);
});

it('offers nothing to open when no rule fired', async () => { /* quiet band: heading present, copy.whyThis absent */ });
```

The third is Review Focus 2 and fails today: `printBothSides` renders the
lists outside the panel, so opening a divided card shows every rule twice.

- [ ] **Step 7: Run them and watch the new ones fail**

Run: `npm --prefix mobile test -- ui/__tests__/AreaCard`
Expected: the four new tests FAIL; the existing ones may also fail from
Task 1's `EvidenceList` change.

- [ ] **Step 8: Rework `AreaCard` onto the two components**

The heading becomes `<PlainHeading line={AREA_LINE[id][verdict.band]} />` —
no term, because the band words are the app's own and are not glossary
entries. The band word and rank move to a muted `Text` beneath. The
`open` state, the `Pressable`, the `BAND_NOTE` table and the
`printBothSides` branch all go; `WhyPanel` takes
`reasons={reasonsFromRules(verdict.supporting)}` and
`against={reasonsFromRules(verdict.opposing)}`.

Keep the coming-period markers and `copy.areaWeighting` where they are.

- [ ] **Step 9: Delete the five band notes from `mobile/src/copy.ts`**

Remove `areaStrongNote`, `areaFavourableNote`, `areaDividedNote`,
`areaQuietNote`, `areaStrainNote`. Two explanations of one thing is worse
than one. Also remove `areaBasedOn` and `areaBasedOnOne` if `WhyPanel`'s
label has replaced them.

Add the test that they are gone rather than merely unreferenced:

```ts
it('no longer carries the generic band notes', () => {
  for (const key of ['areaStrongNote', 'areaFavourableNote', 'areaDividedNote', 'areaQuietNote', 'areaStrainNote']) {
    expect(key in copy).toBe(false);
  }
});
```

Dead copy keys have bitten this project once already: the place-picker
review found `copy.areaNoProfile` orphaned with no reader.

- [ ] **Step 10: Add the largest-text-size test**

```tsx
it('keeps the panel tappable when the line wraps', async () => { /* Review Focus 3: assert the pressable's height is at least MIN_TAP */ });
```

- [ ] **Step 11: Run the card tests and the suite**

Run: `npm --prefix mobile test -- ui/__tests__/AreaCard` then `npm --prefix mobile test`
Expected: both PASS.

- [ ] **Step 12: Commit**

```bash
git add mobile/src/copy/areas.ts mobile/src/domain/rules/verdict.ts mobile/src/copy/__tests__/areas.test.ts mobile/src/ui/AreaCard.tsx mobile/src/copy.ts mobile/src/ui/__tests__/AreaCard.test.tsx
git commit -m "feat(reading): each area card says what its band means for that area"
```

---

### Task 3: Reading splits out of Chart

**Files:**
- Create: `mobile/src/screens/ChartGate.tsx`
- Create: `mobile/src/app/(tabs)/reading.tsx`
- Modify: `mobile/src/screens/ChartScreen.tsx`
- Modify: `mobile/src/screens/AreasScreen.tsx`
- Test: `mobile/src/screens/__tests__/Reading.test.tsx`
- Test: `mobile/src/screens/__tests__/Chart.test.tsx`

**Interfaces:**
- Consumes: `refreshChart`, `isStale` from `../domain/charts`;
  `transitsStillCurrent` from `../domain/today`; `useSelectedProfile`,
  `useAppState`, `useServices`.
- Produces: `ChartGate(props: { onAdd: () => void; children: (resolved: { profile: Profile; chart: NatalChartResult; timing: TimingResult | null }) => ReactNode })`.

The gate owns the loading, offline, no-profile and staleness cases that
`ChartScreen` guards today, and renders its children only once a chart is
in hand.

- [ ] **Step 1: Write the failing tests for the Reading tab**

```tsx
it('shows the five areas once a chart is saved', async () => { /* assert all five AREA_LINE headings */ });
it('says what to do when no profile is saved', async () => { /* copy.todayAddProfile or its Reading equivalent */ });
it('says the chart is old rather than hiding it', async () => { /* staleness line plus the areas */ });
```

- [ ] **Step 2: Run them and watch all three fail**

Run: `npm --prefix mobile test -- screens/__tests__/Reading`
Expected: FAIL, module not found.

- [ ] **Step 3: Extract `ChartGate` from `ChartScreen`**

Move the profile, chart, timing, loading, failure and staleness handling
verbatim. `ChartScreen` then renders `<ChartGate>{({ chart }) => …}</ChartGate>`.

- [ ] **Step 4: Create the Reading route rendering `AreasScreen` inside the gate**

- [ ] **Step 5: Run the Reading tests and watch them pass**

Run: `npm --prefix mobile test -- screens/__tests__/Reading`
Expected: PASS, 3 tests.

- [ ] **Step 6: Write the failing tests for the flattened Chart**

```tsx
it('shows the diagram, the planet table, navamsha and ashtakavarga in one scroll', async () => { /* all four present at once */ });
it('offers no sub-tabs', async () => { /* the four tab labels are gone */ });
it('renders a chart that carries no ashtakavarga block', async () => { /* Review Focus 4 */ });
```

- [ ] **Step 7: Run them and watch them fail**

Run: `npm --prefix mobile test -- screens/__tests__/Chart`
Expected: the three new tests FAIL.

- [ ] **Step 8: Flatten `ChartScreen`**

Remove the `Tabs` control, the `tab` state and the `AreasScreen` import.
`division` stops being derived from a tab: the page renders the `d1`
diagram and table, then the `d9` diagram, then the Ashtakavarga table.
Guard the Ashtakavarga section on its data being present.

- [ ] **Step 9: Run the Chart tests, then the suite and typecheck**

Run: `npm --prefix mobile test -- screens/__tests__/Chart`, then
`npm --prefix mobile test`, then `npm --prefix mobile run typecheck`
Expected: all PASS, typecheck clean.

- [ ] **Step 10: Commit**

```bash
git add mobile/src/screens/ChartGate.tsx "mobile/src/app/(tabs)/reading.tsx" mobile/src/screens/ChartScreen.tsx mobile/src/screens/AreasScreen.tsx mobile/src/screens/__tests__/Reading.test.tsx mobile/src/screens/__tests__/Chart.test.tsx
git commit -m "feat(nav): the reading gets its own tab and the chart flattens"
```

---

### Task 4: Five tabs, Profiles in the header

**Files:**
- Create: `mobile/src/app/profiles.tsx`
- Delete: `mobile/src/app/(tabs)/profiles.tsx`
- Modify: `mobile/src/app/(tabs)/_layout.tsx`
- Modify: `mobile/src/ui/ProfileSwitcher.tsx`
- Modify: `mobile/src/screens/ProfilesScreen.tsx`
- Test: `mobile/src/screens/__tests__/Profiles.test.tsx`
- Test: `mobile/src/screens/__tests__/FirstRun.test.tsx`

**Interfaces:**
- Consumes: `leaveForm` from `../leaveForm` (PR #16), the first-run
  `Redirect` already in the tabs layout.
- Produces: nothing other tasks consume.

- [ ] **Step 1: Write the failing navigation tests**

```tsx
it('offers five tabs and not Profiles', async () => { /* Today, Reading, Chart, Future, Match present; Profiles absent */ });
it('reaches the profile list from the switcher', async () => { /* pressing the current profile name routes to /profiles */ });
it('says what to do when the last profile is deleted from the list', async () => { /* Review Focus 5 */ });
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- screens/__tests__/Profiles`
Expected: the three new tests FAIL.

- [ ] **Step 3: Rewrite the tabs layout with five screens**

`index`, `reading`, `chart`, `future`, `match`. Keep the first-run
`Redirect` and its `loaded` guard exactly as PR #16 left them, and update
its comment: with Profiles outside the bar, a deletion made on that screen
sends the reader to the form when they return to the tabs, not at once.

- [ ] **Step 4: Move the Profiles route out of the tab group**

- [ ] **Step 5: Make the switcher's current name open the list**

- [ ] **Step 6: Give `ProfilesScreen` its own empty case**

- [ ] **Step 7: Run the Profiles and FirstRun tests, then the suite**

Run: `npm --prefix mobile test -- screens/__tests__/Profiles screens/__tests__/FirstRun`,
then `npm --prefix mobile test`
Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add mobile/src/app/profiles.tsx "mobile/src/app/(tabs)/_layout.tsx" mobile/src/ui/ProfileSwitcher.tsx mobile/src/screens/ProfilesScreen.tsx mobile/src/screens/__tests__/Profiles.test.tsx mobile/src/screens/__tests__/FirstRun.test.tsx
git rm "mobile/src/app/(tabs)/profiles.tsx"
git commit -m "feat(nav): five tabs, and profiles move to the header"
```

---

### Task 5: Today reads as the day

**Files:**
- Modify: `mobile/src/screens/TodayScreen.tsx`
- Modify: `mobile/src/ui/VerdictBand.tsx`
- Modify: `mobile/src/ui/DashaCard.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/screens/__tests__/Today.test.tsx`
- Test: `mobile/src/ui/__tests__/DashaCard.test.tsx`

**Interfaces:**
- Consumes: `PlainHeading`, `WhyPanel`, `Reason` from Task 1;
  `DayVerdict.rungs` from `../domain/dayVerdict`.
- Produces: `copy.todayChangesSoon` and the plain line for the running
  period, consumed by nothing else.

- [ ] **Step 1: Write the failing tests**

```tsx
it('reads the day before the almanac', async () => { /* the verdict's heading precedes 'At sunrise' in the tree */ });
it('states the chapter in plain words with the term beneath', async () => { /* 'Your Saturn chapter runs to …' + mahadasha */ });
it('opens the period card to its reasons', async () => { /* lord strength and the next change live in the panel */ });
it('names what changes soon', async () => { /* the next notable date and the next lord */ });
it('marks the period card as a heading', async () => { /* the accessibility assertion the earlier pass had to skip */ });
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- screens/__tests__/Today ui/__tests__/DashaCard`
Expected: the five new tests FAIL.

- [ ] **Step 3: Move `VerdictBand` onto the two components**

Its existing `why` state and pressable are replaced by `WhyPanel`; the
ladder rows become `Reason[]`, the deciding row keeping its marker.

- [ ] **Step 4: Move `DashaCard` onto the two components**

The plain line becomes the heading, `mahadasha` the term beneath, and the
three explanatory lines become the panel's reasons.

- [ ] **Step 5: Reorder `TodayScreen` and add "what changes soon"**

Order: verdict, running period, what changes soon, panchanga, windows. The
new section reads from the timing and forecast the screen already holds —
no new request.

- [ ] **Step 6: Run the tests, then the suite**

Run: `npm --prefix mobile test -- screens/__tests__/Today ui/__tests__/DashaCard`,
then `npm --prefix mobile test`
Expected: all PASS.

- [ ] **Step 7: Commit**

```bash
git add mobile/src/screens/TodayScreen.tsx mobile/src/ui/VerdictBand.tsx mobile/src/ui/DashaCard.tsx mobile/src/copy.ts mobile/src/screens/__tests__/Today.test.tsx mobile/src/ui/__tests__/DashaCard.test.tsx
git commit -m "feat(today): the day first, the almanac beneath it"
```

---

### Task 6: Future's three cards

**Files:**
- Modify: `mobile/src/ui/DashaTimeline.tsx`
- Modify: `mobile/src/ui/NotableDates.tsx`
- Modify: `mobile/src/ui/SaturnCycles.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/FutureSections.test.tsx`

**Interfaces:**
- Consumes: `PlainHeading`, `WhyPanel`, `Reason` from Task 1.
- Produces: nothing other tasks consume.

- [ ] **Step 1: Write the failing tests**

```tsx
it('states each notable date in plain words with its term beneath', async () => { /* '14-16 January look harder going' + taraBala */ });
it('opens a notable date to the reading behind it', async () => { /* the classification as the reason */ });
it('states the Saturn transit in plain words', async () => { /* 'crossing your Moon sign' + sadeSati */ });
it('opens the Saturn card to its phase and sign', async () => { /* the two facts in the panel */ });
it('marks the timeline as a heading', async () => { /* the second skipped accessibility assertion */ });
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- ui/__tests__/FutureSections`
Expected: the five new tests FAIL.

- [ ] **Step 3: Move each of the three cards onto the components**

The timeline keeps its own expander for sub-periods — that is a
navigation control, not a justification, so it is not a `WhyPanel`.

- [ ] **Step 4: Run the tests, then the suite**

Run: `npm --prefix mobile test -- ui/__tests__/FutureSections`, then
`npm --prefix mobile test`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add mobile/src/ui/DashaTimeline.tsx mobile/src/ui/NotableDates.tsx mobile/src/ui/SaturnCycles.tsx mobile/src/copy.ts mobile/src/ui/__tests__/FutureSections.test.tsx
git commit -m "feat(future): plain lines, and the reading behind each date"
```

---

### Task 7: Match opens on the score

**Files:**
- Modify: `mobile/src/ui/MatchScore.tsx`
- Modify: `mobile/src/ui/KootaList.tsx`
- Modify: `mobile/src/ui/ManglikCard.tsx`
- Modify: `mobile/src/screens/MatchScreen.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/MatchSections.test.tsx`

**Interfaces:**
- Consumes: `PlainHeading`, `WhyPanel` from Task 1.
- Produces: nothing.

- [ ] **Step 1: Write the failing tests**

```tsx
it('states the total and any standing dosha in one line', async () => { /* 'total 18 of 36, and one carries a dosha nothing cancelled' */ });
it('keeps the eight measures behind the tap', async () => { /* closed: no koota names; open: all eight with their scores */ });
it('keeps each measure's dosha note with its measure', async () => { /* matchDoshaStands still beside Bhakoot */ });
it('states the Mars reading plainly and offers nothing to open', async () => { /* heading + manglik term, no copy.whyThis */ });
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- ui/__tests__/MatchSections`
Expected: the four new tests FAIL.

- [ ] **Step 3: Make `KootaList` the Match panel's body**

It stops being a section `MatchScreen` renders and becomes what
`MatchScore`'s `WhyPanel` holds. Its eight rows, their scores and their
dosha notes are unchanged.

- [ ] **Step 4: Move `MatchScore` and `ManglikCard` onto `PlainHeading`**

`ManglikCard` gets no panel: its sentences already carry their own reason,
and a panel would restate them.

- [ ] **Step 5: Run the tests, then the suite, typecheck and the logging check**

Run: `npm --prefix mobile test -- ui/__tests__/MatchSections`, then
`npm --prefix mobile test`, then `npm --prefix mobile run typecheck`, then
`grep -rn "console\." mobile/src --include=*.ts --include=*.tsx | grep -v __tests__`
Expected: tests PASS, typecheck clean, grep empty.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/ui/MatchScore.tsx mobile/src/ui/KootaList.tsx mobile/src/ui/ManglikCard.tsx mobile/src/screens/MatchScreen.tsx mobile/src/copy.ts mobile/src/ui/__tests__/MatchSections.test.tsx
git commit -m "feat(match): the score states itself, the measures explain it"
```
