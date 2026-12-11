/**
 * Family 4: where the house lord went.
 *
 * The direction comes from the destination, not from the lord's dignity: a
 * strong planet in a difficult house is still the lord having gone there.
 * Houses 3, 5 and 9 as destinations give no rule - 5 and 9 arrive as areas
 * after this phase, and 3 reads either way.
 */
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Direction, Family, Rule } from '../rule';

export const DESTINATIONS: Readonly<Partial<Record<HouseNumber, Direction>>> = {
  1: 'supports',
  2: 'supports',
  4: 'supports',
  7: 'supports',
  10: 'supports',
  11: 'supports',
  6: 'against',
  8: 'against',
  12: 'against',
};

export const lordPlacement: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const [key, direction] of Object.entries(DESTINATIONS)) {
      const destination = Number(key) as HouseNumber;
      rules.push({
        id: `lord-placement-${house}-${destination}`,
        area,
        house,
        direction: direction as Direction,
        applies: (facts) => {
          const lord = facts.lordOf[house];
          return Boolean(lord) && facts.occupants[destination].includes(lord);
        },
        sentence: `lord-placement-${house}-${destination}`,
        values: {},
        explain: 'house',
      });
    }
  }
  return rules;
};
