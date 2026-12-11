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
import { RULED_HOUSES } from './areas';
import type { ChartFacts, HouseNumber } from './facts';
import { aspects } from './families/aspects';
import { lordDignity } from './families/lordDignity';
import { lordPlacement } from './families/lordPlacement';
import { occupantAfflicted } from './families/occupantAfflicted';
import { occupantDignity } from './families/occupantDignity';
import { periodLord } from './families/periodLord';
import { signBand } from './families/signBand';
import { together } from './families/together';
import { vargaAgreement } from './families/vargaAgreement';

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
  /**
   * What the sentence's placeholders stand for - `{planet}` and nothing else so
   * far. Empty where the sentence names no value, as in families 4 and 8.
   */
  values: Record<string, string>;
  explain: GlossaryKey;
}

/** A family instantiates its rules for one house. */
export type Family = (house: HouseNumber) => Rule[];

/**
 * The nine families, in the design's order. Each is instantiated per house, so
 * the rule count is derived rather than written down.
 */
export const FAMILIES: readonly Family[] = [
  occupantDignity,
  occupantAfflicted,
  lordDignity,
  lordPlacement,
  aspects,
  signBand,
  vargaAgreement,
  together,
  periodLord,
];

/**
 * Every rule any family can state, built once. The families are pure functions
 * of a house, so there is nothing to rebuild per chart - and a screen that
 * re-rendered would otherwise re-create a few thousand closures each time.
 */
const ALL_RULES: readonly Rule[] = FAMILIES.flatMap((family) =>
  RULED_HOUSES.flatMap((house) => family(house)),
);

/** The rules this chart actually states. */
export function rulesFor(facts: ChartFacts): Rule[] {
  return ALL_RULES.filter((rule) => rule.applies(facts));
}
