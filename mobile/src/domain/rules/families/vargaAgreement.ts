/**
 * Family 7: D1 and D9 agreeing or disagreeing about a planet the house depends on.
 *
 * Five cases, not the cross-product of the two dignities: what the family is for
 * is whether the two charts agree, and vargottama - the same sign in both - is
 * split by direction because it doubles what the planet already does. A disagreement is evidence of a mixed
 * placement, and an area that comes out divided for that reason is a correct
 * answer rather than a failure to decide.
 */
import { areasOfHouse } from '../areas';
import type { ChartFacts, HouseNumber } from '../facts';
import type { Direction, Family, Rule } from '../rule';

import { directionOf } from './planets';
import { RULE_PLANETS } from './planets';

type Agreement =
  | 'vargottama-strong'
  | 'vargottama-weak'
  | 'agree-strong'
  | 'agree-weak'
  | 'disagree';

const DIRECTIONS: Record<Agreement, Direction> = {
  'vargottama-strong': 'supports',
  'vargottama-weak': 'against',
  'agree-strong': 'supports',
  'agree-weak': 'against',
  disagree: 'against',
};

const EXPLAINS: Record<Agreement, 'vargottama' | 'navamsha'> = {
  'vargottama-strong': 'vargottama',
  'vargottama-weak': 'vargottama',
  'agree-strong': 'navamsha',
  'agree-weak': 'navamsha',
  disagree: 'navamsha',
};

/** The house leans on a planet when it occupies it or rules it. */
function dependsOn(facts: ChartFacts, house: HouseNumber, planet: string): boolean {
  return facts.occupants[house].includes(planet as never) || facts.lordOf[house] === planet;
}

function agreementOf(facts: ChartFacts, planet: string): Agreement | null {
  const d1 = directionOf(facts.dignity[planet as never]);
  const d9 = directionOf(facts.d9Dignity[planet as never]);
  // Vargottama doubles whatever the planet already does, so the dignity has to
  // be read first: the same sign twice over is a doubled debility just as
  // readily as a doubled strength, and calling it support either way would
  // print a weakness under what supports the area.
  if (facts.vargottama[planet as never]) {
    if (!d1) return null;
    return d1 === 'supports' ? 'vargottama-strong' : 'vargottama-weak';
  }
  if (!d1 || !d9) return null;
  if (d1 === 'supports' && d9 === 'supports') return 'agree-strong';
  if (d1 === 'against' && d9 === 'against') return 'agree-weak';
  return 'disagree';
}

export const vargaAgreement: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const planet of RULE_PLANETS) {
      for (const key of Object.keys(DIRECTIONS) as Agreement[]) {
        rules.push({
          id: `varga-${house}-${planet}`,
          area,
          house,
          direction: DIRECTIONS[key],
          applies: (facts) =>
            dependsOn(facts, house, planet) && agreementOf(facts, planet) === key,
          sentence: `varga-${house}-${key}`,
          values: { planet },
          explain: EXPLAINS[key],
        });
      }
    }
  }
  return rules;
};
