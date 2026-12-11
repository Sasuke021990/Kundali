# Reference values from Jagannatha Hora

These values check the engine against software that astrologers already trust.
`jhora.json` holds the values read from Jagannatha Hora 8.0. Without it,
`tests/test_reference.py` is skipped.

## Steps

To read the values again, or to add a birth:

1. Copy `jhora.template.json` to `jhora.json` in this folder.
2. In Jagannatha Hora, enter each birth below, using these exact coordinates and
   time zone.
3. Fill in every `null`, then run the tests with `-rs`.

| id | Date | Local time | Time zone | Latitude | Longitude | Altitude |
|---|---|---|---|---|---|---|
| gadag | 2 April 1990 | 06:30 | UTC+5:30 | 15.4298 N | 75.6297 E | 654 m |
| hubli | 10 April 1998 | 17:25 | UTC+5:30 | 15.3647 N | 75.1240 E | 671 m |
| london | 21 June 1975 | 04:10 | UTC+1:00 (summer time) | 51.5074 N | 0.1278 W | 11 m |
| newyork | 3 November 1955 | 23:45 | UTC-5:00 | 40.7128 N | 74.0060 W | 10 m |

## Program settings to use

The engine assumes the following. Choose the matching options in Jagannatha
Hora, and write what you chose into `settings` in `jhora.json`.

- `ayanamsa`: **Traditional Lahiri**. The program's default, "True
  Lahiri/Chitrapaksha", differs by about one arc minute.
- `node`: mean node for Rahu and Ketu, not the true node.
- `planet_positions`: geocentric, **apparent** positions. The default is true
  positions.
- `sunrise`: "The tip of Sun's disk appears to be on the eastern horizon", which
  is the upper edge with refraction included.
- `dasha_year`: a user defined year of 365.2425 days for Vimshottari periods.
  Right-click the dasa panel, then "Definition of year in dasas".

For a birth before sunrise the program shows the previous day's sunrise and
sunset. Read those two from a second chart at noon on the birth date.

If an option is not offered, record the closest one you used. A mismatch that
comes from a setting is not an engine fault, but it must be visible.

## What to copy

| Field | Value |
|---|---|
| `ayanamsa` | The ayanamsa for that birth, in decimal degrees |
| `longitudes` | Sidereal longitude of the ascendant and each graha, as decimal degrees from 0 to 360 measured from the start of Aries |
| `sunrise`, `sunset` | Local clock time on the birth date, as `HH:MM:SS` |
| `first_mahadasha_end` | The date the mahadasha running at birth ends, as `YYYY-MM-DD` |
| `next_mahadasha_lord` | The lord of the mahadasha that starts then, such as `Mercury` |

To turn degrees, minutes, and seconds into decimal degrees, add 30 for every
completed sign before the one shown, then `degrees + minutes/60 + seconds/3600`.
For example, 12° 30' in Gemini is `60 + 12.5 = 72.5`.

## Tolerances

Longitudes and ayanamsa must agree within 0.01 degrees, sunrise and sunset
within 60 seconds, and the mahadasha change within one day. If a value does not
agree, report both numbers. Do not widen a tolerance to make the test pass.

## The ascendant gap

The engine's ascendant does not sit exactly where Jagannatha Hora puts it. The
difference was measured for all four births on 8 December 2026, under
Traditional Lahiri:

| id | Gap | As birth time |
|---|---|---|
| gadag | 12.17" | 0.66 s early |
| hubli | 7.04" | 0.48 s late |
| london | 14.99" | 0.94 s early |
| newyork | 15.76" | 1.34 s early |

Three causes were tried and none of them is it. Using mean obliquity instead of
true obliquity left gadag, hubli and newyork where they were, and only moved
london (to 4.93"). Using mean sidereal time instead of apparent sidereal time
changed every gap by a few arcseconds and fixed none. The gap also does not
come from a constant offset in the clock: expressed as birth time it runs from
0.48 s late to 1.34 s early, so it changes sign.

What is left is the difference between two implementations — the program's
nutation and ascendant maths against Skyfield's — and the coordinates and
clock time the program was given, which it takes in degrees, minutes and
seconds. Nothing here is worth chasing further: 16 arcseconds is a sixtieth of
the project's 0.01 degree tolerance, and no birth time is known to one second.

`test_ascendant_gap_from_jagannatha_hora_stays_under_twenty_arcseconds` in
`tests/test_kp.py` holds the bound at 20 arcseconds, so the gap cannot grow
unnoticed. It matters in one place only: a KP sub lord whose boundary the
ascendant falls within 16 arcseconds of, which is about one chart in twenty.

## The KP reference

`jhora_kp.json` holds the KP values: Placidus cusps, and the star lord and sub
lord of every cusp and graha. It covers Gadag and London. Two births were
enough to prove the machinery, so Hubli and New York are checked under Lahiri
only, in `jhora.json`.

Jagannatha Hora needs three settings changed before anything is read, and they
do not survive a restart:

1. Preferences, then Related to Calculations, then Ayanamsa: choose
   **Krishnamoorthy (KP)**. Put it back to Traditional Lahiri afterwards, or
   `tests/test_reference.py` will disagree with the program.
2. Right-click the table on the **Houses** tab: choose **Placidus houses
   (KP/Krishnamoorthy)**. The house system is in no menu, only here.
3. In the same right-click menu: **Ascendant (or the chosen reference) is the
   start of first house**. The default puts it in the middle, which makes the
   cusps meaningless for KP.

The KP tab follows whatever house system the Houses tab is set to, so out of
the box it shows equal houses and is wrong for KP.

Read the values with **Copy to clipboard**, at the foot of the right-click menu
on both tabs. It gives the whole table as text, which beats reading the screen.

Each birth goes in through Edit, then Birthdata; File, then New makes a chart
for the current moment instead. The coordinate fields take whole arcseconds,
so `typed_as` in `jhora_kp.json` records exactly what was entered.
