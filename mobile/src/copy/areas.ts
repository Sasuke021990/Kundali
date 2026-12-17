import type { AreaId } from '../domain/rules/areas';
import type { AreaBand } from '../domain/rules/verdict';

/**
 * What each band means for each area, as one whole sentence.
 *
 * The five band notes this replaces explained the tally rather than the area:
 * the same sentence appeared on all five cards and said nothing about money,
 * work or home, so a reader learned how the band was computed instead of what
 * it meant for them.
 *
 * These are 25 finished sentences and not five area words crossed with five
 * shapes. "Mostly good for {area}" cannot be joined in Hindi or Kannada
 * without the word order breaking, and the rule sentences already in the app
 * are whole, so joining here would leave one part for a translator to unpick.
 * The parallel shape is for reading and reviewing them as a set; it is
 * deliberately not enforced by assembling them.
 *
 * They say "rules" and never "signs": in this app a sign is a rashi, and the
 * same card already reads "Based on {n} rules".
 */
/**
 * Each area as it reads inside a sentence of the Reading summary: lower case,
 * since it never starts one, and the same words as the card's own name.
 */
export const AREA_NOUN: Readonly<Record<AreaId, string>> = {
  self: 'self and vitality',
  money: 'money and income',
  home: 'home and family',
  career: 'career and standing',
  partnership: 'partnership',
};

export const AREA_LINE: Readonly<Record<AreaId, Readonly<Record<AreaBand, string>>>> = {
  money: {
    strong: 'Your chart is clear about money. Every rule points the same way.',
    favourable: 'Mostly good for money. A few rules point the other way.',
    divided: 'Your chart is split on money. Some rules help, some do not.',
    quiet: 'Your chart says nothing about money, either way.',
    strain: 'Money takes effort here. More rules point against than for.',
  },
  career: {
    strong: 'Your chart is clear about work. Every rule points the same way.',
    favourable: 'Mostly good for work. A few rules point the other way.',
    divided: 'Your chart is split on work. Some rules help, some do not.',
    quiet: 'Your chart says nothing about work, either way.',
    strain: 'Work takes effort here. More rules point against than for.',
  },
  home: {
    strong: 'Your chart is clear about home. Every rule points the same way.',
    favourable: 'Mostly good for home life. A few rules point the other way.',
    divided: 'Your chart is split on home. Some rules help, some do not.',
    quiet: 'Your chart says nothing about home, either way.',
    strain: 'Home takes effort here. More rules point against than for.',
  },
  partnership: {
    strong: 'Your chart is clear about partnership. Every rule points the same way.',
    favourable: 'Mostly good for partnership. A few rules point the other way.',
    divided: 'Your chart is split on partnership. Some rules help, some do not.',
    quiet: 'Your chart says nothing about partnership, either way.',
    strain: 'Partnership takes effort here. More rules point against than for.',
  },
  self: {
    strong: 'Your chart is clear about your energy. Every rule points the same way.',
    favourable: 'Mostly good for your energy. A few rules point the other way.',
    divided: 'Your chart is split here. Some rules help your energy, some do not.',
    quiet: 'Your chart says nothing about your energy, either way.',
    strain: 'Your energy takes effort here. More rules point against than for.',
  },
};
