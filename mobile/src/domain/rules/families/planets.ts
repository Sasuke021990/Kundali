/** The nine bodies a rule can speak about, and the dignities worth speaking of. */
import type { Dignity, PlanetName } from '../../../copy/values';
import type { Direction } from '../rule';

export const RULE_PLANETS: readonly PlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

/**
 * The nodes are retrograde in every chart the engine can produce - it requires
 * it - so a rule about it would be true of everyone and news to no one.
 */
export const RETROGRADE_PLANETS: readonly PlanetName[] = RULE_PLANETS.filter(
  (planet) => planet !== 'Rahu' && planet !== 'Ketu',
);

/** The Sun is never combust by its own light, and the nodes never at all. */
export const COMBUST_PLANETS: readonly PlanetName[] = RULE_PLANETS.filter(
  (planet) => planet !== 'Sun' && planet !== 'Rahu' && planet !== 'Ketu',
);

/**
 * Neutral is absent on purpose. A neutral placement is not evidence either way,
 * and emitting it would pad the tally with rules that point nowhere - dragging
 * every ratio toward the divided band for want of information rather than
 * because the rules disagree.
 */
export const SPOKEN_DIGNITIES: Readonly<Partial<Record<Dignity, Direction>>> = {
  Exalted: 'supports',
  Own: 'supports',
  Debilitated: 'against',
};

export function directionOf(dignity: Dignity): Direction | null {
  return SPOKEN_DIGNITIES[dignity] ?? null;
}
