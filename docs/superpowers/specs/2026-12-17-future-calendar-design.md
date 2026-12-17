# The Future tab as a calendar

Date: 2026-12-17. Branch: `claude/future-simple`. Status: design agreed with the user, step by step, in chat.

## Understanding summary

- **What.** The Future tab becomes four cards, each with a large centred
  name: Summary, Days ahead (a month calendar with a day card under it),
  Life chapters, Shani.
- **Why.** A reader planning their week could not use the tab: nine planet
  names with dates, jargon ("the day-star count reads against you"), the
  Sade Sati date behind a tap, and "your" on other people's charts.
- **Who.** Anyone, with no astrology knowledge.
- **Not changing.** The server; the Today, Reading and Chart tabs; D26 (no
  daytime windows outside Today).

## Assumptions

- Every card reads answers the tab already loads: the 90-day forecast, the
  dasha cycle, the saved chart and Today's saved timing. No new server calls;
  a tapped date never fetches.
- The calendar covers the forecast's days only. Dates outside it are greyed
  and cannot be tapped.
- No sentence says "your". The profile switcher says whose chart it is.
- Planet names stay Sanskrit only.
- The day texts are new and not yet read by an astrologer.

## Decision log

| # | Decided | Alternatives | Why |
|---|---|---|---|
| 1 | A tapped day shows only what the forecast holds | Fetch that day's almanac; a full Today reading | Instant and offline; D26 keeps time windows on Today. |
| 2 | A day's verdict uses Today's ladder, minus the window rung | The server's `is_favorable` | A date reads the same on Today and the calendar. |
| 3 | The day card leads with a plan: Good for, Better on another day, What helps, Next good day | A paragraph summary | The user wants to plan a day around it. The voice rules forbid commands, so the lists are phrased as suits, not orders. |
| 4 | The explanations (day's star, where the day leans, close to Surya) sit behind "More details" | On the card; removed | The user's choice: plain first, depth on request. |
| 5 | One "leans towards" line per day, from Chandra's house and Reading's verdict for that area | A line for every area every day | Only one area per day is backed by data; the rest would be invented predictions. |
| 6 | Calendar is a month grid with a mark per day | A week strip; a list of 90 days | The user's choice. |
| 7 | Card order: Summary, Days ahead, Life chapters, Shani | | The user's choice. |
| 8 | Summary is short labelled lines | A paragraph | The user's choice: simple and straight. |
| 9 | Day marks are shapes with a legend, not words in the cells | A word in each cell | A word does not fit a 44-point cell; the shape carries the meaning without colour, and each cell's spoken label says the verdict. |
| 10 | The old timeline, notable dates and Saturn cards stop showing; their code and tests stay | Delete them | The calendar and the new cards replace what they said. |

## Design

### Summary

Labelled lines:

- Life period: Shani, until 7 April 2034
- Sub-period: Chandra, until 10 October 2027
- Next 90 days: 28 good days, 9 not for deciding
- Next good day: Monday, 21 December 2026
- Sade Sati: not now. The next one starts on 8 August 2029.

### Days ahead

A month grid, Monday to Sunday, with arrows between the months the forecast
covers. Each date carries a mark: a filled dot for a good day, a ring for a
mixed one, a square for not for deciding, nothing for an ordinary day. A
legend sits under the grid. Today is circled and chosen at first.

The day card for the chosen date:

- The date, the verdict, and one line saying which marks made it so, how much
  they weigh, and where the day leans.
- Good for, Better on another day, What helps: each list built from the
  verdict, then from each mark, de-duplicated, at most three items.
- Lines for a main or sub-period change and a slow planet changing sign,
  on the days they happen.
- Next good day, unless the day is good.
- More details: the day's star, where the day leans, close to Surya, and
  Chandra on the eighth, each with its term.

### Life chapters

- Now: the main period and its sub-period, without a tap.
- Next and then: the two chapters after it.
- One line of tradition for each planet's period.
- "All chapters" opens the full list, past ones marked finished.

### Shani

- Shani is now in Pisces.
- Sade Sati first, then Ashtama and Kantaka Shani. Each: its term, whether it
  is running or when the next one starts, and one plain line of what it is.

## Testing

- The day reading: the ladder on forecast days, the marks, the period change,
  the next good day.
- The plan: lists built in order, de-duplicated and capped; every verdict has
  something under Good for.
- The new copy module passes the voice and planet-name rules.
- The calendar: marks, greyed days, month arrows, tapping a day, tap targets.
- The Future tab: four cards in order, none of the old cards.
