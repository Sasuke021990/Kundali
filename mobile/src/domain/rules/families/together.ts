/**
 * Family 8: two or more occupants together.
 *
 * The sentence names neither the planets nor how many: a list built at render
 * is the concatenation the project forbids, and families 1 and 2 already speak
 * for each planet individually, so the reader sees which they are. A mixed
 * group gives no rule - a third opinion on facts those families have already
 * stated would count the same planets twice in the tally.
 */
import { areasOfHouse } from '../areas';
import type { ChartFacts, HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { directionOf } from './planets';

function crowd(facts: ChartFacts, house: HouseNumber): string[] {
  return facts.occupants[house];
}

export const together: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    rules.push({
      id: `together-${house}-strong`,
      area,
      house,
      direction: 'supports',
      applies: (facts) => {
        const planets = crowd(facts, house);
        return (
          planets.length >= 2 &&
          planets.every((planet) => directionOf(facts.dignity[planet as never]) === 'supports')
        );
      },
      sentence: `together-${house}-strong`,
      values: {},
      explain: 'house',
    });
    rules.push({
      id: `together-${house}-weak`,
      area,
      house,
      direction: 'against',
      applies: (facts) => {
        const planets = crowd(facts, house);
        return (
          planets.length >= 2 &&
          planets.some((planet) => facts.dignity[planet as never] === 'Debilitated')
        );
      },
      sentence: `together-${house}-weak`,
      values: {},
      explain: 'house',
    });
  }
  return rules;
};
