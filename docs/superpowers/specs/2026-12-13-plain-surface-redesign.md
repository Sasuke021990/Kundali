# Plain surface redesign

**Date:** 2026-12-13
**Status:** design agreed, not implemented
**Supersedes nothing.** Extends `2026-12-09-plain-language-readings-design.md`,
whose rule engine and glossary this design re-presents rather than changes.

---

## Understanding summary

A manual test of the app on a phone found three things wrong with its surface,
none of them about the astrology underneath:

- **The reading of the person is buried.** The five life-area cards — the
  plain-language layer the readings spec was written for — live at
  `Chart → Areas`: two levels deep, behind a sub-tab named after a diagram.
  A reader looking for what their chart says about them has to go through a
  chart to find it.
- **The surface speaks a vocabulary the reader came to learn.** Sade Sati,
  Ashtakoota, Gun Milan, Chandrashtama, Tara Bala, mahadasha, navamsha,
  Ashtakavarga, lagna, bindus. 51 glossary entries explain them behind taps,
  which means a newcomer must tap to understand their own reading.
- **Only two cards show their working.** `VerdictBand` and `AreaCard` open to
  their reasoning. The running-period card, the Saturn transits, the notable
  dates and the Match score state judgements and justify none of them.

This design moves the reading to the front, puts a plain sentence on every
claim with the traditional term quiet beneath it, and makes every card that
states a verdict open to the reasons behind it.

**Who it is for:** someone who does not already read charts, without taking
the familiar labels away from someone who does.

**What it is not:** new astrology. No yogas, no shadbala, no further
divisional charts, no engine work of any kind.

---

## Assumptions

Settled by reading the code rather than by asking. Each is a claim that can
be checked, and the design fails if one is wrong.

1. **No new server calls.** Every reason is derivable on the phone from a
   payload the card already holds: `DayVerdict.rungs` is computed on-device,
   `AreaVerdict.supporting/opposing` from the saved chart, the dasha facts
   from the chart the card already read, the kootas from the compatibility
   payload already fetched. The reasoning layer therefore works offline and
   adds no requests.
2. **Offline and privacy behaviour is unchanged.** Each screen keeps serving
   its saved answer and saying how old it is. `console.` stays banned
   throughout `mobile/src`.
3. **English-first.** New copy may assemble phrases at runtime where plain
   English needs it, accepting that the copy layer is rewritten when Hindi or
   Kannada arrives. See *Risks* — this is the decision with the longest tail.
4. **The engine is untouched.** No route changes, no schema changes, so no
   version floor moves and no installed build is refused.

---

## Non-goals

- Adding astrological technique of any kind.
- A second language, or the mechanism for one.
- Redesigning the chart diagrams themselves.
- Reaching `/v1/kp`, which remains built and unreachable from the app.
- Touching `kundli.py`, `compatibility.py`, or any route.

---

## Decision log

### D1 — Today stays the front door, reorganised as a reading of the day

**Decided:** Today remains the first screen, but opens with the day's verdict,
why, the running period and what changes soon. The panchanga and the three
daytime windows drop to a section further down.

**Alternatives:** make the five life areas the home screen; or one scrolling
home holding both.

**Why:** the app is opened more often for "what about today" than for "what
about my life", and Today already loads every payload this ordering needs.
Making the areas the home screen would have put a slower, chart-dependent
screen in front of a reader who may have opened the app for the date.

### D2 — Plain line first, term as a quiet subtitle

**Decided:** every verdict card leads with a plain sentence and carries the
traditional term small and muted beneath it. "Your Saturn chapter runs to
April 2034", with *Mahadasha* underneath.

**Alternatives:** plain only, with the term appearing solely inside the
reasoning panel; or keep the term as the heading and add an inline gloss.

**Why:** it serves both readers at once. A newcomer reads the line and never
needs the term; a practitioner still sees the label that matches their other
tools. The cost is a second line on every card.

**Consequence worth naming:** this fixes an accessibility defect for free. A
node cannot be both `accessibilityRole="header"` and a button, which is why
the accessibility pass had to leave `DashaCard` and `DashaTimeline` unheaded —
their titles were wrapped in `Term`. With the plain line as the heading and
the term as a sibling button beneath, both cards become navigable by heading
and neither loses its glossary link.

### D3 — Every card that states a verdict opens to its reasoning

**Decided:** Today's day verdict, the running period, the Saturn transits, the
notable dates, the Match score and the area cards all carry the same "Why
this?" affordance. The panchanga, the windows and the raw tables do not —
they state figures, not judgements, so they have nothing to justify.

**Alternatives:** readings only, leaving the almanac and Match alone; or one
"how this was worked out" link per screen rather than per card.

**Why:** a reader learns one gesture and it always pays off. A per-screen link
makes them find their claim in a longer page.

### D4 — The five life areas get their own tab; Profiles leaves the tab bar

**Decided:** tabs become Today, Reading, Chart, Future, Match. Profiles moves
to a screen reached from the `ProfileSwitcher` already present in every
header.

**Alternatives:** put the areas on Today below the day's reading; or leave
them inside Chart and rename that tab.

**Why:** the switcher already does the thing a reader needs often — change
person — so the tab was spending a slot on the thing they need rarely:
managing profiles. Each reading gets its own screen without a sixth tab.

### D5 — Chart flattens to one scrolling screen

**Decided:** the four-button sub-tab control goes. One scroll: style toggle
and diagram, planet table, navamsha, Ashtakavarga.

**Why:** the sub-tabs were the literal cause of "having to navigate through
charts". With Areas lifted out, three of the four were diagrams of the same
chart and did not need to be mutually exclusive.

### D6 — Future gets the same treatment

**Decided:** the timeline, the Saturn transits and the notable dates each
carry a plain line, a quiet term and a reasoning panel.

### D7 — Match opens on the score alone

**Decided:** the 36-point card gets the panel; the eight kootas do not get
eight panels of their own.

**Why:** the eight kootas *are* the score's reasoning. Nine panels collapse
into one, and the card is honest about where its number came from.

### D8 — Chart keeps its traditional labels

**Decided:** lagna, navamsha, Ashtakavarga, bindus and the sign and nakshatra
names stay exactly as they are.

**Alternatives:** apply D2's plain-line rule to the table headings and section
titles; or drop the Sanskrit from the chart entirely.

**Why:** the diagrams are for a reader who already reads charts, and a
practitioner checking against Jagannatha Hora needs the words that match it.

**Known cost, accepted:** the app now carries two vocabularies — plain on the
readings, traditional on the diagrams. This is a decision, not an oversight.

### D9 — Two shared components, not one shared card

**Decided:** `PlainHeading` and `WhyPanel`, dropped into cards that keep their
own bodies.

**Alternatives:** one `Verdict` card wrapper that every card is rebuilt on; or
a reasons registry keyed by verdict id.

**Why:** the thing that must be uniform is the gesture, and one component
implementing it makes it uniform. The bodies — a 36-point tally, a five-rung
ladder, a nine-row timeline, a band, a date list — differ for good reasons,
and a wrapper would force them into one shape. A registry is YAGNI at six
call sites.

**Known cost:** consistency rests on review rather than on the type system. A
new card can forget to include either component.

---

### D10 — Each area card says what its band means for that area

**Decided:** the five generic band notes are replaced by 25 sentences, one
for every area at every band. The sentence becomes the card's heading; the
band word drops to the quiet line beside the rank.

**Alternatives:** keep the five generic notes; or hold five area words and
five band shapes and join them at runtime.

**Why:** the current note explains the tally, not the area.
`areaFavourableNote` reads "Most of what the app reads here points one way,
and some of it the other" — the same sentence on all five cards, saying
nothing about money, work or home. A reader learns how the band was
computed rather than what it means for them.

**Why 25 whole sentences and not 10 pieces:** "Mostly good for {area}"
cannot be joined in Hindi or Kannada without the word order breaking, and
the roughly 400 rule sentences already in the app are whole. Ten pieces
would be the one part a translator has to unpick. The set is deliberately
parallel in shape, which makes it easy to review and to keep consistent,
but that parallelism is not enforced by assembling it.

**Known cost:** 25 copy keys where there were 5, and a sentence that wraps
to two lines on a small phone at the largest text size. A sentence cannot
be both specific and short.

**Vocabulary:** these sentences say "rules", never "signs". In a Vedic app
"sign" means rashi, and the same card already reads "Based on {n} rules".

**Anti-goal 4:** plain wording removed the need for special cases. "takes
effort here" is safe for every area, so Self and vitality and Partnership
read like the rest — nothing approaches illness, lifespan or a
relationship ending.

---

## Design

### Navigation

Tab bar: **Today · Reading · Chart · Future · Match**.

**Profiles → header.** `ProfileSwitcher` already sits in every screen header
and already switches person. What the tab added was *managing* profiles —
add, edit, delete, mark as mine — which becomes a screen reached from the
switcher itself. `/profile/new` and `/profile/[id]` are untouched, so
`leaveForm` keeps working for both and the first-run redirect keeps its
target.

**Reading tab** is `AreasScreen` lifted out of `ChartScreen`. It already takes
`profile`, `chart` and `timing` and fetches its own forecast, so lifting it
means giving it the shell `ChartScreen` currently provides: the saved-chart
read, the "nothing on the phone yet" case, the staleness line. Extract that
shell as a `ChartGate` resolving `profile → chart → timing` and rendering
children, used by both tabs, rather than copying it.

**Chart** drops the `Tabs` control and the `tab` state; `division` stops being
derived from a tab and becomes part of what the page renders in order.

**Today** reorders what it already loads. No data changes.

### The two components

```ts
interface PlainHeadingProps {
  /** The whole claim, in plain words. Renders as the card's heading. */
  line: string;
  /** The term for it, quiet beneath. Tappable against the glossary. */
  term?: GlossaryName;
}

interface WhyPanelProps {
  /** What the app read, each in plain words. */
  reasons: Reason[];
  /** Rules pointing the other way; left out, the panel shows none. */
  against?: Reason[];
  testID: string;
}

interface Reason {
  claim: string;
  term?: GlossaryName;
}
```

`WhyPanel` owns the whole affordance: the pressable, its label, the
open/closed state, the testID convention. `EvidenceList` stops being a
component the cards import and becomes the row renderer inside it, so the area
cards' supporting/opposing split survives as `reasons` and `against`.

`WhyPanel` fetches nothing. A card that cannot produce its reasons without a
request does not get a panel.

### Where each card's reasons come from

No card needs new computation. Two were built for this before the panel
existed.

| Card | Reasons |
|---|---|
| Day verdict | `DayVerdict.rungs` — "every rung the ladder could answer, in order, with the outcome of each". Its own docstring says it exists so the reader can be shown the whole order with the deciding row marked. |
| Area cards | `AreaVerdict.supporting` / `.opposing`, already `Rule[]`. |
| Running period | What the chapter runs on, whether its lord is strong in this chart, the soonest change and who takes over — all three already rendered in the card body, moving into the panel. |
| Saturn transits | The phase and Saturn's sign relative to the natal Moon, both in the payload the card renders. |
| Notable dates | The classification itself: friction is a Naidhana or Vipat Tara Bala day, peak is Sadhana without Chandrashtama, plus combustion and Chandrashtama spans. |
| Match score | The eight kootas with their scores and values, plus any standing dosha. |

Several cards get **shorter** on the surface: the running period's three
explanatory lines and the Match card's koota list move behind the tap, leaving
a plain claim. That is the redesign working.

`AreaBand` already refuses to say which of two rules wins — the band "reports
how far they agree". The panel inherits that: it shows both sides and names
neither a winner. This keeps anti-goals 1 and 2 of the readings spec.

### Edge cases

- **A card with no reasons** — an ordinary day where no rung fired, an area
  with zero rules, a match with no dosha. `WhyPanel` renders no affordance at
  all when `reasons` and `against` are both empty. A tap that opens nothing is
  worse than no tap. `AreaCard` already guards this way (`open && count > 0`).
- **A reason whose term is absent from the glossary.** `Term` looks up
  `GLOSSARY` by name; a missing entry must render the word plainly rather than
  throw. New reasons will name techniques the glossary has not covered.
- **Deleting the last profile from the new Profiles screen.** That screen sits
  outside the tab bar, so the tabs-layout redirect does not fire while the
  reader is on it; they return to the tabs and are sent to the form then.
  Correct, but it means the empty Profiles screen is briefly reachable, so it
  keeps its own empty sentence.
- **Chart flattening changes what renders.** Ashtakavarga previously rendered
  only when its tab was chosen; flattened, it always renders. No new request —
  the table rides inside the chart payload — but the screen gets heavier.

### Testing

- One file for `WhyPanel`: opens, closes, renders nothing when both lists are
  empty.
- Per card: the plain line renders, the term subtitle renders, the panel holds
  that card's own reasons.
- One navigation test: five tabs by name, Profiles absent from the bar, the
  switcher reaching the list.
- The two accessibility assertions the earlier pass had to skip —
  `DashaCard` and `DashaTimeline` as headings — become real assertions.
- A test that a `Reason` naming an unknown glossary term still renders.
- Every area renders its own line at its own band, and no two areas share a
  line — the parallel shape makes a copy-paste slip easy and invisible.
- The five deleted band notes are gone from `copy.ts`, not merely unused.

---

## Risks

1. **The translation decision has the longest tail.** §11 of the readings spec
   requires whole sentences with placeholders, never fragments joined at
   runtime, because Hindi and Kannada word order does not survive joining. D3
   relaxes that for new copy. The roughly 400 existing rule sentences still
   follow the rule, so the copy layer becomes mixed, and a second language
   means rewriting the part that does not. **Mitigation:** keep whole
   sentences wherever it costs nothing — which is most places — and allow
   fragments only where plain English genuinely needs them.
2. **Consistency by convention.** D9 accepts that a new card can omit either
   component. **Mitigation:** the per-card tests above, and a note in the
   plan's review focus.
3. **Two vocabularies.** D8's accepted cost. A reader who moves from Reading
   to Chart meets a different register.
4. **Surface copy roughly doubles**, and none of it has been reviewed for
   astrological accuracy — the readings spec's §10.3 gap, still open, now
   applied to more sentences.
5. **Today gets longer.** Four sections above the almanac. If it scrolls too
   far on a small phone, the ordering in D1 is the thing to revisit, not the
   content.

---

## Open questions for implementation

- Does the Profiles screen keep its own route, or render inside the switcher's
  sheet? The former is simpler and keeps `leaveForm` untouched.
- Does the Reading tab load its forecast eagerly on open, or on first scroll
  to a card that needs it? Eager is simpler and matches what `AreasScreen`
  does inside Chart today.
- The Self and vitality sentences say "your energy", which carries weight the
  area's own name does not. If that pair reads wrong, the area name is the
  thing to change, not the 5 sentences.

---

## Appendix: the 25 area lines

The card heading, by area and band. The band word stays as the quiet line
beneath, beside the rank.

| Area | Band | The line |
|---|---|---|
| Money and income | Strongly supported | Your chart is clear about money. Every rule points the same way. |
| Money and income | Favourable | Mostly good for money. A few rules point the other way. |
| Money and income | Divided | Your chart is split on money. Some rules help, some do not. |
| Money and income | Nothing notable | Your chart says nothing about money, either way. |
| Money and income | Under strain | Money takes effort here. More rules point against than for. |
| Career and standing | Strongly supported | Your chart is clear about work. Every rule points the same way. |
| Career and standing | Favourable | Mostly good for work. A few rules point the other way. |
| Career and standing | Divided | Your chart is split on work. Some rules help, some do not. |
| Career and standing | Nothing notable | Your chart says nothing about work, either way. |
| Career and standing | Under strain | Work takes effort here. More rules point against than for. |
| Home and family | Strongly supported | Your chart is clear about home. Every rule points the same way. |
| Home and family | Favourable | Mostly good for home life. A few rules point the other way. |
| Home and family | Divided | Your chart is split on home. Some rules help, some do not. |
| Home and family | Nothing notable | Your chart says nothing about home, either way. |
| Home and family | Under strain | Home takes effort here. More rules point against than for. |
| Partnership | Strongly supported | Your chart is clear about partnership. Every rule points the same way. |
| Partnership | Favourable | Mostly good for partnership. A few rules point the other way. |
| Partnership | Divided | Your chart is split on partnership. Some rules help, some do not. |
| Partnership | Nothing notable | Your chart says nothing about partnership, either way. |
| Partnership | Under strain | Partnership takes effort here. More rules point against than for. |
| Self and vitality | Strongly supported | Your chart is clear about your energy. Every rule points the same way. |
| Self and vitality | Favourable | Mostly good for your energy. A few rules point the other way. |
| Self and vitality | Divided | Your chart is split here. Some rules help your energy, some do not. |
| Self and vitality | Nothing notable | Your chart says nothing about your energy, either way. |
| Self and vitality | Under strain | Your energy takes effort here. More rules point against than for. |
