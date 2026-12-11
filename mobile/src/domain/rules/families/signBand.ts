/**
 * Family 6: the bindu band of the house's sign.
 *
 * The band is the server's, read from the chart's own `sav_potency`, and each
 * sentence spells it with the word `POTENCY_LABEL` already uses - one word for
 * one thing. A sign at the benchmark gives no rule: it is the ordinary case,
 * and saying so would pad the tally without informing anyone.
 */
import type { Potency } from '../../../copy/values';
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Direction, Family, Rule } from '../rule';

export const BAND_DIRECTION: Readonly<Partial<Record<Potency, Direction>>> = {
  VERY_HIGH: 'supports',
  HIGH: 'supports',
  BELOW_AVERAGE: 'against',
  WEAK: 'against',
};

export const signBand: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const [band, direction] of Object.entries(BAND_DIRECTION)) {
      rules.push({
        id: `sign-band-${house}-${band}`,
        area,
        house,
        direction: direction as Direction,
        applies: (facts) => facts.bandOfSign[facts.signOfHouse[house]] === band,
        sentence: `sign-band-${house}-${band}`,
        values: {},
        explain: 'bindu',
      });
    }
  }
  return rules;
};
