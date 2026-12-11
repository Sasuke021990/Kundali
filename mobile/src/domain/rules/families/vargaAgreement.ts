/**
 * Family 7: D1 and D9 agreeing or disagreeing about a planet the house depends on.
 *
 * Four cases, not the cross-product of the two dignities: what the family is for
 * is whether the two charts agree. A disagreement is evidence of a mixed
 * placement, and an area that comes out divided for that reason is a correct
 * answer rather than a failure to decide.
 */
import { areasOfHouse } from '../areas';
import type { ChartFacts, HouseNumber } from '../facts';
import type { Direction, Family, Rule } from '../rule';

import { directionOf } from './planets';
import { RULE_PLANETS } from './planets';

type Agreement = 'vargottama' | 'agree-strong' | 'agree-weak' | 'disagree';

const DIRECTIONS: Record<Agreement, Direction> = {
  vargottama: 'supports',
  'agree-strong': 'supports',
  'agree-weak': 'against',
  disagree: 'against',
};

const EXPLAINS: Record<Agreement, 'vargottama' | 'navamsha'> = {
  vargottama: 'vargottama',
  'agree-strong': 'navamsha',
  'agree-weak': 'navamsha',
  disagree: 'navamsha',
};

/** The house leans on a planet when it occupies it or rules it. */
function dependsOn(facts: ChartFacts, house: HouseNumber, planet: string): boolean {
  return facts.occupants[house].includes(planet as never) || facts.lordOf[house] === planet;
}

function agreementOf(facts: ChartFacts, planet: string): Agreement | null {
  if (facts.vargottama[planet as never]) return 'vargottama';
  const d1 = directionOf(facts.dignity[planet as never]);
  const d9 = directionOf(facts.d9Dignity[planet as never]);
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
