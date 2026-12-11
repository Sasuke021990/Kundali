/**
 * Whether an area is live now, and what is coming for it.
 *
 * Live is the one rule that separates a reference page from something worth
 * opening: the current period lord tied to the area's primary house. Coming
 * needs a forecast, and until one is cached there are no coming markers at all
 * - the design's one stated exception to working offline.
 */
import type { ForecastResult } from '../../api/client';
import type { PlanetName, SignName } from '../../copy/values';

import { AREAS } from './areas';
import type { AreaId } from './areas';
import type { ChartFacts, HouseNumber } from './facts';

export type Live = 'now' | 'this-sub-period' | null;

export interface Coming {
  /** `YYYY-MM-DD`. */
  date: string;
  kind: 'planet-arriving' | 'period-changing';
  planet: PlanetName;
  house: HouseNumber;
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

function housesOfArea(area: AreaId): HouseNumber[] {
  return [...AREAS[area].primary, ...AREAS[area].folded];
}

export function comingMarkers(
  area: AreaId,
  facts: ChartFacts,
  forecast: ForecastResult | null,
): Coming[] {
  const houses = housesOfArea(area);
  const houseOfSign = new Map<SignName, HouseNumber>();
  for (const house of houses) houseOfSign.set(facts.signOfHouse[house], house);

  const markers: Coming[] = [];

  // A slow planet arriving in one of the area's signs. Often none: over ninety
  // days the slow planets frequently change no sign at all.
  for (const change of forecast?.major_transits?.sign_changes ?? []) {
    const house = houseOfSign.get(change.to_sign as SignName);
    if (house === undefined) continue;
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
    for (const house of facts.housesRuledBy[change.planet] ?? []) {
      if (!houses.includes(house)) continue;
      markers.push({
        date: change.date,
        kind: 'period-changing',
        planet: change.planet,
        house,
      });
    }
  }

  return markers.sort((left, right) => left.date.localeCompare(right.date));
}
