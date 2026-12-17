import { fill, grahaName } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import { RULE_COPY } from '../copy/rules';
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
}

/**
 * The rules behind an area's verdict, as reasons a panel can show.
 *
 * A `Rule` holds a key into `RULE_COPY` rather than its sentence, so the
 * filling happens here and the panel stays ignorant of where sentences live.
 */
export function reasonsFromRules(rules: Rule[]): Reason[] {
  return rules.map((rule) => ({
    id: rule.id,
    claim: fill(RULE_COPY[rule.sentence], displayed(rule.values)),
    term: rule.explain,
  }));
}

/** A rule carries the server's planet name; the sentence shows the app's. */
function displayed(values: Rule['values']): Rule['values'] {
  return values.planet === undefined
    ? values
    : { ...values, planet: grahaName(values.planet) };
}
