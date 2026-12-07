# Rule tests

The engine's positions are checked against JPL and Jagannatha Hora. Its rules
(the tables that turn positions into judgements) are not yet checked against any
text. Someone has to name the book or tables the app should follow.

Checked now:

- The Sarvashtakavarga of every baseline chart totals 337.

Waiting for a named source:

| Rule | Code |
| --- | --- |
| Ashtakoota points, one table per koota | `compatibility.py` |
| The Vashya shortcut | `compatibility.py` |
| Manglik | `compatibility.py` |
| Daytime windows (Rahu Kalam and the others) | `panchanga.py` |
| Ashtakavarga house tables, row by row | `ashtakavarga.py` |
| Combustion limits | `kundli.py` |
| Aspects | `kundli.py` |

For each table: copy it from the source into this folder with the page or table
number, and write one test. Report every difference with both values. Do not
change the engine to match without a decision from the project owner.
