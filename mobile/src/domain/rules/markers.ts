/**
 * Whether an area is live now, and what is coming for it.
 *
 * Live is the one rule that separates a reference page from something worth
 * opening: the current period lord tied to the area's primary house.
 *
 * A planet arriving needs a forecast, and until one is cached there are none of
 * those - the design's one stated exception to working offline. A period
 * handing over does not: its date comes from the timing answer's next lords,
 * which is what that field was added for, so the dates survive offline.
 */
import type { ForecastResult } from '../../api/client';
import type { PlanetName, SignName } from '../../copy/values';

import { AREAS } from './areas';
import type { AreaId } from './areas';
import type { ChartFacts, DashaLevel, HouseNumber } from './facts';

export type Live = 'now' | 'this-sub-period' | null;

/** Which period makes an area live, and the planet that runs it. */
export interface LiveLord {
  level: Exclude<Live, null>;
  planet: PlanetName;
}

export interface Coming {
  /** `YYYY-MM-DD`. */
  date: string;
  kind: 'planet-arriving' | 'period-changing';
  planet: PlanetName;
  house: HouseNumber;
  /**
   * Which period hands over, for a `period-changing` marker. Two handovers can
   * name the same planet years apart - one chapter and one sub-period - and
   * without the level the two lines read identically but for the date.
   */
  level?: DashaLevel;
}

function tiedTo(facts: ChartFacts, houses: HouseNumber[], planet: PlanetName | null): boolean {
  if (!planet) return false;
  return houses.some(
    (house) => facts.occupants[house].includes(planet) || facts.lordOf[house] === planet,
  );
}

/**
 * The primary houses only. A lord tied to a folded house does not make the area
 * live: the folded houses modify the reading, they are not what it is about.
 */
export function liveMarker(area: AreaId, facts: ChartFacts): Live {
  const primary = AREAS[area].primary;
  if (tiedTo(facts, primary, facts.mahadashaLord)) return 'now';
  if (tiedTo(facts, primary, facts.antardashaLord)) return 'this-sub-period';
  return null;
}

/**
 * The same answer as `liveMarker`, with the lord that gave it. "Active now"
 * on its own did not say what was active; the planet and the level do.
 */
export function liveLord(area: AreaId, facts: ChartFacts): LiveLord | null {
  const level = liveMarker(area, facts);
  if (level === null) return null;
  const planet = level === 'now' ? facts.mahadashaLord : facts.antardashaLord;
  return planet ? { level, planet } : null;
}

function housesOfArea(area: AreaId): HouseNumber[] {
  return [...AREAS[area].primary, ...AREAS[area].folded];
}

/**
 * What is coming for an area, on the day `today` (`YYYY-MM-DD`, the birth
 * place's own date).
 *
 * A saved forecast is served while its span still covers today, so its earliest
 * sign changes may be weeks behind, and a saved timing dates the handover of a
 * period that may since have turned over. Either way the date is in the past,
 * and a past date printed as what is coming is worse than no date at all - the
 * same reason the forecast cache refuses a span that has run out.
 */
export function comingMarkers(
  area: AreaId,
  facts: ChartFacts,
  forecast: ForecastResult | null,
  today: string,
): Coming[] {
  const houses = housesOfArea(area);
  const houseOfSign = new Map<SignName, HouseNumber>();
  for (const house of houses) houseOfSign.set(facts.signOfHouse[house], house);

  const markers: Coming[] = [];

  // A slow planet arriving in one of the area's signs. Often none: over ninety
  // days the slow planets frequently change no sign at all.
  for (const change of forecast?.major_transits?.sign_changes ?? []) {
    const house = houseOfSign.get(change.to_sign as SignName);
    if (house === undefined || change.date <= today) continue;
    markers.push({
      date: change.date,
      kind: 'planet-arriving',
      planet: change.planet as PlanetName,
      house,
    });
  }

  // A period handing over to a lord that rules one of the area's houses. The
  // incoming lord comes from the server, never from walking the cycle here.
  for (const change of facts.periodChanges) {
    if (change.date <= today) continue;
    // The first house is enough: a lord ruling two of the area's houses is one
    // handover, and the sentence says "this part of your chart" either way, so
    // a second line would carry nothing to tell it apart by.
    const house = (facts.housesRuledBy[change.planet] ?? []).find((h) => houses.includes(h));
    if (house === undefined) continue;
    markers.push({
      date: change.date,
      kind: 'period-changing',
      planet: change.planet,
      house,
      level: change.level,
    });
  }

  return markers.sort((left, right) => left.date.localeCompare(right.date));
}
