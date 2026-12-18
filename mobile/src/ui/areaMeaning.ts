import { fill } from '../copy';
import { AREA_MEANING, HOUSE_TOPIC } from '../copy/areas';
import { PERIOD_THEME } from '../copy/future';
import { grahaName, type PlanetName } from '../copy/values';
import type { HouseNumber } from '../domain/rules/facts';
import type { Rule } from '../domain/rules/rule';
import { reasonsFromRules, type Reason } from './reason';

/** A reason an open area leads with: the rule's own sentence, then what it means. */
export interface Highlight extends Reason {
  meaning: string;
}

/** How many reasons each side of an open area leads with; the rest are under Why this. */
const LEAD = 2;

/**
 * What one rule means, in a sentence a reader without the vocabulary can
 * follow, or null for a period rule: the area's active line already says
 * which period runs through it, and saying it twice would read as two things.
 *
 * Built from whole templates by the kind of rule, never by joining words: the
 * kind is read off the rule's sentence key, which names its family.
 */
export function meaningOf(rule: Rule): string | null {
  const key = rule.sentence;
  if (key.startsWith('period-')) return null;

  if (key.startsWith('lord-placement-')) {
    const [from, to] = key.slice('lord-placement-'.length).split('-').map(Number) as HouseNumber[];
    const topics = { from: HOUSE_TOPIC[from] ?? '', to: HOUSE_TOPIC[to] ?? '' };
    if (from === to) {
      return rule.direction === 'supports'
        ? AREA_MEANING.rulerHome
        : fill(AREA_MEANING.rulerHomeCare, topics);
    }
    return fill(rule.direction === 'supports' ? AREA_MEANING.rulerTied : AREA_MEANING.rulerPulled, topics);
  }
  if (key.startsWith('sign-band-')) {
    return rule.direction === 'supports' ? AREA_MEANING.countHigh : AREA_MEANING.countLow;
  }
  if (key.startsWith('together-')) {
    return rule.direction === 'supports' ? AREA_MEANING.togetherStrong : AREA_MEANING.togetherWeak;
  }

  const planet = rule.values.planet;
  const theme = planet === undefined ? undefined : PERIOD_THEME[planet as PlanetName];
  if (!planet || !theme) return null;
  const named = { planet: grahaName(planet), theme };
  if (key.startsWith('occupant-combust-')) return fill(AREA_MEANING.combust, named);
  if (key.startsWith('occupant-retrograde-')) return fill(AREA_MEANING.retrograde, named);
  if (key.endsWith('-disagree')) return fill(AREA_MEANING.planetUneven, named);
  return fill(rule.direction === 'supports' ? AREA_MEANING.planetStrong : AREA_MEANING.planetWeak, named);
}

/**
 * The reasons an open area leads with on one side: the first two the Why this
 * panel would list, in its order, each once, with what it means. Period
 * rules are left out for the reason `meaningOf` gives.
 */
export function highlightsFor(rules: Rule[], houses: readonly HouseNumber[]): Highlight[] {
  const seen = new Set<string>();
  const kept = rules.filter((rule) => {
    if (seen.has(rule.id) || meaningOf(rule) === null) return false;
    seen.add(rule.id);
    return true;
  });
  const reasons = reasonsFromRules(kept, houses);
  return reasons.slice(0, LEAD).map((reason) => {
    const rule = kept.find((each) => each.id === reason.id) as Rule;
    return { ...reason, meaning: meaningOf(rule) as string };
  });
}
