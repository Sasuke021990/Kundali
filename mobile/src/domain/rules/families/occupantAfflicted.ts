/**
 * Family 2: an occupant combust or retrograde.
 *
 * Two rules, never one averaged: a planet that is both gives the reader two
 * pieces of evidence, because they are two different things to know.
 */
import { areasOfHouse } from '../areas';
import type { HouseNumber } from '../facts';
import type { Family, Rule } from '../rule';

import { RULE_PLANETS } from './planets';

export const occupantAfflicted: Family = (house: HouseNumber): Rule[] => {
  const rules: Rule[] = [];
  for (const area of areasOfHouse(house)) {
    for (const planet of RULE_PLANETS) {
      rules.push({
        id: `occupant-combust-${house}-${planet}`,
        area,
        house,
        direction: 'against',
        applies: (facts) => facts.occupants[house].includes(planet) && facts.combust[planet],
        sentence: `occupant-combust-${house}`,
        values: { planet },
        explain: 'combust',
      });
      rules.push({
        id: `occupant-retrograde-${house}-${planet}`,
        area,
        house,
        direction: 'against',
        applies: (facts) => facts.occupants[house].includes(planet) && facts.retrograde[planet],
        sentence: `occupant-retrograde-${house}`,
        values: { planet },
        explain: 'retrograde',
      });
    }
  }
  return rules;
};
