# KP (Krishnamurti Paddhati) module

## Why

The engine computes positions well and cannot answer the questions people
actually ask: when will I marry, when will I get a job, when does this end.
`questionList.md` sorts those into Group C, blocked.

Our Parashari interpretation rules have no printed source. Four tables in
`tests/rules/README.md` have been waiting on a book for weeks. That is a
sourcing problem, and no amount of engineering fixes it.

KP is different. Its rules are written as conditions on the **cuspal sub
lord**, which is a computation with a yes or no answer, so each rule can
carry a test. A rule book exists with about eighty of them, chapter by
chapter, for health, career, property, marriage and the timing of events.

The trade is that KP is a second system: it needs Placidus house cusps, its
own ayanamsa, and a division of each nakshatra into nine unequal subs. The
engine has whole-sign houses and Lahiri.

## What a spike proved, on 8 December 2026

Everything the module needs was computed from scratch and compared against
Jagannatha Hora, with its ayanamsa set to "Krishnamoorthy (KP)", its house
system to "Placidus houses (KP/Krishnamoorthy)" and the ascendant as the
start of the first house.

| Check | Births | Result |
| --- | --- | --- |
| Placidus cusp spacing | gadag (15°N), london (51.5°N) | within 0.53 arcsec |
| KP ayanamsa | gadag | within 0.07 arcsec |
| Cuspal star lord and sub lord | london, all 12 cusps | every one matches |

The KP ayanamsa is the Swiss Ephemeris Krishnamurti anchor: 22.363889° at
JD 2415020.0, carried on the same IAU 2006 precession curve the engine
already uses for Lahiri. Measured against Jagannatha Hora it sits
0.096603° behind Traditional Lahiri; the anchor gives 0.096623°.

Placidus cusps 11, 12, 2 and 3 are the ecliptic points that trisect their
own semi-arc. Written as an offset in right ascension from the RAMC, with
SD the point's own semi-diurnal arc:

| Cusp | Right ascension |
| --- | --- |
| 11 | RAMC + SD/3 |
| 12 | RAMC + 2·SD/3 |
| 2 | RAMC + 60° + 2·SD/3 |
| 3 | RAMC + 120° + SD/3 |

Cusp 1 is the ascendant, cusp 10 the midheaven, and 4 to 9 are the
opposite points. The solution is found by iterating: a point's declination
fixes its semi-arc, the semi-arc fixes the right ascension, and that maps
back to a longitude.

## Two things the spike also found

**Placidus does not exist inside the polar circle.** There is no semi-arc
to trisect. Two baseline charts are affected: tromso (69.6°N) and
longyearbyen (78.2°N). The module must refuse those births the way
panchanga refuses a day with no sunrise, with a reason code, not a crash.

**Every cusp sits a few arcseconds from Jagannatha Hora's**, by the same
amount on all twelve, because the engine's own ascendant differs from the
program's by that much. Measured over the four reference births it runs
from 7.0 to 15.8 arcseconds; `tests/reference/README.md` records the
measurement, the three causes ruled out, and the 20 arcsecond bound a test
now holds. It is pre-existing, it is well inside the 0.01° tolerance, and
it is unrelated to KP. It matters here only because a cusp within 16
arcseconds of a sub-lord boundary could take the wrong sub lord. Roughly
one chart in twenty has one such cusp, so the module reports each cusp's
distance from its boundary.

## Scope

This module is the **machinery only**: ayanamsa, cusps, sub lords, and the
API and MCP surface for them. Every part of it can be checked against
Jagannatha Hora cusp by cusp.

The **rules are deliberately not in it.** They all rest on two terms the
rule book uses on every page and never defines: *significator* and
*untenanted planet*. Writing rule code before those have a source means
guessing, and a guess that prints a confident answer is the failure this
project keeps trying to avoid. The rules get their own plan once a second
KP source settles the definitions.

## Source and licence

The rules come from *KP Astrology — The Hidden Secret*, Rahul Kaushik,
2019. The book is under copyright and is not in this repository. Cite it
by chapter and page; never copy its text into the code or the tests. A
technique is not copyrightable, its wording is.

## Open questions

1. Which KP ayanamsa: the Krishnamurti anchor above, or "KP New". The
   difference is small and can flip a sub lord at a boundary. Needs a
   source, not a preference.
2. The precise definition of *significator* and of *untenanted planet*.
3. Whether the 12 arcsecond ascendant gap can be closed.
