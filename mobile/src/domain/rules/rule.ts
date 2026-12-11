/**
 * A rule is a condition over the saved chart and one whole sentence.
 *
 * `sentence` holds a KEY into `mobile/src/copy/rules.ts`, not the sentence: the
 * project keeps all user-facing text in one place, and a hundred rules carrying
 * their own strings would scatter it across ten family modules. `explain` is a
 * key into the glossary the same way, so a term is written once and reached from
 * wherever it appears.
 */
import type { GlossaryKey } from '../../copy/glossary';

import type { AreaId } from './areas';
import type { ChartFacts, HouseNumber } from './facts';

export type Direction = 'supports' | 'against';

export interface Rule {
  /** Stable, shown in the evidence list and used in tests. */
  id: string;
  area: AreaId;
  /** The house this instance was generated for. */
  house: HouseNumber;
  direction: Direction;
  /** True when this rule fires for this chart. */
  applies(facts: ChartFacts): boolean;
  /** A key into `RULE_COPY`. The sentence itself lives there, whole. */
  sentence: string;
  explain: GlossaryKey;
}

/** A family instantiates its rules for one house. */
export type Family = (house: HouseNumber) => Rule[];
