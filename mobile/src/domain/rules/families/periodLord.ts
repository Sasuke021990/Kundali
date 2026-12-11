/**
 * Family 9: the current period lord tied to the house.
 *
 * Fires only when a timing answer is saved: with no lord known, the rule is
 * absent rather than evaluated against nothing. The direction comes from that
 * lord's dignity, and the sentence does not repeat it - the lord is tied to this
 * house by occupying or ruling it, so family 1 or family 3 has already said so
 * on the same card, and a Neutral lord silences all three alike.
 */
import { areasOfHouse } from '../areas';
import type { ChartFacts, HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { directionOf, RULE_PLANETS } from './planets';

type Level = 'mahadasha' | 'antardasha';
type Tie = 'rules' | 'occupies';

function lordAt(facts: ChartFacts, level: Level): string | null {
  return level === 'mahadasha' ? facts.mahadashaLord : facts.antardashaLord;
}

/**
 * One tie per house, the stronger claim winning. A lord that both rules a house
 * and sits in it is one thing to know, not two, so `occupies` yields to `rules`
 * rather than filing a second near-identical sentence.
 */
function tied(facts: ChartFacts, house: HouseNumber, planet: string, tie: Tie): boolean {
  const rules = facts.lordOf[house] === planet;
  if (tie === 'rules') return rules;
  return !rules && facts.occupants[house].includes(planet as never);
}

/**
 * The first antardasha of a mahadasha is always the same lord, so an unguarded
 * sub-period rule would double the main one for the opening stretch of every
 * chapter - the same planet voting twice in the tally that decides the band.
 */
function speaksAt(facts: ChartFacts, level: Level): boolean {
  return level === 'mahadasha' || facts.antardashaLord !== facts.mahadashaLord;
}

export const periodLord: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const level of ['mahadasha', 'antardasha'] as Level[]) {
      for (const tie of ['rules', 'occupies'] as Tie[]) {
        for (const planet of RULE_PLANETS) {
          for (const direction of ['supports', 'against'] as const) {
            rules.push({
              id: `period-${level}-${tie}-${house}-${planet}`,
              area,
              house,
              direction,
              applies: (facts) =>
                speaksAt(facts, level) &&
                lordAt(facts, level) === planet &&
                tied(facts, house, planet, tie) &&
                directionOf(facts.dignity[planet as never]) === direction,
              sentence: `period-${level}-${tie}-${house}`,
              values: { planet },
              explain: level,
            });
          }
        }
      }
    }
  }
  return rules;
};
