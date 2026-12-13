/**
 * An area's verdict: the tally, the five bands, and the ranking.
 *
 * Areas are counted, never ordered. Life areas are where the classical rules
 * genuinely contradict each other and no accepted precedence settles them, so
 * nothing here decides which of two rules wins - the band reports how far they
 * agree, and a near-tie is printed as a near-tie.
 *
 * The ratio and not the difference: areas cover different numbers of houses, so
 * `s - a` would make Money (three houses) outrank Home (one) structurally, and
 * a reader would see that bias as "1st of 5".
 */
import { AREAS } from './areas';
import type { AreaId } from './areas';
import type { ChartFacts } from './facts';
import type { Rule } from './rule';
import { rulesFor } from './rule';

export type AreaBand = 'quiet' | 'divided' | 'strong' | 'favourable' | 'strain';

/**
 * Every band `bandFor` can return, so a caller can walk them all.
 *
 * The type alone cannot be iterated, and the 25 area lines are checked by
 * walking this list: a band added to the type without being added here would
 * escape every one of those checks silently.
 */
export const AREA_BANDS: readonly AreaBand[] = [
  'strong',
  'favourable',
  'divided',
  'quiet',
  'strain',
];

export interface AreaVerdict {
  area: AreaId;
  band: AreaBand;
  supporting: Rule[];
  opposing: Rule[];
  /** `s / (s + a)`, or null when no rule fired. */
  ratio: number | null;
  /** True for `divided`: both sides are printed and no paragraph is. */
  printBothSides: boolean;
}

/**
 * The design's table, checked in its order. The order is load-bearing: four
 * supports and nothing against matches both `a == 0 && s >= 3` and `r > 0.6`,
 * and the first of those must win.
 */
export function bandFor(supporting: number, opposing: number): AreaBand {
  const total = supporting + opposing;
  if (total === 0) return 'quiet';
  const ratio = supporting / total;
  if (ratio >= 0.4 && ratio <= 0.6) return 'divided';
  if (opposing === 0 && supporting >= 3) return 'strong';
  if (ratio > 0.6) return 'favourable';
  return 'strain';
}

export function areaVerdict(area: AreaId, facts: ChartFacts): AreaVerdict {
  const fired = rulesFor(facts).filter((rule) => rule.area === area);
  const supporting = fired.filter((rule) => rule.direction === 'supports');
  const opposing = fired.filter((rule) => rule.direction === 'against');
  const band = bandFor(supporting.length, opposing.length);
  const total = supporting.length + opposing.length;
  return {
    area,
    band,
    supporting,
    opposing,
    ratio: total === 0 ? null : supporting.length / total,
    printBothSides: band === 'divided',
  };
}

/** The bindus of the area's primary sign — the first primary house decides. */
function primaryBindus(area: AreaId, facts: ChartFacts): number {
  const house = AREAS[area].primary[0];
  return facts.bindusBySign[facts.signOfHouse[house]] ?? 0;
}

/**
 * Ratio descending, then the primary sign's bindus descending, then the primary
 * house ascending. A quiet area has no ratio and sorts last: "nothing notable"
 * is not a position on the scale.
 */
export function rankAreas(verdicts: AreaVerdict[], facts: ChartFacts): AreaVerdict[] {
  return [...verdicts].sort((left, right) => {
    if (left.ratio === null || right.ratio === null) {
      if (left.ratio === right.ratio) return 0;
      return left.ratio === null ? 1 : -1;
    }
    if (right.ratio !== left.ratio) return right.ratio - left.ratio;
    const bindus = primaryBindus(right.area, facts) - primaryBindus(left.area, facts);
    if (bindus !== 0) return bindus;
    return AREAS[left.area].primary[0] - AREAS[right.area].primary[0];
  });
}
