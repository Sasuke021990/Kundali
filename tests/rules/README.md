# Rule tests

The engine's positions are checked against JPL and Jagannatha Hora. Its rules
(the tables that turn positions into judgements) are not yet checked against any
text. Someone has to name the book or tables the app should follow.

Checked now:

- The Sarvashtakavarga of every baseline chart totals 337.
- Every Bhinnashtakavarga and Sarvashtakavarga number of four births matches
  Jagannatha Hora 8.0 (`jhora_ashtakavarga.json`).

Three entries in `BAV_HOUSES` were changed on 7 December 2026 to match that
program, each one point moving from one contributor to another:

| Table | Was | Now |
| --- | --- | --- |
| Moon | 9th from Mars | 9th from Moon |
| Mercury | 9th from Jupiter | 12th from Mercury |
| Venus | 12th from Saturn | 12th from Moon |

The Ashtakavarga chapters are in Volume 2 of Brihat Parasara Hora Sastra, which
the project does not have, so these rows still have no printed source.

Waiting for a named source:

| Rule | Code |
| --- | --- |
| Ashtakoota points, one table per koota | `compatibility.py` |
| The Vashya shortcut | `compatibility.py` |
| Manglik | `compatibility.py` |
| Daytime windows (Rahu Kalam and the others) | `panchanga.py` |
| Combustion limits | `kundli.py` |
| Aspects | `kundli.py` |

Read in Brihat Parasara Hora Sastra (Santhanam translation, Volume 1) but not
yet decided by the project owner: the combustion table on page 100 gives Mars 8
degrees when retrograde (the code uses 17) and Saturn 16 degrees (the code uses
15), and the aspect passage on page 255 gives no special aspect to Rahu or Ketu
(the code gives both the 5th and the 9th). The Gulika and Yamaganda weekday
parts on page 45 agree with `panchanga.py`.

For each table: copy it from the source into this folder with the page or table
number, and write one test. Report every difference with both values. Do not
change the engine to match without a decision from the project owner.
