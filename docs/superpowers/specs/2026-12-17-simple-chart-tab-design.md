# A simple Chart tab

Date: 2026-12-17. Branch: `claude/chart-details`. Status: design agreed, not yet built.

## Understanding summary

- **What.** The Chart tab becomes one short page of four cards, each with a
  large centred name like Today and Reading: Birth chart, At birth, Strengths,
  Right now. (The user moved the picture to the top after the first build.)
- **Why.** An ordinary user opening the tab met a dozen sections full of
  astrology words and felt lost. The page should be something they want to
  read.
- **Who.** Anyone, with no astrology knowledge.
- **Removed from view.** The planets list, the navamsha picture and list, all
  nine planets now, the three ashtakavarga tables (points by sign, crossing
  now, points each planet gives), and how the chart was worked out.
- **Not changing.** The server and its calculations; the Today, Reading and
  Future tabs; checking the engine against Jagannatha Hora, which compares the
  server's answers and never used these screens.

## Assumptions

- No new server calls. Every card reads the saved chart or Today's saved
  timing answer, which the tab already receives. The page works offline.
- No new personal data is stored, sent or logged.
- About 53 new texts: 51 traditional descriptions and plain names for houses
  5 and 9. The existing wording rules check them all. An astrologer has not
  checked them; the pull request says so.
- On someone else's chart nothing says "your".
- Planet names stay Sanskrit only, with no English in brackets.

## Decision log

| # | Decided | Alternatives | Why |
|---|---|---|---|
| 1 | Detailed parts leave the app's view | Details behind a "See full details" button; a Simple/Detailed switch | The user's choice: a normal user should not meet them at all. Jagannatha Hora checks use the server, not the screen. |
| 2 | Keep four parts: key facts, the picture, strengths, planets now | Fewer parts | The user wanted all four. |
| 3 | One scrolling page, one card per part | Buttons that switch sections; sections that open and close | Matches Today and Reading. |
| 4 | Each key fact gets one short traditional description | Definitions only; both | Gives the reader something about the person, worded as tradition. |
| 5 | Strengths name parts of life only | Top and bottom signs with points; all 12 signs | Simplest for a normal reader. Overlap with Reading accepted. |
| 6 | Right now shows Guru, Shani, Rahu and Ketu in words | All nine; signs and house numbers | Slow planets stay true for months; fast ones date in days. |
| 7 | Keep the hidden parts' code; delete their tests | Delete code and tests; keep both | The user's choice: code ready to reuse. Cost: only the type checker guards it. |
| 8 | Planet names Sanskrit only | English in brackets the first time | The user's standing rule. |
| 9 | House 5 is "learning and creativity", not "children and creativity" | "children and creativity" | "Least support: children" would read as a statement about having children, which anti-goal 4 forbids. |

## Design

### The page

Top to bottom, under the unchanged title, profile switcher and notices:

1. **Birth chart**: the picture, the North / South buttons, the short-names
   key, and the exact-birth-time note when it applies. Tapping a box opens the
   same house sheet as now.
2. **At birth**
3. **Strengths**
4. **Right now**

`ChartScreen` stops placing `PlanetTable`, `NavamshaDetails`, the D9
diagram and its notice and house sheet, `PlanetsNow`, `AshtakavargaTable` and
`HowWorkedOut`. A comment there names them so they can be put back. Their
files stay; their tests are deleted.

### At birth

Three rows: a muted label, the value, one sentence of tradition, and the term
to tap.

| Label | Value (Asha) | Sentence (Asha) | Term |
|---|---|---|---|
| Rising sign | Pisces | Tradition links Pisces rising with a gentle, imaginative manner. | Lagna |
| Chandra sign | Gemini | Tradition reads Chandra in Gemini as a quick, curious mind. | Rashi |
| Birth star | Ardra | Tradition links Ardra with storms that clear the air: effort, change and renewal. | Nakshatra |

- The degree, pada, ruler and definition sentences leave the card; the term
  sheet still explains each word.
- The rising sign describes manner, the Chandra sign mind and feeling, the
  star its traditional image.
- Every sentence begins with tradition, and is positive or neutral. Stars
  with dark images (Ashlesha, Mula and others) take their neutral side and
  never warn.
- The texts live in one new copy file as three tables, typed so a missing
  sign or star fails the build. A name the tables lack shows with no
  sentence.

### Strengths

- Each house takes the sarvashtakavarga points of its sign, counting signs
  from the rising sign.
- The card names the two houses with the most points under "Most support" and
  the two with the fewest under "Least support". A tie at either edge goes to
  the lower house number.
- Each line is the plain house name with the house in small muted text:
  "Earnings and what you keep (second house)". No points, no sign names.
- One line above says where it comes from; the Ashtakavarga term sits below.
- No ashtakavarga in the chart: no card.
- House names are Reading's `HOUSE_HEADING`, plus house 5 "learning and
  creativity" and house 9 "fortune and teachers". Houses 6, 8 and 12 keep
  their neutral names.

Asha: most support, houses 2 and 11 (35 each); least, houses 3 and 5 (22
each).

### Right now

- "As of {date}", the date Today last worked out the day.
- One sentence each for Guru, Shani, Rahu and Ketu:
  "Guru is passing through the sixth house: daily work and obstacles."
  Houses count from the rising sign, so they match the picture.
- No retrograde or combust marks, no term.
- A closing line: "The Future tab has the dates each one moves on."
- No saved timing: "This appears once Today has worked out the day."

Asha (7 December 2026): Guru 6, Shani 1, Rahu 11, Ketu 5.

## Testing

- Delete the tests of hidden parts: `PlanetTable.test.tsx`, the planet,
  navamsha, planets-now and worked-out cases in `ChartDetails.test.tsx`, and
  the `ChartScreen` cases for the planets list, retrograde and combust words,
  navamsha, the ashtakavarga tables and the old section order.
- New tests:
  - At birth shows each fact's sentence; an unknown name shows none.
  - The three tables hold 12, 12 and 27 entries and pass the voice gate.
  - Strengths: top two and bottom two, the tie rule, no card without data.
  - Right now: the four sentences, the date, the message without timing.
  - The Chart tab shows exactly the four cards in order, and none of the
    hidden parts.
- Full suite and type check before committing; print the tab's text for
  review.
- Not covered: a phone, and an astrologer's reading of the 51 sentences.
