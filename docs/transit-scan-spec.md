# The long-range transit scan

## Why

`questionList.md` ranks this second, after the dasha table. The forecast reaches
90 days, so every question of the form *when does Jupiter next enter my 7th*,
*when does Saturn next change sign*, *when is my next good period* has no answer
today. The nearest Jupiter ingress can be eleven months out and a Saturn one two
and a half years out, which is why a longer forecast window is not the fix.

## What it is

One call: a saved chart, a date to count from, which planets, and how many stays
each. The answer gives, per planet, the sign it is in on that date and its next
stays in a sign — when each begins and ends, the sign, and the house that sign is
from the lagna and from the natal Moon.

A **stay** is one unbroken occupation of a sign. A planet that crosses a line,
turns retrograde, crosses back and crosses again is in one stay, not three, the
way `saturn_cycles._merged_passages` already treats Saturn.

Nothing is stored. Each request walks the ephemeris forward in five-day steps,
and when a step lands in a new sign it halves that gap about twenty times to pin
the crossing to the second.

## Goals

- Answer *when does this planet next enter that sign, or that house of mine* for
  the five slow-moving planets, to the second, however many years ahead it lies.
- Keep the cost of a request bounded by the number of stays asked for, not by
  how far away the answer turns out to be.
- No generated data in the repo: nothing to rebuild when the ayanamsa changes.
- One source for sign changes. `/v1/forecast` reads its `sign_changes` from this
  search too, so the two surfaces can never disagree about an ingress.
- Over the API and over MCP, like every other feature.

## Non-goals

- The Moon, Sun, Mercury and Venus. The Moon changes sign every 2.3 days and the
  Sun monthly; `/v1/forecast` already lists their sign changes over 90 days.
- Degree-wise contacts with natal points — *when does Saturn cross my natal
  Moon's exact degree*. The same machinery extends to it; it is not this piece.
- Nakshatra or sub ingresses.
- Any reading of what an ingress means.
- Replacing `data/saturn_sign_passages.json`. `saturn_cycles` keeps answering
  Sade Sati from its own precomputed table, over its own 1880–2149 range.
- A mobile screen.

## Anti-goals

- A second copy of the sign and house arithmetic. `kundli.longitude_to_rashi`
  and `kundli.whole_sign_house` already exist.
- More than one way to find an ingress. There are two today: the walk in
  `saturn_cycles` and the once-a-day sampling inside
  `generate_forecast_window`. When this piece is done there is one, and both of
  those call it.
- A request whose cost depends on how far ahead the answer is, in either
  direction.

## Constraints

- Dates from 1850-01-01 to 2149-12-31, the `de440s` range.
- The public API's latency budget is 3000 ms (`tests/test_load_test.py`).
- Lahiri sidereal, like the rest of the chart. Not the KP zodiac.
- Rahu and Ketu are the mean node, so their positions are analytic and their
  stays nearly free. Ketu is Rahu plus 180°, so its crossings are Rahu's.
- Response models subclass `Strict` (`extra="forbid"`), and both generated
  artefacts — `jyotish_api/public/openapi.v1.json` and
  `mobile/src/api/generated/` — must be regenerated.
- Tests run only in Docker.

## Approaches

**A — scan live, per request (chosen).** One generic ingress search, no stored
data. The work grows with the span walked, which the stay count and the year
limit bound.

**B — committed ingress tables for all five planets.** Mirrors
`data/saturn_sign_passages.json`, which is 40 KB for 270 years of Saturn; Jupiter
would add about 100 KB, Rahu and Ketu 65 KB each, and Mars 550 KB because it
changes sign every 45 days. Lookups become instant, but it puts 800 KB of
generated JSON in the repo and the numbers go stale whenever the ayanamsa or the
ephemeris changes.

**C — the same tables, generated at image build time**, the way
`scripts/fetch_ephemeris.py` fetches the ephemeris. Small repo, instant lookups,
but minutes added to every build and the tests cannot run until they exist.

The owner chose A: nothing stored, and bounding the request by events keeps the
cost from running away.

## Decisions

The owner's:

- **Planets: Jupiter, Saturn, Rahu, Ketu, Mars.** Proposed and accepted. The
  four slow ones are what the timing questions turn on, and Mars's two-year
  cycle is the next most asked.
- **A row is one stay in a sign, and a request asks for up to 12 stays per
  planet.** Twelve stays reach 27 to 30 years ahead for Saturn, measured on the
  checked-in table, and a full round of the zodiac for Mars. Counting raw
  crossings instead would reach only 7.5 to 19.8 years, which would leave *when
  does Saturn next enter my 7th* unanswered for many charts.
- **A year limit on top: nothing past 30 years from the as-of date.**
- **`/v1/forecast` is rewritten onto this search** for its `sign_changes`, so
  the forecast and the scan cannot name different days for the same ingress.
  Today the forecast samples once a civil day at `time_str`, so a crossing at
  18:00 local is reported on the following date and a short dip can be missed
  entirely.

Mine:

- **Five-day steps, then about twenty halvings.** Mars crosses a boundary at
  roughly 0.7° a day and stays in a sign at least 38 days, so a five-day step
  cannot skip a whole sign; twenty halvings of five days reach one second.
- **The stepping instants go to the ephemeris in one batch** through
  `ephemeris.positions_prepared`, as `generate_forecast_window` already does.
  Only the halvings are one call at a time.
- **Ingress instants may be memoized in process.** They do not depend on the
  chart — only the house labels do — so the search may hold a cache in memory
  keyed on the planet and a span of years. B and C were refused for putting
  generated numbers in the repo, which a cache in memory does not do. No
  admission control: unlike the forecast, this request's cost is bounded by the
  stay count, and `/v1/transits` joins the load test's measured paths.
- **The current row carries the start of the stay the planet is already in**,
  found by walking backwards at most each planet's longest possible stay —
  1,351 days for Saturn in the checked-in table, less for the others. That is
  about 280 extra steps in the same batch, so the cost stays bounded. Where that
  start falls before 1850, it is reported as not reached rather than guessed.
- **A dip into the next sign that begins and ends inside one five-day step is
  accepted, and said so in the docs.** It needs a station within about 0.05° of
  the boundary, and neither reference table we hold can detect one either, so a
  finer step would buy an improvement nothing can confirm.
- **The as-of date follows `_check_target_date`**, like every other
  chart-reading route: not before the chart's own date of birth, not past
  2149-12-31, `DATE_OUT_OF_RANGE` either way. The stay count and the 30-year
  limit are model bounds, so they answer `INVALID_INPUT` with the field name,
  as the rest of the API does. No new error codes, and nothing for the mobile
  client to branch on.
- **Truncation is marked per planet, not per response.** Saturn will reach a
  wall while Mars is still filling its twelve. Each planet's rows carry a
  `reason_code` in the house style of `NO_SUNRISE` and `NO_PLACIDUS`, naming
  which wall it hit: the 30-year limit, or the end of the ephemeris.

## What the builder decides

The module name and file, the function signature, the model names, the MCP port
(the next free one after 8751), whether `saturn_cycles`'s private ingress
helpers move into the new module or are replaced by calls to it, the cache's
exact key, and the default stay count when a request names none.

## How it gets checked

- **Against an independent ephemeris.** `tests/baseline/saturn_swiss.json` is
  Lahiri Saturn computed with Moshier rather than DE440s, 1880–2180, and
  `tests/test_saturn.py` already holds the current table to it within one day.
  The scan is held to the same file, to the same tolerance. This is the check
  that can fail if the five-day step or the merge rule is wrong.
- **Against the checked-in DE440s table.** Every Saturn stay the scan reports
  inside the range of `data/saturn_sign_passages.json` must match a passage in
  it within a minute. This one shares the walk and the merge rule with the
  table, so it proves the halving count and the plumbing, not the step size.
- **A retrograde re-crossing.** A Mars crossing followed by a retrograde return
  must come back as one stay whose start is the first crossing, not three rows.
- **The forecast agrees.** For a window holding a known ingress,
  `/v1/forecast`'s `sign_changes` date and the scan's crossing instant must name
  the same civil day in the chart's zone.
- **The bounds.** An as-of date before birth or past 2149, a stay count over 12,
  and a window past 30 years each answer 400 with the code named above. A planet
  that hits either wall before filling its count carries the matching
  `reason_code`.
- **The house labels.** For one baseline chart, the house a named ingress falls
  in must equal the house that sign holds in the chart itself.
