/**
 * The six life areas, and the houses each one reads.
 *
 * Houses 8 and 12 get no card of their own: honest template text for upheaval
 * and loss is the hardest to write and the easiest to do harm with, so their
 * rules exist only as modifiers inside the areas below. The sixth house has
 * its own card, Health and routine (pastel restyle, decisions 7 to 9), and has
 * left Self so each of its rules counts once; under anti-goal 4 its lines
 * speak of daily routine and energy, never of illness. Houses 5 and 9 arrive
 * later as ordinary additions.
 */
import type { HouseNumber } from './facts';

export type AreaId = 'self' | 'money' | 'home' | 'career' | 'partnership' | 'health';

export interface Area {
  id: AreaId;
  /** Ranking tie-breaks read the first of these. */
  primary: HouseNumber[];
  /** Houses whose rules modify the area without a card of their own. */
  folded: HouseNumber[];
}

export const AREA_ORDER: readonly AreaId[] = [
  'self',
  'money',
  'home',
  'career',
  'partnership',
  'health',
];

export const AREAS: Record<AreaId, Area> = {
  self: { id: 'self', primary: [1], folded: [] },
  money: { id: 'money', primary: [2, 11], folded: [12] },
  home: { id: 'home', primary: [4], folded: [] },
  career: { id: 'career', primary: [10], folded: [3] },
  partnership: { id: 'partnership', primary: [7], folded: [8] },
  health: { id: 'health', primary: [6], folded: [] },
};

function housesOf(area: Area): HouseNumber[] {
  return [...area.primary, ...area.folded];
}

/** Every house any area reads, ascending. Ten of them. */
export const RULED_HOUSES: readonly HouseNumber[] = AREA_ORDER.flatMap((id) => housesOf(AREAS[id]))
  .sort((a, b) => a - b);

export function areasOfHouse(house: HouseNumber): AreaId[] {
  return AREA_ORDER.filter((id) => housesOf(AREAS[id]).includes(house));
}
