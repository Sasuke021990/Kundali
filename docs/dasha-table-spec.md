# The Vimshottari dasha table

A short design. Written 8 December 2026, after deciding it with the project
owner.

## Why

Every "when will it happen" question a person actually asks — when will I
marry, when will I get a job, when does my luck turn — is answered in Jyotish
by reading the dasha periods ahead of them. The engine already knows which
three lords are running at any instant, but it has never been able to say when
a period starts or ends, so none of those questions can be answered today.
`questionList.md` records them as the largest blocked group, and this table as
the single change that unblocks the most.

## What it is

For one birth, the nine mahadashas of the 120-year cycle, each carrying its
nine antardashas, each row with a start and an end. About ninety rows.

## Goals

- Every period boundary, to the minute, from birth through the full 120 years.
- One source of truth: the running-period answer the Today card already shows
  must come from the same walk that produces the table, so the two can never
  disagree.
- Served over the public API and over MCP, the two surfaces V1 cares about.

## Non-goals

- Pratyantardasha, the third level. Deciding it now would triple the payload
  for a level that only matters once a person has picked an antardasha to look
  at. It is the obvious next step, not this one.
- A mobile screen. That is design work, not arithmetic, and goes on its own.
- Any interpretation: what a Venus period *means*, which periods are good for
  marriage. That is the text layer, a separate piece of work.
- Other dasha systems (Ashtottari, Yogini, Kalachakra).

## Anti-goals

- A second copy of the period arithmetic. Two pieces of code computing the
  same boundaries will drift, and the bug surfaces as the table disagreeing
  with the Today card.
- Widening or weakening any existing test to make the rewrite pass. The
  reference test that checks the first mahadasha change against Jagannatha
  Hora is the safety net for this change; if it goes red, the rewrite is
  wrong.

## Constraints

- Vimshottari arithmetic only: the Moon's natal longitude, the 365.2425-day
  mean year, and the fixed 120-year cycle. No ephemeris call, so the table is
  valid past the ephemeris range.
- The engine's existing tolerances and conventions hold: `DASHA_ORDER`,
  `DASHA_YEARS` and `VIMSHOTTARI_YEAR_DAYS` in `kundli.py` are the source of
  the numbers, unchanged.
- Response models are `Strict` (`extra="forbid"`), and the committed
  `openapi.v1.json` and the generated mobile client must stay in step, or CI
  fails.

## Approaches

**A. One walk, two users (chosen).** A new `kundli` function walks the cycle
once and emits dated rows; `_calculate_vimshottari_triple` is rewritten to
read its answer out of that walk. New `POST /v1/dasha` and a new MCP tool
serve it.
*Trades:* touches code the Today card and the forecast depend on, so the
existing tests must stay green over a rewritten internal.

**B. A new table beside the old walk.** Same table, but the existing triple is
left alone. *Trades:* nothing existing can break, but the two copies drift —
rejected for the anti-goal above.

**C. Fold the table into `/v1/timing`.** No new endpoint. *Trades:* the mobile
Today screen calls timing every time it opens and would pay for ninety rows it
does not show — rejected.

## The decisions taken

- **Depth:** mahadasha and antardasha. (Owner's choice, from three options.)
- **Span:** the full 120 years from birth, past 2149 if the arithmetic goes
  there, because no ephemeris is involved. (My call.)
- **The first row:** the mahadasha running at birth is partly elapsed. Its row
  carries its true start, which is before the birth date, and is marked as
  already running at birth, rather than being clipped to the birth moment.
  Clipping would make the row's length disagree with the lord's fixed years.
  (My call.)
- **Dates:** each boundary is an ISO-8601 timestamp carrying the birth place's
  UTC offset, so the calendar date a reader cares about is the front of the
  string. (My call.)
- **Shape:** nested — each mahadasha carries its antardashas — because that is
  how it is read and how a screen will drill into it. (My call.)
- **Input:** a saved natal chart, as `/v1/timing` and every other
  chart-reading route take one. An optional as-of date, defaulting to today,
  marks the running maha and antar. (My call, from the existing pattern.)

## What the builder decides

- The exact function name and signature in `kundli.py`, the model names, and
  the MCP port (the next free one after 8750).
- Whether the walk is generated lazily or built as a list; ninety rows is
  small either way.
- How `_calculate_vimshottari_triple` reads the table without changing its own
  signature or its callers.

## How it gets checked

- `tests/reference/jhora.json` already holds `first_mahadasha_end` and
  `next_mahadasha_lord` for all four births, read from Jagannatha Hora. The
  table's first boundary must land on that date, within the one-day tolerance
  the reference tests already use. This needs no new reading from the program.
- The running triple, after the rewrite, must still match the baseline and the
  reference tests exactly.
- Antardasha boundaries are not yet checked against Jagannatha Hora. Reading
  one birth's antardasha list from the program would close that, and is worth
  doing before the text layer leans on these dates.
