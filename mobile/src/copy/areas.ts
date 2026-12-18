import type { AreaId } from '../domain/rules/areas';
import type { AreaBand } from '../domain/rules/verdict';

/**
 * What each band means for each area, as one plain statement.
 *
 * These are 30 finished sentences and not five area words crossed with five
 * shapes. "Mostly good for {area}" cannot be joined in Hindi or Kannada
 * without the word order breaking, so joining here would leave one part for a
 * translator to unpick. The parallel shape is for reading and reviewing them
 * as a set; it is deliberately not enforced by assembling them.
 *
 * None says "your": the same card shows for any saved person, and the profile
 * switcher already says whose chart it is. None says "rules" or "signs"
 * either: the rules are behind Why this, and in this app a sign is a rashi.
 *
 * The strain line carries its own hedge, what the reading does not claim, so
 * the harshest band never reads as a bare verdict.
 */
/**
 * Each area as it reads in the Life summary: lower case,
 * since it never starts one, and the same words as the card's own name.
 */
export const AREA_NOUN: Readonly<Record<AreaId, string>> = {
  self: 'self and vitality',
  money: 'money and income',
  home: 'home and family',
  career: 'career and standing',
  partnership: 'partnership',
  health: 'health and routine',
};

export const AREA_LINE: Readonly<Record<AreaId, Readonly<Record<AreaBand, string>>>> = {
  money: {
    strong: 'The chart is clear and positive about money.',
    favourable: 'Most of what the chart says about money is good, and a few things point the other way.',
    divided: 'Some things in the chart help with money, and some do not.',
    quiet: 'The chart says little about money, either way.',
    strain: 'Money takes effort. The chart shows where effort goes, not what will happen.',
  },
  career: {
    strong: 'The chart is clear and positive about career.',
    favourable: 'Most of what the chart says about career is good, and a few things point the other way.',
    divided: 'Some things in the chart help with career, and some do not.',
    quiet: 'The chart says little about career, either way.',
    strain: 'Career takes effort. The chart shows where effort goes, not what will happen.',
  },
  home: {
    strong: 'The chart is clear and positive about home life.',
    favourable: 'Most of what the chart says about home life is good, and a few things point the other way.',
    divided: 'Some things in the chart help home life, and some do not.',
    quiet: 'The chart says little about home life, either way.',
    strain: 'Home life takes effort. The chart shows where effort goes, not what will happen.',
  },
  partnership: {
    strong: 'The chart is clear and positive about partnership.',
    favourable: 'Most of what the chart says about partnership is good, and a few things point the other way.',
    divided: 'Some things in the chart help partnership, and some do not.',
    quiet: 'The chart says little about partnership, either way.',
    strain: 'Partnership takes effort. The chart shows where effort goes, not what will happen.',
  },
  self: {
    strong: 'The chart is clear and positive about energy and confidence.',
    favourable:
      'Most of what the chart says about energy and confidence is good, and a few things point the other way.',
    divided: 'Some things in the chart help energy and confidence, and some do not.',
    quiet: 'The chart says little about energy and confidence, either way.',
    strain: 'Energy and confidence take effort. The chart shows where effort goes, not what will happen.',
  },
  health: {
    strong: 'The chart supports steady energy and a daily routine that holds.',
    favourable:
      'Most of what the chart says about routine and energy is good, and a few things point the other way.',
    divided: 'Some things in the chart help daily routine and energy, and some do not.',
    quiet: 'The chart says little about daily routine.',
    strain: 'Daily routine takes effort. The chart shows where effort goes, not what will happen.',
  },
};

/**
 * The mostly good line when nothing in the chart points the other way: one or
 * two rules for and none against is not strong, but the favourable line's
 * "a few things point the other way" would be untrue.
 */
export const AREA_LINE_UNOPPOSED: Readonly<Record<AreaId, string>> = {
  money: 'What the chart says about money is good, though it says only a little.',
  career: 'What the chart says about career is good, though it says only a little.',
  home: 'What the chart says about home life is good, though it says only a little.',
  partnership: 'What the chart says about partnership is good, though it says only a little.',
  self: 'What the chart says about energy and confidence is good, though it says only a little.',
  health: 'What the chart says about routine and energy is good, though it says only a little.',
};
