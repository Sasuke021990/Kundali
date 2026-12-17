import { fill, grahaName } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import { HOUSE_HEADING, RULE_COPY } from '../copy/rules';
import type { HouseNumber } from '../domain/rules/facts';
import type { Rule } from '../domain/rules/rule';

export interface Reason {
  /**
   * Stable, and used as the row's key. Two rules can own the same sentence for
   * different houses, so the sentence itself will not serve.
   */
  id: string;
  /** One whole sentence, already filled. */
  claim: string;
  /** The word the claim turns on, if it has one. */
  term?: GlossaryKey;
  /** The heading the claim sits under: the house it is about. */
  group?: string;
}

/**
 * The rules behind an area's verdict, as reasons a panel can show.
 *
 * A `Rule` holds a key into `RULE_COPY` rather than its sentence, so the
 * filling happens here and the panel stays ignorant of where sentences live.
 */
export function reasonsFromRules(rules: Rule[], houses: readonly HouseNumber[] = []): Reason[] {
  return order(rules, houses).map((rule) => ({
    id: rule.id,
    claim: fill(RULE_COPY[rule.sentence], displayed(rule.values)),
    term: rule.explain,
    group: houses.length > 0 ? HOUSE_HEADING[rule.house] : undefined,
  }));
}

/**
 * The rules house by house, in the area's own order, and otherwise as they
 * came. The sentences say "this house", so a rule out of its house's group
 * would be about the wrong one.
 */
function order(rules: Rule[], houses: readonly HouseNumber[]): Rule[] {
  if (houses.length === 0) return rules;
  const rank = (rule: Rule) => {
    const at = houses.indexOf(rule.house);
    return at === -1 ? houses.length : at;
  };
  return rules
    .map((rule, index) => ({ rule, index }))
    .sort((left, right) => rank(left.rule) - rank(right.rule) || left.index - right.index)
    .map(({ rule }) => rule);
}

/** A rule carries the server's planet name; the sentence shows the app's. */
function displayed(values: Rule['values']): Rule['values'] {
  return values.planet === undefined
    ? values
    : { ...values, planet: grahaName(values.planet) };
}
