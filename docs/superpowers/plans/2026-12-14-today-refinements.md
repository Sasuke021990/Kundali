# Today Refinements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Today tab read as a person talking to you — plain, specific, trustworthy — name the nine grahas in Sanskrit throughout the app, and let a reader type a few letters instead of scrolling a district or a town list.

**Architecture:** Almost all of this is copy and presentation. One new display table (`GRAHA`) is consulted wherever a planet is named; four limb tables each gain a long form and a short form; three card components change their layout. One real defect is fixed along the way: the running-period card shows a date belonging to a different level than the one it names. The last two tasks reach outside Today — the place picker gains a type-ahead, and a voice test gates every sentence the plan writes.

**Tech Stack:** Expo 58, React Native 0.88, TypeScript 6 strict, jest-expo, @testing-library/react-native 14; FastAPI and Pydantic on the server side for Task 11.

**Spec:** None. This plan implements twelve refinements the user gave after testing the app on a phone, listed under "What was asked for" below. `docs/mobile-app-design.md` (D7, D13, U5, anti-goals 1-6) and `docs/superpowers/specs/2026-12-13-plain-surface-redesign.md` (D1-D10) are the background authority; where this plan and those documents conflict, the user's items win and the conflict is noted in the task that carries it.

## What was asked for

1. The place line goes from under the Today heading. **Already done** — commit `a8ba5a7`, carried onto this branch. No task.
2. Every section on Today carries a centred name of its own. → Task 4
3. The nine grahas are named in Sanskrit, everywhere in the app, replacing the English names. → Task 1
4. No time zone is shown anywhere in the app. → Task 2
5. The day-lord line becomes three sentences: what the day is, what it favours, what it goes less well for. → Task 5
6. The running-period card is rebuilt — correct dates, three named levels, the reader's name used properly. → Task 3
7. Tithi, nakshatra, yoga and karana each become a point with the same three-sentence shape. → Tasks 5-8
8. Each point names its kind in brackets: `Shukla Panchami (Tithi)`. → Task 5
9. The same treatment on the running-day card as on the coming-day card. → Task 5 (one shared component)
10. The three windows each carry two sentences saying what they are and what they are avoided for. → Task 9
11. A summary paragraph at the top of Today naming the verdict, the chapter and all five limbs. No windows. → Task 10
12. Choosing a district or a town is by typing a few letters and seeing the close matches, not by scrolling the whole list. → Task 11

## Global Constraints

- All app code under `mobile/`. **No `console.` calls in `mobile/src` outside tests** — birth details, coordinates and place text are never logged.
- All user-facing text in `mobile/src/copy.ts` or a sibling under `mobile/src/copy/`. Whole sentences with `{placeholders}`. Task 10 is the one place runtime assembly is permitted, and only as that task describes.
- Never a sentence joined to a `<Term>` inside one `<Text>`; they are siblings in a `View`.
- 44-point minimum tap targets (`MIN_TAP`). Dark mode and the largest system text size must hold.
- Every interpreted term on screen is tappable through `Term` against `GLOSSARY`.
- Dates `YYYY-MM-DD` in data, `describeDob` for display; times `HH:MM`, `describeTime` for display.
- No raw error codes on screen.
- **Anti-goal 4, verbatim:** "Advice near harm. No sentence about illness, death, lifespan, divorce, infertility, or legal and medical decisions. Rules that touch those houses describe the placement, never the consequence."
- Anti-goal 1: no hidden priority table. Anti-goal 2: no confident prose where rules disagree. Anti-goal 3: every sentence traces to one rule. Anti-goal 5: length is not information. Anti-goal 6: the app never invents a band label where the server has one.
- **D26: the Future tab shows no daytime windows.** Task 9 changes `WindowList`, which Today alone renders. Do not add it to Future.
- Task 11 is the only task touching `jyotish_api/`. If its contract changes shape, `npm --prefix mobile run generate` must be run and the regenerated contract committed — see that task.

## The voice rule

Every sentence this plan adds or rewrites — all 300-odd of them — follows these. They are what "conversational and easy to trust" means in checkable terms, and Task 12 pins the mechanical ones with a test.

1. **Say who is speaking about what.** A claim the engine computed is stated plainly: "Your Shani chapter runs to April 2034." A claim that comes from tradition is attributed: "traditionally avoided for starting anything new", "is said to repeat". Never present a tradition as a computed fact, and never present a computation as a tradition. This is the whole of "easy to trust": a reader can always tell which kind of claim they are reading.
2. **Never predict.** "Good for study" — not "you will study well". "Not the day to force a decision" — not "you will fail if you force a decision". The app says what a day favours; it does not say what happens.
3. **Offer, do not command.** "Good for X. Not the day for Y." No imperatives.
4. **One hedge at most.** "Traditionally avoided" is fine. "May possibly be somewhat unfavourable" is not.
5. **Contractions where they read naturally.** "It's the mildest of the three" beats "It is the mildest of the three".
6. **No exclamation marks. No "simply", "just", "easy", "obviously".** Nothing that tells the reader how they should feel about the information.
7. **Specific over grand.** "Good for repairs, clearing debts and finishing old work" beats "a day of discipline and karmic resolution".
8. **Sentence case.** Proper nouns only: graha names, nakshatra names, tithi names, sign names.

## Review Focus

Six things no task's tests exercise directly that would bite a reader. Each has its test added to the task that owns the code.

1. **A naive graha rename breaks "Sunrise" and "Sunset".** Both contain "Sun"; `copy.noSunrise` contains "The Sun does not rise". Task 1 renames by word boundary and reviews every hit by hand. Test in Task 1.
2. **A chart saved before the server sent `periods` reaches the rebuilt dasha card.** `periods` and `next_lords` are both optional in the contract. Every row of Task 3's panel must be independently droppable, as the current card already manages. Test in Task 3.
3. **A limb value the server sends that no table holds.** `describe` returns `VALUE_UNKNOWN` for an unknown key; a point whose body is that placeholder must not render its three-sentence layout as though it had three sentences. Test in Task 5.
4. **A window that has already ended.** Task 9 shows its two sentences only while a window is ahead or running; the elapsed row collapses back to name, times and "Ended". Test in Task 9.
5. **The summary paragraph with a limb missing.** Task 10 assembles from five short forms; a saved payload lacking one must produce a shorter paragraph that still reads as a sentence, never "and the yoga is .". Test in Task 10.
6. **A typed query of one or two letters.** `MIN_SEARCH_LENGTH` is 3 and applies even when a district scopes the search, so "Ha" in Hassan is a 422 today. Task 11 relaxes it for a district-scoped search and must not relax it for an unscoped one. Tests both sides, in Task 11.

---

### Task 1: The nine grahas, named in Sanskrit

**Files:**
- Modify: `mobile/src/copy/values.ts` — add `GRAHA`, retune `DAY_LORD_LABEL`
- Modify: `mobile/src/charts/model.ts:17-29` — `GrahaAbbr`, `ABBREVIATIONS`
- Modify: `mobile/src/charts/AbbreviationKey.tsx:18`, `mobile/src/charts/PlanetTable.tsx:25`, `mobile/src/charts/AshtakavargaTable.tsx:92,117`
- Modify: `mobile/src/ui/DashaCard.tsx:50,60`, `mobile/src/ui/DashaTimeline.tsx:52,70`, `mobile/src/ui/AreaCard.tsx:109`
- Modify: `mobile/src/copy.ts`, `mobile/src/copy/match.ts`, `mobile/src/copy/rules.ts` — every sentence naming a graha
- Test: create `mobile/src/copy/__tests__/graha.test.ts`; repoint tests under `mobile/src/charts/__tests__/` and `mobile/src/ui/__tests__/`

**Interfaces:**
- Produces: `GRAHA: Record<PlanetName, string>` in `mobile/src/copy/values.ts`, re-exported from `mobile/src/copy.ts`. Every later task that names a planet reads `GRAHA[name]`, never the raw payload string.
- Produces: `GrahaAbbr = 'Su' | 'Ch' | 'Ma' | 'Bu' | 'Gu' | 'Sk' | 'Sa' | 'Ra' | 'Ke'`.
- Consumes: nothing.

The wire format does not change. `PlanetName` stays `'Sun' | 'Moon' | …`, every testID keyed on a planet keeps its English key (`bhinna-Saturn`, `mahadasha-Saturn`), and no validator, schema or version floor moves. This is a display table only.

- [ ] **Step 1: Write the failing test**

```ts
import { GRAHA } from '../values';
import { copy } from '../../copy';

test('every graha has its Sanskrit name', () => {
  expect(GRAHA).toEqual({
    Sun: 'Surya',
    Moon: 'Chandra',
    Mars: 'Mangala',
    Mercury: 'Budha',
    Jupiter: 'Guru',
    Venus: 'Shukra',
    Saturn: 'Shani',
    Rahu: 'Rahu',
    Ketu: 'Ketu',
  });
});

test('no English graha name survives in any sentence', () => {
  const english = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\b/;
  const offenders = Object.entries(copy)
    .filter(([, text]) => typeof text === 'string' && english.test(text))
    .map(([key]) => key);
  expect(offenders).toEqual([]);
});

test('words that merely contain a graha name are untouched', () => {
  expect(copy.todaySunrise).toBe('Sunrise');
  expect(copy.todaySunset).toBe('Sunset');
  expect(copy.todayRahu).toBe('Rahu Kaalam');
  expect(copy.noSunrise).toContain('Surya does not rise here today');
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm --prefix mobile test -- copy/__tests__/graha`
Expected: FAIL — `GRAHA` is not exported.

- [ ] **Step 3: Add `GRAHA` and rename every rendered name**

Add `GRAHA` to `mobile/src/copy/values.ts` beside `PLANET`; export it from `mobile/src/copy.ts`. Replace each render site listed under Files with `GRAHA[name]`. `DAY_LORD_LABEL` keeps its `DayLord` keys and takes the Sanskrit values.

For the sentences: search `mobile/src/copy.ts` and its siblings with `\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b` and judge each hit by hand. `Sunrise`, `Sunset`, `Rahu Kaalam` and `Gulika Kaalam` name other things and do not change. `noSunrise` does, and not by substitution — "The Surya does not rise" is wrong English, so write "Surya does not rise here today, so there are no daytime windows."

- [ ] **Step 4: The abbreviations**

`Shukra` and `Shani` both begin "Sh", so the set becomes `Su Ch Ma Bu Gu Sk Sa Ra Ke` — Shukra takes `Sk`. Change `GrahaAbbr` and `ABBREVIATIONS` together; `tsc` finds every consumer of the type.

- [ ] **Step 5: Run the suite**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS. Tests asserting an English name on screen are repointed, not deleted — each still proves the same thing about the same component.

- [ ] **Step 6: Commit**

```bash
git add mobile/src
git commit -m "feat(copy): the nine grahas go by their own names"
```

---

### Task 2: The time zone is shown nowhere

**Files:**
- Modify: `mobile/src/ui/DashaCard.tsx:71` — drop the line
- Modify: `mobile/src/screens/ProfileFormScreen.tsx:196-199` — drop the muted zone under the chosen place
- Modify: `mobile/src/ui/ConfirmCard.tsx:43` — drop the `Time zone` row
- Modify: `mobile/src/copy.ts` — delete `todayCalculatedIn` and `profileZone`
- Test: `mobile/src/copy/__tests__/copy.test.ts`, plus the three component tests that assert the zone renders

**Interfaces:**
- Consumes: nothing. Produces: nothing. `DashaCardProps.timezone` stays — Task 3 still needs it to work the dates out; only its display goes.

- [ ] **Step 1: Write the failing test**

```ts
test('no screen names a time zone', () => {
  const zone = /Asia\/Kolkata|\bTime zone\b|Calculated in/;
  const offenders = Object.entries(copy)
    .filter(([, text]) => typeof text === 'string' && zone.test(text))
    .map(([key]) => key);
  expect(offenders).toEqual([]);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm --prefix mobile test -- copy/__tests__/copy`
Expected: FAIL — `todayCalculatedIn` and `profileZone` both match.

- [ ] **Step 3: Remove the three call sites and the two keys**

- [ ] **Step 4: Run the suite**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS. Three component tests assert the zone renders; repoint each to assert it does not.

- [ ] **Step 5: Commit**

The commit message records what this costs, because nothing in the code will: the place confirmation was the only screen where a reader could catch a birth place that resolved to the wrong zone, and a wrong zone shifts every planet, the lagna and every dasha date. The calculation is unaffected; the reader's ability to notice is gone. The user asked for this knowing that.

```bash
git add mobile/src
git commit -m "refactor(copy): the time zone is the app's business, not the reader's"
```

---

### Task 3: The running-period card says which period changes

**Files:**
- Modify: `mobile/src/ui/DashaCard.tsx` (rewrite)
- Modify: `mobile/src/screens/TodayScreen.tsx:296-320` — `toDasha`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/DashaCard.test.tsx`, `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces:**
- Consumes: `GRAHA` from Task 1.
- Produces: `DashaCardProps` gains `levels: { chapter: Level; period: Level | null; stretch: Level | null }` where `Level = { lord: PlanetName; end: string }`, and `isSelf: boolean`. `nextChange` gains `level: 'chapter' | 'period' | 'stretch'`. `name` stays; `period` (the `active_period_string`) is dropped — the three levels replace it.

**The defect this fixes.** `toDasha` picks the innermost available level for `nextChange`, and the card prints its date directly beneath a heading that names the mahadasha. With the project fixture that reads "The Saturn chapter of your life is running" / "Mahadasha" / "Changes on 11 February 2027, when Mercury takes over" — while the mahadasha runs to **7 April 2034**. 11 February 2027 is the pratyantardasha's end. The next lord at both levels happens to be Mercury, which makes the misreading convincing rather than obvious. Fixture values, for the tests:

| Level | Lord | Start | End | Next lord |
|---|---|---|---|---|
| mahadasha | Saturn | 2015-04-08 | 2034-04-07 | Mercury |
| antardasha | Moon | 2026-03-11 | 2027-10-10 | Mars |
| pratyantardasha | Saturn | 2026-11-12 | 2027-02-11 | Mercury |

- [ ] **Step 1: Write the failing tests**

```ts
test('the heading dates the chapter, not a sub-period', async () => {
  await show({ levels: FIXTURE_LEVELS, isSelf: true });
  expect(screen.getByText(/Shani chapter runs to April 2034/)).toBeTruthy();
});

test('the next change says which level changes', async () => {
  await show({ levels: FIXTURE_LEVELS, isSelf: true });
  expect(
    screen.getByText('Next change on 11 February 2027, when Budha takes over the current stretch.'),
  ).toBeTruthy();
});

test("someone else's chart is named, not called yours", async () => {
  await show({ name: 'Shashi', isSelf: false, levels: FIXTURE_LEVELS });
  expect(screen.getByText(/Shashi's Shani chapter/)).toBeTruthy();
  expect(screen.queryByText(/Your Shani chapter/)).toBeNull();
});

test('the working lists all three levels with their own dates', async () => {
  await show({ levels: FIXTURE_LEVELS, isSelf: true });
  await fireEvent.press(screen.getByTestId('dasha-why-control'));
  const why = within(screen.getByTestId('dasha-why'));
  expect(why.getByText('Shani, to 7 April 2034')).toBeTruthy();
  expect(why.getByText('Chandra, to 10 October 2027')).toBeTruthy();
  expect(why.getByText('Shani, to 11 February 2027')).toBeTruthy();
});

test('a payload with no periods still renders', async () => {
  await show({ levels: { chapter: CHAPTER, period: null, stretch: null }, isSelf: true });
  expect(screen.getByTestId('dasha')).toBeTruthy();
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npm --prefix mobile test -- ui/__tests__/DashaCard`
Expected: FAIL — `levels` is not a prop.

- [ ] **Step 3: Rebuild `toDasha` in `TodayScreen.tsx`**

Map `timing.active_dasha` to three levels: `chapter` from `mahadasha` + `periods.mahadasha.end`, `period` from `antardasha` + `periods.antardasha.end`, `stretch` from `pratyantardasha` + `periods.pratyantardasha.end`. A level whose `periods` entry is missing becomes `null`. `isSelf` comes from the store's default-profile id — the same flag the Profiles list uses for "Mine".

Keep the existing choice of `nextChange` — the innermost level carrying a `next_lords` entry — and add that level's name to it, so the card can say which one changes.

- [ ] **Step 4: Rebuild the card**

Surface: `PlainHeading` with the chapter line and `term="mahadasha"`, then the next-change sentence. The muted name label goes — the profile switcher directly above already says whose chart this is.

Panel: three rows, each a `Term` label beside its value, then the lord's themes and its dignity as sentences that name their subject.

New copy:

```ts
todayChapterSelf: 'Your {graha} chapter runs to {until}.',
todayChapterOther: "{name}'s {graha} chapter runs to {until}.",
todayNextChange: 'Next change on {date}, when {graha} takes over the current {level}.',
todayLevelChapter: 'Chapter',
todayLevelPeriod: 'Period',
todayLevelStretch: 'Stretch',
todayLevelValue: '{graha}, to {date}',
todayLordMeans: '{graha} stands for {themes}',
todayLordSits: '{graha} {dignity}',
```

`{until}` is the chapter's end as month and year — "April 2034" — because a chapter nineteen years long does not need a day. `{date}` elsewhere is `describeDob`. Delete `todayDasha` ("Running period"): Task 4 gives the card a section name, so the panel does not need one too.

Each level label is a `Term` against `mahadasha`, `antardasha`, `pratyantardasha`; all three keys exist in `GLOSSARY`.

- [ ] **Step 5: Run and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

```bash
git add mobile/src
git commit -m "fix(today): the chapter's date is the chapter's, not a sub-period's"
```

---

### Task 4: Every section on Today carries a centred name

**Files:**
- Modify: `mobile/src/ui/PlainHeading.tsx` — add `name`
- Modify: `mobile/src/ui/VerdictBand.tsx`, `mobile/src/ui/DashaCard.tsx`, `mobile/src/ui/PanchangaCard.tsx`, `mobile/src/ui/WindowList.tsx`
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/ui/__tests__/PlainHeading.test.tsx`, `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces:**
- Produces: `PlainHeadingProps` gains `name?: string` — a centred section name above the plain line, carrying `accessibilityRole="header"`. When `name` is given the plain line is no longer the header, so a card never has two.
- Consumes: nothing.

Three sections already carry a name (`todayRunningDay`, `todayComingDay`, `todayWindows`); they centre theirs and keep their text. Two gain one: `todayVerdictName: "Today's verdict"` and `todayPeriodName: 'Running period'`. Task 10 adds a sixth, `todaySummaryName`.

- [ ] **Step 1: Write the failing test**

```ts
test('the section name is the header, and the claim is not', async () => {
  await show(<PlainHeading name="Today's verdict" line="A good day" />);
  expect(screen.getByRole('header', { name: "Today's verdict" })).toBeTruthy();
  expect(screen.queryByRole('header', { name: 'A good day' })).toBeNull();
  expect(screen.getByText('A good day')).toBeTruthy();
});

test('the name is centred', async () => {
  await show(<PlainHeading name="Today's verdict" line="A good day" />);
  expect(flatten(screen.getByText("Today's verdict").props.style).textAlign).toBe('center');
});

test('a card with no name keeps the claim as its header', async () => {
  await show(<PlainHeading line="A good day" />);
  expect(screen.getByRole('header', { name: 'A good day' })).toBeTruthy();
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npm --prefix mobile test -- ui/__tests__/PlainHeading`
Expected: FAIL — `name` is not a prop.

- [ ] **Step 3: Implement, then give each of the five sections its name**

`PanchangaCard` and `WindowList` currently render their heading as a bare `Text variant="title"`; move each onto `PlainHeading`'s `name` so one component owns the centring.

- [ ] **Step 4: Run and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS. Today's structural tests need repointing.

```bash
git add mobile/src
git commit -m "feat(today): every section says what it is"
```

---

### Task 5: The five limbs become points

**Files:**
- Modify: `mobile/src/ui/PanchangaCard.tsx` — `Row` stays for times, a new `Point` carries the five limbs
- Modify: `mobile/src/copy.ts`
- Modify: `mobile/src/copy/values.ts` — `DAY_LORD` rewritten, seven entries
- Test: `mobile/src/ui/__tests__/PanchangaCard.test.tsx`, `mobile/src/copy/__tests__/values.test.ts`

**Interfaces:**
- Consumes: `GRAHA` from Task 1.
- Produces: the `Point` layout and the testID convention `{cardTestID}-{limb}`, which Tasks 6-8 fill with rewritten sentences.

Both panchanga cards are the same component, so item 9 lands here with item 7 — nothing extra to do for the running-day card.

Sunrise and sunset stay as `Row`s: they are times, with no sentence to give them, and a point with nothing under it is worse than a row. The day lord joins the other four as a point — it is the `vara`, one of the five limbs the word panchanga counts, and item 5 gives it the same three-sentence shape, so leaving it as a label-and-value row would make it the only odd one left.

The bracketed kind is the tappable term: `Shukla Panchami (Tithi)` where `Tithi` is the `Term`. All five kind-keys exist in `GLOSSARY`.

The "Now" block on the running-day card keeps its two short value-only rows. Its job is to say what has rolled over since sunrise; three sentences there would print the same reading twice on one card.

- [ ] **Step 1: Write the failing tests**

```ts
test('a limb point names its value and its kind', async () => {
  await show(FIXTURE_DAY);
  const point = within(screen.getByTestId('day-coming-tithi'));
  expect(point.getByText('Shukla Panchami')).toBeTruthy();
  expect(point.getByText('Tithi')).toBeTruthy();
});

test('the day lord is a point like the others', async () => {
  await show(FIXTURE_DAY);
  expect(screen.getByTestId('day-coming-dayLord')).toBeTruthy();
});

test('sunrise stays a row', async () => {
  await show(FIXTURE_DAY);
  expect(screen.queryByTestId('day-coming-sunrise')).toBeNull();
  expect(screen.getByText('Sunrise')).toBeTruthy();
});

test('a value no table holds does not pretend to have a reading', async () => {
  await show(dayWith({ tithi: 'Not A Tithi' }));
  const point = within(screen.getByTestId('day-coming-tithi'));
  expect(point.getByText('Not A Tithi')).toBeTruthy();
  expect(point.queryByText(VALUE_UNKNOWN)).toBeNull();
});

test('every day lord says what the day is, what it favours and what it does not', () => {
  for (const text of Object.values(DAY_LORD)) {
    expect(text.match(/\.(\s|$)/g)?.length).toBeGreaterThanOrEqual(3);
    expect(text).toMatch(/Not the day/);
  }
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npm --prefix mobile test -- ui/__tests__/PanchangaCard`
Expected: FAIL — no `day-coming-tithi` testID.

- [ ] **Step 3: Rewrite `DAY_LORD`, seven entries**

Three sentences each, in the voice rule: the day belongs to its graha; what it favours, concretely; what it goes less well for. Monday, as the pattern:

```ts
MOON: "Monday is Chandra's day. Good for home, family, rest, and talking things over. Not the day to force a decision or win an argument.",
```

Keep the third sentence about what to postpone, never about a consequence — anti-goal 4.

- [ ] **Step 4: Build `Point`**

```tsx
function Point({ value, kind, term, means, testID }: {
  value: string;
  kind: string;
  term: GlossaryKey;
  means: string | null;
  testID: string;
}): JSX.Element
```

The value and the bracketed kind are siblings in a `View`, never joined inside one `<Text>`. The three sentences sit beneath as a muted `Text`. A null `means` — an unknown value — renders the line and no body.

- [ ] **Step 5: Run and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(today): the five limbs each make their own point"
```

---

### Task 6: The thirty tithis

**Files:**
- Modify: `mobile/src/copy/values.ts` — `TITHI` rewritten, `TITHI_SHORT` added
- Test: `mobile/src/copy/__tests__/values.test.ts`

**Interfaces:**
- Produces: `TITHI_SHORT: Record<string, string>` — the same thirty keys, each a phrase of two to five words with no full stop, for Task 10's paragraph. `TITHI` keeps its name and type; only its sentences change.
- Consumes: the voice rule and the `Point` shape from Task 5.

Two forms are needed because a three-sentence entry cannot sit inside a summary sentence. `TITHI` is what the point shows; `TITHI_SHORT` is what the paragraph inlines. Two parallel tables rather than one table of objects, so `describe(TITHI, name)` and every existing call site keep working untouched.

- [ ] **Step 1: Write the failing test**

Write it parameterised from the start — Tasks 7 and 8 extend the same block rather than copying it.

```ts
const LONG_AND_SHORT: [string, Record<string, string>, Record<string, string>][] = [
  ['tithi', TITHI, TITHI_SHORT],
];

describe.each(LONG_AND_SHORT)('%s', (_name, long, short) => {
  test('the two tables hold the same keys', () => {
    expect(Object.keys(short).sort()).toEqual(Object.keys(long).sort());
  });

  test('every long form reads as three sentences', () => {
    for (const text of Object.values(long)) {
      expect(text.match(/\.(\s|$)/g)?.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('short forms are phrases, not sentences', () => {
    for (const text of Object.values(short)) {
      expect(text).not.toMatch(/\.$/);
      expect(text.split(' ').length).toBeLessThanOrEqual(5);
    }
  });

  test('no two entries say the same thing', () => {
    expect(new Set(Object.values(long)).size).toBe(Object.keys(long).length);
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npm --prefix mobile test -- copy/__tests__/values`
Expected: FAIL — `TITHI_SHORT` is not exported.

- [ ] **Step 3: Write the thirty**

Each long form: what this tithi is, what it favours, what it goes less well for. Shukla Panchami, as the pattern:

```ts
'Shukla Panchami': 'The fifth day of the bright half, with the Moon still filling. Good for learning, money matters and agreements. Not the day to leave something half-finished.',
```
```ts
'Shukla Panchami': 'bright and productive',
```

Where a tithi carries no real caution, write the third sentence about what it is unsuited to rather than inventing a warning. Two sentences is better than a third that is not true; the test's floor is two full stops for exactly that reason.

- [ ] **Step 4: Run and commit**

Run: `npm --prefix mobile test`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(copy): each tithi says what the day is for"
```

---

### Task 7: The twenty-seven nakshatras

**Files:**
- Modify: `mobile/src/copy/values.ts` — `NAKSHATRA` rewritten, `NAKSHATRA_SHORT` added
- Test: `mobile/src/copy/__tests__/values.test.ts`

**Interfaces:**
- Produces: `NAKSHATRA_SHORT`, same keys and same rules as `TITHI_SHORT`.
- Consumes: the parameterised block from Task 6 — add a row to `LONG_AND_SHORT`, do not copy the block.

- [ ] **Step 1: Add `['nakshatra', NAKSHATRA, NAKSHATRA_SHORT]` to `LONG_AND_SHORT`**
- [ ] **Step 2: Run and watch it fail**

Run: `npm --prefix mobile test -- copy/__tests__/values`
Expected: FAIL — `NAKSHATRA_SHORT` is not exported.

- [ ] **Step 3: Write the twenty-seven**

Shravana, as the pattern:

```ts
Shravana: 'The star of listening. Good for study, instruction, advice, and hearing people out properly. Not the day to talk over someone or decide before you have listened.',
```
```ts
Shravana: 'favours listening and study',
```

Several nakshatras carry traditional associations with illness, death or surgery. Anti-goal 4 forbids those sentences outright: say what the star favours, never a consequence to a body or a life. The existing Krittika entry already shows the way — "surgery of the plan rather than the body" — and is the model to follow.

- [ ] **Step 4: Run and commit**

Run: `npm --prefix mobile test`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(copy): each nakshatra says what it favours"
```

---

### Task 8: The twenty-seven yogas and eleven karanas

**Files:**
- Modify: `mobile/src/copy/values.ts` — `YOGA` and `KARANA` rewritten, `YOGA_SHORT` and `KARANA_SHORT` added
- Test: `mobile/src/copy/__tests__/values.test.ts`

**Interfaces:**
- Produces: `YOGA_SHORT`, `KARANA_SHORT`. After this task all four short tables exist and Task 10 can be written.
- Consumes: the parameterised block from Task 6.

- [ ] **Step 1: Add both rows to `LONG_AND_SHORT`**
- [ ] **Step 2: Run and watch it fail**

Run: `npm --prefix mobile test -- copy/__tests__/values`
Expected: FAIL — neither short table is exported.

- [ ] **Step 3: Write the thirty-eight**

Vyaghata and Balava, as the patterns:

```ts
Vyaghata: 'A striking, disruptive combination. Good for cutting through something that has been stuck too long. Not the day for delicate work, haste, or anything where a slip is costly.',
Balava: 'Favourable and energetic. Good for effort that needs strength behind it. Not the day for fine detail or anything that needs a light touch.',
```
```ts
Vyaghata: 'disruptive',
Balava: 'favourable and energetic',
```

The karanas are the likeliest to run out of a third sentence — several are simply favourable. Two sentences there, as Task 6 allows.

- [ ] **Step 4: Run and commit**

Run: `npm --prefix mobile test`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(copy): each yoga and karana says what it is good for"
```

---

### Task 9: The three windows say what they are

**Files:**
- Modify: `mobile/src/ui/WindowList.tsx`
- Modify: `mobile/src/copy.ts`
- Modify: `mobile/src/copy/glossary.ts` — `yamaganda`
- Test: `mobile/src/ui/__tests__/WindowList.test.tsx`

**Interfaces:**
- Consumes: nothing. Produces: nothing.

- [ ] **Step 1: Write the failing tests**

```ts
test('a window still ahead explains itself', async () => {
  await show(WINDOWS, BEFORE_ALL);
  const row = within(screen.getByTestId('window-rahu_kaalam'));
  expect(row.getByText(/About ninety minutes/)).toBeTruthy();
});

test('a window that has ended collapses back to its times', async () => {
  await show(WINDOWS, AFTER_RAHU);
  const row = within(screen.getByTestId('window-rahu_kaalam'));
  expect(row.getByText(copy.todayEnded)).toBeTruthy();
  expect(row.queryByText(/About ninety minutes/)).toBeNull();
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npm --prefix mobile test -- ui/__tests__/WindowList`
Expected: FAIL — the sentence is not rendered.

- [ ] **Step 3: Add the copy and render it**

```ts
todayRahuMeans: 'About ninety minutes of each day, falling at a different hour depending on the weekday. Traditionally avoided for starting anything new, signing, or setting out.',
todayYamagandaMeans: 'Another eighth of the daylight, counted the same way. Traditionally avoided for journeys and for anything you need to carry through to a finish.',
todayGulikaMeans: "The mildest of the three, again an eighth of the daylight. Avoided for beginnings too, though what is done in it is said to repeat — so it's sometimes chosen deliberately for things you want to recur.",
```

Rendered only when `windowStatus(window, now)` is not `'elapsed'`. A card that grows from three compact rows to three rows plus six sentences should not spend half its height explaining windows that are over.

Rewrite the `yamaganda` glossary entry at the same time: its `why` currently explains why the app displays the window rather than what the window means, so the card and the tap would disagree.

- [ ] **Step 4: Run and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(today): the windows say what they are and what they are for"
```

---

### Task 10: The summary paragraph

**Files:**
- Create: `mobile/src/domain/summary.ts`
- Create: `mobile/src/domain/__tests__/summary.test.ts`
- Modify: `mobile/src/screens/TodayScreen.tsx` — render it first
- Modify: `mobile/src/copy.ts`
- Test: `mobile/src/screens/__tests__/Today.test.tsx`

**Interfaces:**
- Consumes: `GRAHA` (Task 1), the three levels (Task 3), `PlainHeading.name` (Task 4), and all four `*_SHORT` tables (Tasks 6-8).
- Produces: `summarise(input: SummaryInput): string`.

**What it may say, and what it may not.** The user asked for a paragraph naming the verdict, the chapter and all five limbs, and no windows, having been shown that joining five limbs into one reading means ordering them and that the engine has no ranking. So: the paragraph orders the limbs by the traditional panchanga sequence — vara, tithi, nakshatra, yoga, karana — which is convention rather than a judgement this app invented, and **joins them with no connective that resolves a disagreement**. No "but", "however", "on balance", "outweighs", "despite". Each limb states its own short form and stops. That is anti-goal 2 respected rather than evaded: the paragraph still places a disruptive yoga beside a favourable karana and lets the reader weigh them, and the app does not weigh for them.

This is the one task permitted to assemble a sentence from parts at runtime, which the user accepted when they chose English-first copy. Keep the joins inside the four templates below, so a later translator faces four shapes rather than ninety-five.

- [ ] **Step 1: Write the failing tests**

```ts
test('the paragraph names the verdict, the chapter and five limbs in order', () => {
  const text = summarise(FIXTURE);
  expect(text).toContain('An ordinary day');
  expect(text).toContain('Shani chapter');
  expect(text.indexOf('Chandra')).toBeLessThan(text.indexOf('Shukla Panchami'));
  expect(text.indexOf('Shukla Panchami')).toBeLessThan(text.indexOf('Shravana'));
  expect(text.indexOf('Shravana')).toBeLessThan(text.indexOf('Vyaghata'));
  expect(text.indexOf('Vyaghata')).toBeLessThan(text.indexOf('Balava'));
});

test('no window is named', () => {
  expect(summarise(FIXTURE)).not.toMatch(/Rahu Kaalam|Gulika|Yamaganda/);
});

test('nothing resolves a disagreement for the reader', () => {
  expect(summarise(FIXTURE)).not.toMatch(/\b(but|however|on balance|outweighs|despite)\b/i);
});

test('a missing limb shortens the paragraph without breaking it', () => {
  const text = summarise({ ...FIXTURE, yoga: null });
  expect(text).not.toMatch(/the yoga is\s*[.;,]/);
  expect(text.trim()).toMatch(/\.$/);
});

test("someone else's day is named, not called yours", () => {
  expect(summarise({ ...FIXTURE, isSelf: false, name: 'Shashi' })).toContain('Shashi is in their');
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npm --prefix mobile test -- domain/__tests__/summary`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Implement `summarise`**

Four templates, filled from the short tables:

```ts
summaryOpenSelf: '{verdict}, and you are in your {graha} chapter.',
summaryOpenOther: '{verdict}, and {name} is in their {graha} chapter.',
summaryDay: '{weekday} belongs to {graha}, {lordShort}, and the tithi is {tithi}, {tithiShort}.',
summaryStars: 'The Moon sits in {nakshatra}, which {nakshatraShort}; the yoga is {yoga}, which is {yogaShort}; the karana is {karana}, {karanaShort}.',
```

A limb whose short form is missing drops its whole clause; a sentence left with no clauses drops entirely.

`{lordShort}` comes from `DAY_LORD_SHORT`, seven entries, written in this task — the fifth and last short table, same rules as the other four, and added to `LONG_AND_SHORT` in `values.test.ts` so the same block checks it.

- [ ] **Step 4: Render it first on Today**

Above the verdict card, in its own `Card` with `PlainHeading name={copy.todaySummaryName}`. No `WhyPanel`: every claim in it is stated again, in full, by the card it came from, so the working is one scroll away rather than one tap.

- [ ] **Step 5: Run and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

```bash
git add mobile/src
git commit -m "feat(today): the day in a paragraph, before the cards that prove it"
```

---

### Task 11: A district and a town are found by typing

**Files:**
- Modify: `jyotish_api/public/routes_places.py:26-44` — the query minimum
- Modify: `mobile/src/places/usePlaceSearch.ts`
- Modify: the district and town steps of the cascade under `mobile/src/places/`
- Modify: `mobile/src/copy.ts`
- Test: `tests/places/test_places.py`, `mobile/src/places/__tests__/`

**Interfaces:**
- Consumes: nothing from earlier tasks. Produces: nothing later tasks need. This task is independent and may run at any point.

**What exists already.** `searchPlaces({ country, state, district, query, offset })` is in the client and the route, and it already scopes a search to one district. The town step simply does not use it — it calls `towns(country, state, district, offset)`, which pages the whole district with no query at all. So the search path is built; what is missing is a field to type into, and one server rule.

**The server rule.** `MIN_SEARCH_LENGTH = 3` is enforced by `_long_enough` as an `AfterValidator` on `SearchText`, so it applies whether or not a district scopes the search. Typing "Ha" in Hassan is a 422 today. The minimum exists to stop a caller walking the whole table by name — but `towns()` already returns a district's places with no query whatsoever, so requiring three characters to *filter* that same scoped list protects nothing. Relax it for a district-scoped search only, and leave the unscoped search exactly as it is.

Districts need no server call at all: a state has at most a few dozen, the step already holds the whole list, and the filter is local.

- [ ] **Step 1: Write the failing server tests**

```python
def test_a_short_query_is_accepted_inside_a_district(client, token):
    body = {"country": "IN", "state": "Karnataka", "district": "Hassan", "query": "Ha"}
    assert client.post("/v1/places/search", json=body, headers=token).status_code == 200


def test_a_short_query_is_still_refused_without_a_district(client, token):
    body = {"country": "IN", "state": "Karnataka", "query": "Ha"}
    assert client.post("/v1/places/search", json=body, headers=token).status_code == 422
```

- [ ] **Step 2: Run them and watch the first fail**

Run: `./.venv/Scripts/python.exe -m pytest tests/places/test_places.py -k query -q`
Expected: the first FAILs with 422, the second PASSes.

- [ ] **Step 3: Move the minimum onto the model**

Drop `AfterValidator(_long_enough)` from `SearchText` and enforce it in a `model_validator` on `SearchRequest` that runs only when `district is None`. The field's type and the OpenAPI shape do not change, so no schema regeneration and no version floor move; confirm that with `npm --prefix mobile run generate` producing no diff.

- [ ] **Step 4: Write the failing client tests**

```ts
test('typing narrows the districts without a request', async () => {
  const api = placesApi();
  await show(api, { country: 'IN', state: 'Karnataka' });
  await fireEvent.changeText(screen.getByTestId('district-filter'), 'has');
  expect(screen.getByText('Hassan')).toBeTruthy();
  expect(screen.queryByText('Gadag')).toBeNull();
  expect(api.districtCalls).toBe(1);
});

test('typing a town searches inside the chosen district', async () => {
  const api = placesApi();
  await show(api, { country: 'IN', state: 'Karnataka', district: 'Hassan' });
  await fireEvent.changeText(screen.getByTestId('town-filter'), 'has');
  await screen.findByText('Hassan');
  expect(api.searchCalls[0]).toMatchObject({ district: 'Hassan', query: 'has' });
});

test('clearing the box returns the full paged list', async () => {
  const api = placesApi();
  await show(api, { country: 'IN', state: 'Karnataka', district: 'Hassan' });
  await fireEvent.changeText(screen.getByTestId('town-filter'), 'has');
  await fireEvent.changeText(screen.getByTestId('town-filter'), '');
  expect(await screen.findByText(copy.placeShowing)).toBeTruthy();
});
```

- [ ] **Step 5: Run and watch them fail, then implement**

Run: `npm --prefix mobile test -- places/__tests__`
Expected: FAIL — neither filter field exists.

The district step filters its held list case-insensitively on substring. The town step switches to `searchPlaces` once the box holds anything, and back to the paged `towns` list when it is cleared. Debounce the town box so a word typed at speed is one request, not six. The dropdowns stay: typing narrows, it does not replace the list.

- [ ] **Step 6: Run both suites and commit**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck && ./.venv/Scripts/python.exe -m pytest -q`
Expected: PASS, aside from the two machine-local failures this repo always has (missing matplotlib; the test that enumerates the in-repo `.venv`).

```bash
git add mobile/src jyotish_api tests
git commit -m "feat(places): a district and a town are found by typing a few letters"
```

---

### Task 12: The voice holds across every sentence

**Files:**
- Create: `mobile/src/copy/__tests__/voice.test.ts`
- Modify: whatever the test catches
- Test: itself

**Interfaces:**
- Consumes: every table the earlier tasks wrote.

This task runs last so it sees all 300-odd sentences at once. The voice rule is worth a gate, not a hope.

- [ ] **Step 1: Write the test**

```ts
const TABLES = { TITHI, NAKSHATRA, YOGA, KARANA, DAY_LORD, PLANET, DIGNITY };

/** Every sentence the app can show, each labelled by where it lives. */
function sentences(): [string, string][] {
  const all: [string, string][] = [];
  for (const [table, entries] of Object.entries(TABLES)) {
    for (const [key, text] of Object.entries(entries)) all.push([`${table}.${key}`, text]);
  }
  for (const [key, text] of Object.entries(copy)) {
    if (typeof text === 'string') all.push([`copy.${key}`, text]);
  }
  return all;
}

/** The keys that break the rule, so a failure names them instead of a count. */
function offenders(pattern: RegExp): string[] {
  return sentences()
    .filter(([, text]) => pattern.test(text))
    .map(([where]) => where);
}

test('nothing predicts', () => {
  expect(offenders(/\byou will\b/i)).toEqual([]);
});

test('nothing commands', () => {
  expect(offenders(/^(Do|Don't|Avoid|Make sure|Be sure)\b/)).toEqual([]);
});

test('nothing shouts or condescends', () => {
  expect(offenders(/!|\bsimply\b|\bjust\b|\beasy\b|\bobviously\b/i)).toEqual([]);
});

test('nothing stacks hedges', () => {
  expect(offenders(/may possibly|might perhaps|could potentially/i)).toEqual([]);
});

test('nothing goes near harm', () => {
  expect(
    offenders(/\b(illness|disease|death|die|dying|lifespan|divorce|infertility|lawsuit|diagnosis)\b/i),
  ).toEqual([]);
});
```

- [ ] **Step 2: Run it**

Run: `npm --prefix mobile test -- copy/__tests__/voice`
Expected: some failures. Each names a sentence to rewrite, not a rule to relax. If a rule genuinely cannot hold for one sentence, the exception is listed in the test by key with a comment saying why — never by weakening the pattern.

- [ ] **Step 3: Fix what it catches, then run everything**

Run: `npm --prefix mobile test && npm --prefix mobile run typecheck`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add mobile/src
git commit -m "test(copy): the voice is a gate, not a hope"
```

---

## What this plan does not do

- **It does not check a single sentence for jyotish accuracy.** Roughly 300 new claims about what a day favours, none citing a source. This is the §10.3 gap in `docs/superpowers/specs/2026-12-09-plain-language-readings-design.md`, and this plan widens it considerably. A reader comparing against Jagannatha Hora remains the only check these have.
- **It does not touch the tab bar icons**, which render as missing-glyph boxes on every tab in the user's device screenshot. Unexamined, and separate work.
- **It does not reconcile two vocabularies.** Spec D8 left the Chart tab's labels traditional while the readings speak plainly; Task 1 makes the graha names Sanskrit on both, narrowing that gap without closing it.
- **It does not verify anything on a phone.** The jest suite renders one text size, no device and no pixels. Every layout change here — the centred names, the points, the longer cards — is unverified until someone looks at it.
