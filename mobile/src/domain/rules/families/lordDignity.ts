/** Family 3: the house lord's dignity, wherever in the chart it sits. */
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { directionOf, RULE_PLANETS, SPOKEN_DIGNITIES } from './planets';

export const lordDignity: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const planet of RULE_PLANETS) {
      for (const dignity of Object.keys(SPOKEN_DIGNITIES) as (keyof typeof SPOKEN_DIGNITIES)[]) {
        const direction = directionOf(dignity);
        if (!direction) continue;
        rules.push({
          id: `lord-dignity-${house}-${planet}`,
          area,
          house,
          direction,
          applies: (facts) =>
            facts.lordOf[house] === planet && facts.dignity[planet] === dignity,
          sentence: `lord-dignity-${house}-${dignity}`,
          values: { planet },
          explain: dignity === 'Exalted' ? 'exalted' : dignity === 'Own' ? 'ownSign' : 'debilitated',
        });
      }
    }
  }
  return rules;
};
