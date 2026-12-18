import type { AreaId } from '../domain/rules/areas';
import type { HouseNumber } from '../domain/rules/facts';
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

/**
 * What each area takes in, said once under its name when it opens: the
 * names alone ("Self and vitality") leave a reader guessing at the edges.
 */
export const AREA_COVERS: Readonly<Record<AreaId, string>> = {
  self: 'Covers confidence, energy and how a person comes across.',
  money: 'Covers earnings, savings, gains and spending.',
  home: 'Covers home life, family and a settled place to live.',
  partnership: 'Covers marriage, close partners and working partnerships.',
  career: 'Covers work, standing and how effort is recognised.',
  health: 'Covers daily routine, work habits and everyday energy.',
};

/**
 * What each band means from one day to the next, area by area: the verdict
 * line says where the area stands, this says what that tends to feel like.
 *
 * Thirty finished paragraphs, for the same reason as `AREA_LINE`. Each names
 * the tradition or the chart as its source, offers rather than commands, and
 * none says "your", so it reads the same on anyone's chart. Health and routine
 * speaks of rhythm, energy and rest only.
 */
export const AREA_DAY: Readonly<Record<AreaId, Readonly<Record<AreaBand, string>>>> = {
  self: {
    strong:
      'Tradition reads this as a steady sense of self: confidence comes naturally and others tend to notice it. It suits taking the lead.',
    favourable:
      'Tradition reads this as confidence that mostly holds. Some days ask for more effort to show up fully, and those pass.',
    divided:
      'Tradition reads this as confidence that comes and goes. Steady habits and people who know the person well help it hold.',
    strain:
      'Tradition reads this as confidence that is built rather than given. Small wins kept up do more than big gestures.',
    quiet: 'The chart leaves this area open, so confidence here grows mostly from what a person does.',
  },
  money: {
    strong: 'Tradition reads this as money that tends to come in steadily and stay. It suits saving and planning ahead.',
    favourable:
      'Tradition reads this as income that mostly holds, with a few leaks. Knowing where it goes keeps the good side ahead.',
    divided:
      'Tradition reads this as money that comes and goes. A simple budget and savings set aside smooth out the swings.',
    strain:
      'Tradition reads this as money that takes effort to build. Small, regular savings count for more than big bets.',
    quiet:
      'The chart says little here, so money follows plain choices more than the chart: earning, saving and spending with care.',
  },
  home: {
    strong:
      'Tradition reads this as a home that feels settled, with family close at hand. It suits making a home others like to visit.',
    favourable: 'Tradition reads this as a mostly settled home life, with the usual small frictions that pass.',
    divided:
      'Tradition reads this as home life with ups and downs. Time set aside for family and plain talk at home help it stay steady.',
    strain:
      'Tradition reads this as home life that takes effort to keep settled. Patience and shared routines at home help most.',
    quiet: 'The chart says little about home life, so it grows mostly from the care put into it.',
  },
  partnership: {
    strong:
      'Tradition reads this as close partnerships that form naturally and last. It suits working with others and committing.',
    favourable: 'Tradition reads this as partnerships that mostly go well, with some give and take along the way.',
    divided: 'Tradition reads this as partnerships with ups and downs. Patience and saying things plainly help most.',
    strain:
      'Tradition reads this as partnerships that take effort. Choosing partners with care and talking things through help most.',
    quiet:
      'The chart says little about partnership, so it grows mostly from the people chosen and the effort shared.',
  },
  career: {
    strong: 'Tradition reads this as work that gets noticed and a standing that grows. It suits taking on responsibility.',
    favourable:
      'Tradition reads this as a career that mostly moves forward, with some slow stretches along the way.',
    divided:
      'Tradition reads this as a career with ups and downs. Building skills steadily matters more than any single chance.',
    strain:
      'Tradition reads this as a career built step by step. Steady effort and patience count for more than quick moves.',
    quiet: 'The chart says little about career, so it follows mostly from skill and effort.',
  },
  health: {
    strong:
      'Tradition reads this as energy that lasts through the day and a routine that comes naturally. It suits a full schedule.',
    favourable:
      'Tradition reads this as doing well with a fixed daily rhythm: regular hours, movement and rest. Small habits kept up count for more than big plans.',
    divided:
      'Tradition reads this as energy that varies from day to day. A regular rhythm of work, movement and rest keeps it even.',
    strain:
      'Tradition reads this as a routine that takes effort to keep. Rest and a gentle, regular rhythm help more than pushing hard.',
    quiet: 'The chart says little about daily routine, so habits count for more than the chart here.',
  },
};

/**
 * Each house as one short noun, for the line that says what a ruler's
 * placement links: "So daily routine and personal energy are closely linked."
 */
export const HOUSE_TOPIC: Readonly<Partial<Record<HouseNumber, string>>> = {
  1: 'personal energy',
  2: 'earnings',
  3: 'effort',
  4: 'home life',
  6: 'daily routine',
  7: 'partnership',
  8: 'shared resources',
  10: 'career',
  11: 'gains',
  12: 'outgoings',
};

/**
 * What a reason means, one sentence after the reason itself, by the kind of
 * rule it is. A planet's part is its theme from the life chapters, so a
 * planet stands for the same things on every tab.
 */
export const AREA_MEANING = {
  rulerTied: 'So {from} and {to} are closely linked, which tradition reads as each helping the other.',
  rulerPulled: 'So this area leans towards {to}, which tradition reads as {from} needing more care.',
  rulerHome: 'Tradition reads a ruler in its own house as this area standing on firm ground.',
  rulerHomeCare: 'Tradition reads this as {from} needing more care than usual.',
  planetStrong: 'Tradition links {planet} with {theme}, and here it adds those to this area.',
  planetWeak: 'Tradition links {planet} with {theme}, and here it gives less of them to this area.',
  planetUneven: 'Tradition reads this as {planet} giving {theme} unevenly here.',
  combust: 'Tradition reads a planet this close to Surya as outshone, so {theme} show less clearly here.',
  retrograde:
    'Tradition reads a planet that appears to move backwards as slow to act, so {theme} come more slowly here.',
  countHigh: 'Tradition reads this as steady background support for this area.',
  countLow: 'Tradition reads this as less background support, so this area leans more on effort.',
  togetherStrong: 'Tradition reads several well-placed planets as a busy, well-backed area.',
  togetherWeak: 'Tradition reads this as a busy area where one planet pulls against the rest.',
} as const;
