/** Family 1: an occupant's dignity. */
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { directionOf, RULE_PLANETS, SPOKEN_DIGNITIES } from './planets';

export const occupantDignity: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const planet of RULE_PLANETS) {
      for (const dignity of Object.keys(SPOKEN_DIGNITIES) as (keyof typeof SPOKEN_DIGNITIES)[]) {
        const direction = directionOf(dignity);
        if (!direction) continue;
        rules.push({
          id: `occupant-dignity-${house}-${planet}`,
          area,
          house,
          direction,
          applies: (facts) =>
            facts.occupants[house].includes(planet) && facts.dignity[planet] === dignity,
          sentence: `occupant-dignity-${house}-${dignity}`,
          values: { planet },
          explain: dignity === 'Exalted' ? 'exalted' : dignity === 'Own' ? 'ownSign' : 'debilitated',
        });
      }
    }
  }
  return rules;
};
