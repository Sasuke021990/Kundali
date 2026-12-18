# Pastel restyle and the Health area

Date: 18 December 2026. Branch: `claude/ui-refresh`.

## Understanding summary

- **What:** a restyle of the whole app, look and layout, after two reference
  pictures of pastel meditation apps: white page, pastel tiles, large rounded
  corners, a greeting header, tile grids, illustrations, and an outline-icon tab
  bar. Plus a sixth Life area, Health and routine.
- **Why:** the app reads correctly but looks plain. The reader should want to
  open it.
- **Who:** anyone, with no astrology knowledge.
- **Pictures:** 19 anime-style illustrations with an Indian touch, made on the
  local ComfyUI. Eighteen exist (`2026-12-18-illustration-prompts.md`); Health's
  is made during the build, after the user confirms it.
- **Not changing:** wording other than Health's, readings, calculations, the
  server, place search.

## Assumptions

- Light mode only. The phone's dark setting is ignored.
- Every text colour clears 4.5:1 on its background; the contrast test checks
  each pair.
- Every tap target stays at least 44 points; the reader's text size is honoured.
- Pictures are decorative. Screen readers skip them; the words carry the meaning.
- Fonts come from `@expo-google-fonts/varela-round` and
  `@expo-google-fonts/nunito-sans`, loaded once behind the splash screen.
- Phone checking is the user's; the build is checked by tests and printed text.

## Decision log

| # | Decision | Alternatives | Why |
|---|---|---|---|
| 1 | Theme and layout | Theme only | The references are as much layout as colour |
| 2 | Light mode only | Pastel dark mode; dark mode unchanged | Half the palette to tune; one look |
| 3 | Varela Round headings, Nunito Sans text | Nunito everywhere; phone font | The user's choice |
| 4 | Illustrations, not drawn shapes | Drawn scenes; icons only | The user can make them on ComfyUI |
| 5 | Anime style, young adults, Indian touch, HD | Flat vector; kawaii | The first two read as made for children |
| 6 | No faces on planets or objects | Faces | Planets keep their dignity |
| 7 | Health as a sixth card | Rename Self; full health reading | The user's choice; a full reading would break anti-goal 4 |
| 8 | House 6 moves from Self to Health | House 6 in both | Each rule counts once |
| 9 | Health never names illness | Name illness | Anti-goal 4 of the readings design |
| 10 | Life areas as a grid, detail full screen | Full-width stacked tiles | Matches the references; detail one tap away |
| 11 | Section names left-aligned | Centred, as now | Matches the references |
| 12 | Future summary becomes three glance tiles | Labelled lines, as now | The period card already says the period lines |

## Design

### 1. Theme

- Page `#FFFFFF`; text `#26215C`; muted `#5F5E7A`; accent and buttons `#534AB7`
  with white text; plain card `#F7F6FB`.
- Tiles, as background / title / body:
  - lavender `#EEEDFE` / `#3C3489` / `#534AB7`: day card, period card, planets
  - mint `#E1F5EE` / `#085041` / `#0F6E56`: Self, good days
  - butter `#FAEEDA` / `#633806` / `#854F0B`: Money, Shani, period strip, mixed days
  - peach `#FAECE7` / `#712B13` / `#993C1D`: Home, not-for-deciding days, the running window
  - pink `#FBEAF0` / `#72243E` / `#993556`: Partnership, Match
  - sky `#E6F1FB` / `#0C447C` / `#185FA5`: Career
  - green `#EAF3DE` / `#27500A` / `#3B6D11`: Health
- Radius 12 small, 20 tiles and cards, 28 header cards; buttons are pills. One
  soft indigo-tinted shadow; card borders go.
- Text: headings and titles in Varela Round; body in Nunito Sans regular; labels
  in Nunito Sans semibold or bold, one font family per weight.
- New `Tile` (tone, optional picture or icon, title, body) and `Illustration`
  (one picture by name, hidden from screen readers). `Card` becomes the plain
  lavender-grey card. `Button` is an indigo pill. Tab bar white, outline icons,
  the open tab indigo.
- Section names left-aligned, with an optional link on the right.
- The dark palette and the ivory and saffron palette are removed.

### 2. Today

1. Greeting header: "Good morning, Asha" (morning, afternoon or evening by the
   hour), the date under it, and a round initial on the right that opens the
   profile switcher. The name is always the owner's; on another chart a line
   says "Showing Ravi's chart".
2. Day card, lavender: the sunrise picture, the verdict large, its meaning, then
   the summary paragraph (moved in from its own card). Past-day and partial
   notes stay inside.
3. Period strip, butter: the current period's planet picture, "Shani's period,
   until 7 April 2034", the sub-period under it. Tapping explains it.
4. Today's sky: Tithi butter, Nakshatra mint, Yoga sky, Karana peach, two by
   two, each with icon, label, name and meaning. One plain row: sunrise, sunset,
   day lord. "Right now" in a small plain card below.
5. The coming day, before sunrise, in the same tiles.
6. Times of the day in a plain card, one rounded row each; the running one
   peach and marked Now.

Loading, retry, "Add a profile" and the before-sunrise notice stay where they
are.

### 3. Life and Health

1. Summary card, lavender, with the labelled lines as now.
2. Six tiles in two columns, strongest first: picture, area name, band word, and
   an "Active now" pill when live. Self mint, Money butter, Home peach,
   Partnership pink, Career sky, Health green.
3. Tapping a tile opens the area full screen: Back, the picture large, name and
   band, its sentence, the live or coming line, and Why this. The phone's back
   button closes it.
4. Health and routine: `AREAS.health = { primary: [6], folded: [] }`, and Self
   becomes `{ primary: [1], folded: [] }`. Live when the period or sub-period
   lord rules or occupies house 6. Lines:
   - strong: "The chart supports steady energy and a daily routine that holds."
   - favourable: "Most of what the chart says about routine and energy is good, and a few things point the other way."
   - divided: "Some things in the chart help daily routine and energy, and some do not."
   - strain: "Daily routine takes effort. The chart shows where effort goes, not what will happen."
   - quiet: "The chart says little about daily routine."
   Picture: a young Indian woman in a gentle morning stretch at sunrise, made in
   the same style after the user confirms it. Self's verdict may shift; Asha's
   before and after are shown to the user.

Scoring, ranking and the reasons are unchanged.

### 4. Future

1. Period card, lavender: the night-sky picture with the period's planet in its
   corner; the now line, the tradition line, the next line. "All chapters" as a
   link on the section name.
2. At a glance, three tiles: Good days (mint, "28 of 90"), Next good day (sky),
   Sade Sati (butter). The period lines leave the summary.
3. Days ahead in a plain card: good days mint, mixed butter, not-for-deciding
   peach, ordinary plain, each keeping its mark; today filled indigo. Arrows and
   key stay. The day pop-up: a lavender header with date, verdict and why;
   Good for mint, Better on another day peach, What helps sky; next good day as
   a pill; More details plain.
4. Shani, butter: the Shani picture, "Shani is now in Meena.", and three white
   rows for Sade Sati, Ashtama and Kantaka with status and short line.

### 5. Chart, Match, first run

- Chart: the picture in a white card with lavender lines and indigo text, the
  style choice as pills; At birth as three lavender rows with icons; Strengths
  as Most support (mint) and Least support (peach) side by side; Right now as
  four rows led by their planet pictures.
- Match: the Match picture; the score as a ring in a pink card ("24 of 36");
  the gunas in a plain card; Mangal dosha as a peach tile; pickers as pills.
- First run: the welcome picture above the form. Text boxes lavender-grey, 12
  radius, no border.

### Testing

- Contrast of every palette pair, the seven tiles included; dark-mode tests go.
- A font-loader stand-in for tests.
- Every picture name has a file; pictures are hidden from screen readers.
- Health: house 6 only in Health, house 1 only in Self; five lines that pass the
  wording rules; Health in the summary.
- Life: six tiles; a tap opens the detail with Why this; Back closes it.
- Today: greeting by hour with the owner's name; the other-chart line; four sky
  tiles.
- Future: glance values; tint and mark on calendar days.
- Existing tests follow moved text. Full suite and type check before each
  commit; Asha's screens printed as text.

### Order of work

One branch, a commit per step: theme and fonts; pictures and Health; Today;
Life; Future; Chart, Match and first run.
