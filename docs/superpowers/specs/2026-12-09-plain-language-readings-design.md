# Plain-language readings — design

**Date:** 2026-12-09
**Status:** awaiting approval
**App:** GrahaGanita (`mobile/`), against the public API in `jyotish_api/public/`

## 1. Intent

The app computes correctly and explains nothing.

A user who does not already know jyotish opens Today and reads `Tithi — Shukla
Ashtami`, `Running period — Saturn-Moon-Saturn`, and an Ashtakavarga grid of
bare numbers. Every figure is right and none of it means anything to them. The
app shows vocabulary, not meaning.

The server is already better than the app at this. `/v1/timing` returns
`transit_potency`, `tara_bala` and `is_tara_favorable`; `/v1/forecast` returns
`is_favorable` and `risk_flags` per day; `/v1/kundli/chart` returns `dignity`,
`lord_of_houses` and `aspected_houses`; the saved chart carries `navamsha_d9`
and `ashtakavarga` inside it. A grep of `mobile/src` finds every one of those
fields only in `api/generated/contract.ts` — **no screen or component reads any
of them.** We built a backend that explains itself and a frontend that prints
the raw labels and discards the explanation.

This design closes that gap in two phases: first every number on screen gains a
word, then the chart speaks about five areas of life — without the app ever
making a claim it cannot attribute to one named rule.

## 2. Goals

1. No number appears on screen without a word next to it.
2. Each screen says what the day or the period is **for**, with dates.
3. Five life areas, each with a verdict, prose, and the rules behind it openable.
4. Each area says whether it is **live now** (the current period lord is tied to
   it) and what is **coming** (a planet arriving, a period changing).
5. Areas ranked against each other, 1 to 5.
6. Every sentence traces to exactly one rule, and every rule can be opened and
   read.
7. Coverage of the engine's value sets is provable, not assumed.
8. Everything that can work offline does. One exception, stated: the *coming*
   markers (§6.6) need a forecast, and are simply absent until one is cached.
9. The structure permits translation later.

## 3. Non-goals

- No prose generated at runtime. No model in the app. (See §5, approach D.)
- No classical per-combination corpus (the ~1,500-statement route).
- No remedies: no gemstones, rituals, mantras or donations.
- No second language in this work. The structure must allow one; the content is
  English only.
- No new ephemeris or root-finding work. Contract changes are re-shaping what
  the engine already computes (§7). The two candidates that *would* need new
  calculation were weighed, and both stay out (§10.1, §10.2).
- Areas 6 to 12 are not in this work (§8).

## 4. Anti-goals

Things that would make this a failure even if it shipped and worked:

1. **A hidden priority table.** Any code that decides which of two
   contradicting rules wins, invisibly. Where precedence exists it is written
   down, printed, and justified (§6.3).
2. **Confident prose where the rules disagree.** A divided area must read as
   divided.
3. **A sentence the user cannot trace to a rule.**
4. **Advice near harm.** No sentence about illness, death, lifespan, divorce,
   infertility, or legal and medical decisions. Rules that touch those houses
   describe the placement, never the consequence.
5. **Length mistaken for information.** More degrees, more Sanskrit, longer
   paragraphs.
6. **Two words for one thing.** The app never invents a band label where the
   server already has one (§6.2).

## 5. Approaches considered

**A — The day advises, the chart describes.** Verdicts everywhere actionable;
on the Chart tab, each area is a *list of findings* with a supports/against
tally and no prose. Keeps the promise absolutely — there is no combining logic
to defend. Rejected because it never reads like prose: the user gets a
scoreboard, which answers "what do the rules say" but not "what does this
mean".

**B — Confidence from agreement. → chosen.** Same rule corpus, but the app does
combine, and what decides how confidently it speaks is *how many rules agree* —
a number shown to the user. Where rules point one way, prose. Where they
conflict, the app prints the disagreement instead of choosing. Carries one
stated assumption: **all rules count equally.** That is a simplification —
classically a planet's dignity outweighs a distant aspect — and it is shipped
visibly, printed in the app, with the rule list one tap away. It is not a
hidden priority table.

**C — The full classical corpus with sourcing.** ~1,500 statements
(planet×house, planet×sign, house-lord×house, aspects, conjunctions, dasha
pairs), each tagged with its source text, the app resolving nothing. Rejected
for now: months of writing plus a jyotish reviewer, highest store risk, and it
needs the per-area rule set built first anyway. B grows into this if it is ever
wanted.

**D — A small model on the phone to summarise.** Six GGUF models (360M to 1.5B,
3.2 GB total) already sit in `models/` in the main checkout. Considered as a
*rewrite* layer: rules fire, text is assembled deterministically, the model
polishes it, output cached and validated against the input facts. Workable, and
at these model sizes it is the only honest use — a 0.8B cannot weigh Mars
exalted in D1 against Mars debilitated in D9 and would confabulate if asked.
**Dropped by the user's decision on 2026-12-09.** Cost that drove it: leaving
the managed Expo workflow for a dev client and EAS builds, a ~718 MB first-run
download, 15–40 s per paragraph on a mid-range phone, and an output validator —
all on top of the deterministic text, which is needed as the fallback
regardless. If it is revisited, it goes on top of this design unchanged.

## 6. The design

### 6.1 Two layers

| | Phase 1 — verdict | Phase 2 — reading |
|---|---|---|
| Unit | a template per value | a rule per condition |
| Answers | "what does this word mean, and is it good?" | "what does my chart say about X?" |
| Lives in | `mobile/src/copy/` | `mobile/src/domain/rules/` |
| Strings | ~175 values + ~40 glossary terms | ~200–260 |

#### The verdict layer

One sentence per value of every closed set the API can return:

| Set | Count | Closed in contract today? |
|---|---|---|
| Signs | 12 | yes (enum) |
| Nakshatras | 27 | yes (enum) |
| Planets / dasha lords | 9 | yes (enum) |
| Tithi names | 30 | **no — plain string** |
| Yoga names | 27 | **no** |
| Karana names | 11 | **no** |
| Day lords | 7 | **no** |
| Dignities | 4 (see §10.1) | **no** |
| Tara Bala states | 9 | **no** |
| Transit potency bands | 5 | **no** |
| SAV bindu bands | 5 | **no** — `sav_potency` exists server-side |
| Sade Sati phases | 3 + inactive | **no** |
| Inauspicious windows | 3 | n/a (field names) |
| Flags (combust, retrograde, vargottama, Chandrashtama, rikta, bhadra) | ~6 | yes (booleans) |

≈ 175 strings, and that is the complete set, not a sample.

The right-hand column is the important finding: **exactly the fields that carry
meaning are untyped strings in the contract.** Signs and nakshatras are enums,
so `Record<Sign, string>` makes a missing sentence a compile error. Tithi,
dignity, Tara Bala and the potency bands are not, so the app cannot prove it
covers them. §7 closes this.

#### The glossary

One keyed store, `mobile/src/copy/glossary.ts`, holding two sentences per term:
what it is, and why it is on screen. Bounded by what the app actually renders —
roughly 40 terms (tithi, nakshatra, yoga, karana, dasha and its three levels,
bindu, benchmark, exalted, own sign, debilitated, combust, retrograde,
vargottama, lagna, house, aspect, Rahu Kaalam, Gulika, Yamaganda, Chandrashtama,
Tara Bala, Sade Sati, the three Saturn cycles, navamsha, D1, D9, …).

**`Rule.explain` is a glossary key, not its own string.** Phase 2's third tap
resolves through this store, so a term is written once and reached from
wherever it appears. This is why Phase 1 must land first (§8).

#### The reading layer

A rule is a condition over the saved chart plus one sentence:

```ts
type Direction = 'supports' | 'against';

interface Rule {
  /** Stable, shown in the evidence list and used in tests. */
  id: string;
  area: AreaId;
  /** The house this instance was generated for. */
  house: HouseNumber;
  direction: Direction;
  /** True when this rule fires for this chart. */
  applies(facts: ChartFacts): boolean;
  /** One whole sentence with {placeholders}. Never a fragment. */
  sentence: string;
  /** A key into the glossary store. */
  explain: GlossaryKey;
}
```

`ChartFacts` is derived once from the **saved chart alone** — `navamsha_d9` and
`ashtakavarga` are embedded in `NatalChart`, so no extra call is needed — plus
the cached timing response for the two dasha lords. Memoised per profile:

```ts
interface ChartFacts {
  occupants: Record<HouseNumber, PlanetName[]>;
  lordOf: Record<HouseNumber, PlanetName>;
  housesRuledBy: Record<PlanetName, HouseNumber[]>;   // lord_of_houses
  aspectsOnto: Record<HouseNumber, PlanetName[]>;     // aspected_houses
  dignity: Record<PlanetName, Dignity>;
  d9Dignity: Record<PlanetName, Dignity>;
  vargottama: Record<PlanetName, boolean>;
  combust: Record<PlanetName, boolean>;
  retrograde: Record<PlanetName, boolean>;
  bindusBySign: Record<Sign, number>;
  signOfHouse: Record<HouseNumber, Sign>;
  mahadashaLord: PlanetName;
  antardashaLord: PlanetName;
}
```

Every field exists in the v1 contract today. **No new calculation is needed for
the reading layer.**

### 6.2 Bands come from the server

Wherever the engine already labels something — `sav_potency` (5 bands),
`transit_potency` (5), `tara_bala` (9), Sade Sati phase — the app renders *that*
label's sentence and never computes its own threshold. Anti-goal 6. The app's
only job is turning the server's code into English (§7, change 1).

### 6.3 Two kinds of verdict, and why they differ

**Areas get a tally.** Life areas are where the classical rules genuinely
contradict each other, and no accepted precedence settles them — which is why
approach B counts instead of ranking. With `s` = rules supporting, `a` = rules
against, and `r = s / (s + a)`, checked in order:

| # | Condition | Band | Prose? |
|---|---|---|---|
| 1 | `s + a == 0` | quiet ○○○○ | no — "nothing notable" |
| 2 | `0.4 <= r <= 0.6` | divided ●●○○ | **no — print both sides** |
| 3 | `a == 0` and `s >= 3` | strong ●●●● | yes |
| 4 | `r > 0.6` | favourable ●●●○ | yes |
| 5 | `r < 0.4` | under strain ●○○○ | yes, hedged |

Row 2 is anti-goal 2 made mechanical: a near-tie never gets a confident
paragraph. Every band shows `based on N rules` with the list one tap away.

**The ratio, not the raw counts, is deliberate.** Areas cover different numbers
of houses (§6.6), so a raw `s − a` would make Money (three houses) outrank Home
(one) structurally, and the user would read that bias as "1st of 5".

**The day gets a precedence ladder.** Days are different: the tradition *does*
give an accepted order, and a tally would be the wrong model — Chandrashtama is
not outvoted by three mild positives. So Today's band is a written, printed
ladder over the day's facts, first match winning:

| Order | Condition | Band |
|---|---|---|
| 1 | Chandrashtama | avoid deciding |
| 2 | Tara Bala is Naidhana or Vipat | mixed |
| 3 | A window is running now | mixed, with the end time |
| 4 | Mercury or the Moon combust | mixed, narrowed to what it touches |
| 5 | Tara Bala is Parama Mitra, Sampat or Kshema | good |
| 6 | otherwise | ordinary |

This is a precedence table, not a hidden one: it appears in the app under *Why*,
in this order, with the matched row named. It is **not** the Phase 2 rule
engine, so Phase 1 ships no combiner that Phase 2 replaces.

**No profile saved.** Today is the launch screen and works with no profile —
`TodayScreen.tsx` renders panchanga alone. Rows 1, 2 and 4 of the ladder need a
chart. With no profile the app evaluates rows 3, 5 and 6 only, from panchanga
facts, and the band carries one line: add birth details to see how the day sits
against your chart.

### 6.4 Ranking

Sort areas by `r` descending; tie-break on the bindus of the area's primary sign
descending, then primary house ascending so the order is stable. Shown as
`2nd of 5`.

The user chose on 2026-12-09 to **show the ranking plainly**, including last
place. Anti-goal 4 constrains how a low-ranked area may be worded: it describes
placements, never consequences.

### 6.5 Rule families

Nine families, instantiated **per house** rather than per area:

1. an occupant's dignity
2. an occupant combust or retrograde
3. the house lord's dignity
4. where the house lord went
5. aspects onto the house
6. the bindu band of the house's sign
7. D1 and D9 agreeing or disagreeing about the lord or an occupant
8. two or more occupants together
9. the current period lord tied to the house

Phase 2 covers five areas over nine houses (§6.6), so nine families × nine
houses ≈ **100–130 rule instances**. (Earlier figures of "150 rules / 500
sentences" were estimates for twelve areas, and "45–60" wrongly assumed one set
per *area*. These are derived and replace both.)

### 6.6 Areas, and live / coming

| Area | Primary house | Folded in |
|---|---|---|
| Self and vitality | 1 | 6 (effort, rivals) |
| Money and income | 2, 11 | 12 (outgoings) |
| Home and family | 4 | — |
| Career and standing | 10 | 3 (skill) |
| Partnership | 7 | 8 (shared matters) |

Houses 6, 8 and 12 get no cards of their own, deliberately: honest template text
for illness, upheaval and loss is the hardest to write and the easiest to do
harm with, and a daily-use app needs it least. Their rules exist only as
modifiers inside the areas above, under anti-goal 4. Houses 5 and 9 arrive after
Phase 2 as ordinary additions.

- **Live:** the area's primary house is occupied or ruled by the mahadasha lord
  → `active now`; by the antardasha lord → `active this sub-period`; both → the
  former. Everything else is dormant. One rule, and it is what separates a
  reference page from something worth opening.
- **Coming:** `/v1/forecast` `sign_changes` map `to_sign` to a house of this
  chart, and that area carries the date; period transitions map via the incoming
  lord's houses (§7, change 3). The Future tab is a stub today and `ApiClient`
  has no forecast method, so **the forecast call and its 90-day cache are Phase
  1 work** (§8), alongside Stage 2's Future tab. Until a forecast is cached
  there are no coming markers — goal 8's stated exception.

### 6.7 Screens

Today, Chart and the Stage 2 Future tab keep their structure. What changes:

- **Today:** the §6.3 band, one line on what the day is for, an expandable *Why*
  showing the ladder and the matched row, then today's existing detail rows each
  with a word attached.
- **Chart → Ashtakavarga:** the server's `sav_potency` bands and a benchmark
  sentence replace the bare grid. The transiting-planet potency comes from
  `transit_filter_status`, which covers four planets (Jupiter, Saturn, Rahu,
  Ketu) — so the section is headed as those four, not "the major planets". The
  Chart tab makes no network call today; it reuses Today's cached timing when
  present and shows the natal grid alone when not.
- **Chart → new Areas section:** five cards, ranked, each with band, prose or
  the divided view, live/coming markers, and the evidence list.
- **Period card:** what the chapter is, whether its lord is strong in this
  chart, and the next change with its date.

Card layout and component structure are the builder's (§9).

## 7. Contract changes

All in `jyotish_api/public/`, all re-shaping values the engine already computes.

**1. Split every interpreted field into a code and let the app own the words.**
Today these mash a code and its English gloss into one string:

| Field | Today | Becomes |
|---|---|---|
| `tara_bala` | `"Vipat (Obstacles / Unplanned losses)"` | `"VIPAT"` |
| `transit_potency` | `"Very High (Protected)"` | `"VERY_HIGH"` |
| `day_lord` | `"Moon (Monday)"` | `"MOON"` |
| `sade_sati.current_phase` | `"Rising (12th)"` | `"RISING"` |
| tithi / yoga / karana names | plain strings | `Literal` unions |
| `dignity`, `sav_potency` | plain strings | `Literal` unions |

Returning the gloss as well is harmless, but the app must not render it: the
words are the app's, or they cannot be templated or translated. This is also
what makes Phase 1's coverage provable rather than asserted.

**2. `risk_flags` become objects, not strings.** Each entry is a code plus its
parameters, because at least one is parameterised —
`"COMBUSTION (Mercury, Venus within solar orb)"` — and a bare code loses the
planets the sentence needs:

```python
class RiskFlag(BaseModel):
    code: RiskCode              # enum
    planets: list[PlanetName] = []
```

**3. Dasha dates and the next lords.** `/v1/timing` returns only the current
triple. Add start and end dates per level **and the next period's lords**, so
the period card can say *next change 12 Feb 2027 → Mercury* beyond the
forecast's 90-day horizon. The app must not walk the Vimshottari order itself:
duplicated in the app, it can disagree with the server.

**4. `transit_filter_status` becomes a list.** It is keyed by composite strings
(`"Jupiter_in_Pisces"`) typed `dict[str, TransitPotency]`, which generates
awkwardly. A list of records with `planet` and `sign` fields reads the same and
types properly.

### Compatibility — and why this does not break installed builds

Decision C7 in `docs/mobile-app-design.md` allows additive changes only within a
version, and changes 1, 2 and 4 are not additive. Two things make that sharper
than a formality: the app compiles AJV validators from the committed schema, so
a closed enum turns any unexpected value into a whole-response rejection
(`invalid-response` on screen rather than a missing word); and `NatalChart` is
also a *request* model, so tightened enums would be applied to charts saved by
older builds.

**The closed sets are enforced in the TypeScript types only. The runtime schema
stays permissive for them.** Coverage is still provable at compile time, which
is all goal 7 asks, and a future wording change in the engine can never brick an
installed app or reject an old saved chart. The generator must therefore emit
union types without adding `enum` to the validator for these fields — a
generator change, and the one piece of this that needs care.

**That argument covers the enums only, and C7 *is* broken by changes 1, 2 and
4.** Reshaping a field — `risk_flags` from a string to an object,
`transit_filter_status` from a map to a list — is not something a permissive
enum helps with: a build already on a phone compiled a validator that requires
the old shape there, so it rejects the whole envelope and shows
`invalid-response` for an otherwise fine answer. Two things keep the cost at
nothing in practice: the floor defaults to `0.0.0` and the app is not released,
so the only builds in the world are our own. The deploy that carries these
changes raises `JYOTISH_MIN_APP_VERSION` to the build that ships with them.
C7's third clause — CI tests against released schemas — does not exist yet;
`tests/public/test_schema.py` only checks that the committed copy was
regenerated, so nothing in the suite can notice a non-additive change. Until it
does, a reshape is caught by review alone.

## 8. Phases

| | Contents | Ships useful alone? |
|---|---|---|
| **Phase 1** | Contract changes (§7) + the generator change; ~175 verdict templates; the ~40-term glossary; the day ladder (§6.3) on Today; server bands on Ashtakavarga; the period card; the forecast call and its 90-day cache | Yes — the app stops being unreadable to a non-astrologer |
| **Phase 2** | `ChartFacts`, the rule engine, 100–130 rules over nine houses in five areas, ratio bands, ranking, live and coming markers, the Areas section | Yes — the chart speaks |
| *after* | Areas for houses 5 and 9, then others, one at a time | — |

Phase 2 depends on Phase 1 beyond sequencing: `Rule.explain` is a key into
Phase 1's glossary store. Built the other way round, those terms get written
twice.

Areas are independent of each other — adding one later touches no existing rule,
sentence or component. Committing to twelve up front would be a release-date
decision, not a design one.

**Mapping onto `docs/mobile-app-design.md`:** Phase 1 belongs *inside* the
existing Stage 2, because the Future tab is a list of dates and flags and is not
shippable without verdicts attached — and because Phase 1 now carries the
forecast plumbing that tab needs anyway. Phase 2 is new and sits between Stage 2
and Stage 3. Nothing is renumbered; one line is added to that document.

## 9. Left to the builder

- Component structure, card layout, and how the evidence list is presented.
- Where `ChartFacts` is memoised and how it is invalidated.
- Whether verdict strings sit in `copy.ts` or a sibling module under
  `mobile/src/copy/` — the constraint is one place, checkable, translatable.
- How the Areas section is reached from the Chart tab.
- Test strategy beyond the three required checks: every closed set covered, each
  rule fires on a chart where it should, and the day ladder's rows are reached in
  order.

## 10. Decisions and open questions

### 10.1 How deep should `dignity` go? — decided: accept four values

`planet_dignity()` in `kundli.py` returns four values: Exalted, Debilitated, Own,
Neutral. There is no Moolatrikona and no friend/enemy sign relation, and Rahu
and Ketu own no sign. The consequence is that eight or nine signs out of twelve
are Neutral for any given planet, so in a typical chart roughly seven of nine
planets are Neutral in both D1 and D9 — and three of the nine rule families
(§6.5, families 1, 3 and 7) rest on that field.

Two ways:

- **Accept it.** Dignity rules fire for one or two planets per chart; the other
  six families carry the areas, and the bindu bands give fine-grained signal
  regardless. Days of app work, some areas land quieter than they might.
- **Deepen the engine.** Add Moolatrikona and planetary friendship: new tables,
  new reference tests against whatever source answers §10.2, more verdict
  strings, another review pass. Weeks, and it is engine work, not app work.

**Decided: accept it for Phase 2**, and revisit once there is something to read.
Nothing in this design has to change if the engine gains depth later — the
dignity families simply fire more often. The author's call, 2026-12-11; the user
declined to arbitrate and said to proceed. Reversible at any time, and the cost
of being wrong is quieter area cards, not rework.

### 10.2 Should the tithi end time be in Phase 1? — decided: no

`docs/mobile-app-design.md` §12 already carries this as open. At the verdict
layer it matters more than it did: *Ashtami* is a label, *Ashtami until 14:20* is
actionable, and goal 2 asks for dates.

But `panchanga.py` evaluates its limbs at a single instant and has no
root-finder. An end time means iterating on Sun–Moon elongation, plus the
no-boundary-today and crosses-midnight cases, plus a response-model change — and
the same question then arises for nakshatra, yoga and karana, which read better
as a set. That is new calculation, which §3 rules out.

**Decided: leave it out of Phase 1**, and keep it where it already sits in
`docs/mobile-app-design.md` §12. If it goes in, it is its own small piece of
engine work with its own reference tests, not a line item here. The author's
call, 2026-12-11, on the same footing as §10.1. Phase 1 therefore touches no
ephemeris code at all, which is what keeps it to contract reshaping plus app
work.

### 10.3 Carried from before

- **Who reviews the sentences for jyotish accuracy** — not a copy edit, but a
  reader who can say whether a rule's sentence states the classical position
  correctly. Gates Phase 2's content, not its code.
- **Which source each rule cites.** `docs/mobile-app-design.md` §12 carries this
  as blocking the rule tests; the reading layer needs the same answer, and the
  evidence list is where a citation would show.
- **Equal weighting** ships as a stated assumption (§5, approach B). If a
  reviewer says it misleads, the fallback is approach A for the affected areas —
  findings list, no prose — not a weight table.

## 11. Constraints carried from the project

- All app code under `mobile/`; `EXPO_PUBLIC_API_URL`; `X-App-Version` on every
  request.
- No `console.` calls in `mobile/src` outside tests. Birth details, coordinates
  and place text are never logged.
- No raw error codes on screen.
- 44-point tap targets. Dark mode and the largest system text size must hold.
- Dates `YYYY-MM-DD`, times `HH:MM`.
- All user-facing text in one place, as `mobile/src/copy.ts` already requires.
- Whole sentences with `{placeholders}`; never fragments concatenated, or Hindi
  and Kannada grammar will break when translation arrives.
- Templates ship inside the app, so wording changes need a release. Accepted:
  it is what keeps the offline guarantee.

## 12. Builder check

A fresh reviewer read this document as a builder on 2026-12-09 and raised ten
questions. All ten are now settled above as the author's calls — eight on the
design itself, and the two that were put to the user (§10.1, §10.2) taken on the
recommendations when they said to proceed:

| # | Question | Settled as |
|---|---|---|
| 1 | How is Today's verdict computed, and does Phase 1 need a combiner? | A written precedence ladder, not a tally, with a no-profile variant — §6.3 |
| 2 | Do rule families instantiate per area or per house? | Per house, ~100–130 rules; bands and ranking moved to a ratio so multi-house areas are not favoured — §6.3, §6.5 |
| 3 | Which fields become bare codes, and may a flag carry parameters? | All interpreted fields split; `risk_flags` become objects with `planets` — §7.1, §7.2 |
| 4 | Is the forecast plumbing in scope? | Yes, in Phase 1; goal 8 gains a stated exception — §6.6, §8 |
| 5 | Where does the incoming period lord come from? | The server, via change 3; never walked in the app — §7.3 |
| 6 | Server bands or the app's own thresholds? | The server's, always — anti-goal 6, §6.2 |
| 7 | May `/v1` break installed builds? | No: types-only enforcement, permissive runtime schema, no version bump — §7 |
| 8 | What is in the glossary, and is it one store with `Rule.explain`? | One store, ~40 terms, `explain` is a key into it — §6.1 |

| 9 | How deep should `dignity` go? | Accept the engine's four values; revisit later — §10.1 |
| 10 | Is the tithi end time in Phase 1? | No; stays open where it already sits — §10.2 |

Three factual slips it caught are corrected in place: `risk_flags` and
`is_favorable` are `/v1/forecast` fields, not `/v1/timing`; `navamsha_d9` and
`ashtakavarga` are embedded in the saved chart, so `ChartFacts` needs fewer
sources; and there are five potency bands, not four.

What remains open is only §10.3: who reviews the sentences for jyotish accuracy,
and which source each rule cites. Neither blocks Phase 1, and neither blocks
Phase 2's code — they gate Phase 2's *content*.
