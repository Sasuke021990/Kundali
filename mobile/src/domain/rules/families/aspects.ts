/**
 * Family 5: aspects onto the house.
 *
 * An aspect is as strong as the planet casting it, so the direction comes from
 * that planet's dignity. A neutral planet casts no rule, for the reason
 * `planets.ts` gives.
 */
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { directionOf, RULE_PLANETS, SPOKEN_DIGNITIES } from './planets';

export const aspects: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const planet of RULE_PLANETS) {
      for (const dignity of Object.keys(SPOKEN_DIGNITIES) as (keyof typeof SPOKEN_DIGNITIES)[]) {
        const direction = directionOf(dignity);
        if (!direction) continue;
        rules.push({
          id: `aspect-${house}-${planet}`,
          area,
          house,
          direction,
          applies: (facts) =>
            facts.aspectsOnto[house].includes(planet) && facts.dignity[planet] === dignity,
          sentence: `aspect-${house}-${dignity}`,
          values: { planet },
          explain: 'aspect',
        });
      }
    }
  }
  return rules;
};
