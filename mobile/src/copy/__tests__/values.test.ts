import { copy } from '../../copy';
import {
  DAY_LORD,
  DAY_LORD_LABEL,
  DIGNITY,
  GRAHA,
  KARANA,
  NAKSHATRA,
  PLANET,
  POTENCY,
  POTENCY_LABEL,
  RISK,
  RISK_LABEL,
  SADE_SATI_PHASE,
  SADE_SATI_PHASE_LABEL,
  SIGN,
  TARA,
  TARA_LABEL,
  TITHI,
  YOGA,
  describe as describeValue,
} from '../values';

const TABLES: [string, Record<string, string>][] = [
  ['tithi', TITHI],
  ['nakshatra', NAKSHATRA],
  ['yoga', YOGA],
  ['karana', KARANA],
  ['day lord', DAY_LORD],
  ['dignity', DIGNITY],
  ['tara', TARA],
  ['potency', POTENCY],
  ['sade sati phase', SADE_SATI_PHASE],
  ['sign', SIGN],
  ['planet', PLANET],
  ['risk', RISK],
];

// The Record types prove coverage at compile time; these assert the sentences
// are worth showing.
it.each(TABLES)('every %s value has a sentence', (_name, table) => {
  const empty = Object.entries(table).filter(([, sentence]) => sentence.trim().length === 0);
  expect(empty).toEqual([]);
});

it.each(TABLES)('every %s sentence is a whole sentence', (_name, table) => {
  const unfinished = Object.entries(table).filter(([, s]) => !/[.!?]$/.test(s.trim()));
  expect(unfinished).toEqual([]);
});

it.each(TABLES.filter(([name]) => name !== 'dignity'))(
  'no %s sentence leaves a placeholder unfilled',
  (_name, table) => {
    expect(Object.values(table).filter((s) => s.includes('{'))).toEqual([]);
  },
);

it('every dignity sentence names the planet it is about, and nothing else', () => {
  for (const sentence of Object.values(DIGNITY)) {
    expect(sentence.match(/\{\w+\}/g)).toEqual(['{planet}']);
  }
});

it('every planet sentence says whose themes they are', () => {
  for (const [planet, sentence] of Object.entries(PLANET)) {
    expect(sentence.startsWith(`${GRAHA[planet as keyof typeof GRAHA]} stands for `)).toBe(true);
  }
});

it('an unknown code falls back to something readable', () => {
  expect(describeValue(TARA, 'FUTURE_CODE')).toBe(copy.valueUnknown);
  expect(describeValue(TARA, 'FUTURE_CODE')).not.toContain('FUTURE_CODE');
});

it('a known code returns its own sentence', () => {
  expect(describeValue(TARA, 'VIPAT')).toBe(TARA.VIPAT);
});

// Spec anti-goal 4: nothing here may state a consequence for illness, death,
// lifespan, divorce or infertility.
it('no sentence predicts illness, death or the end of a marriage', () => {
  const forbidden =
    /\b(die|dies|died|death|fatal|terminal|cancer|disease|illness|ill\b|lifespan|how long you (will )?live|divorce|infertil|barren|miscarriage|widow)/i;
  const offenders = TABLES.flatMap(([name, table]) =>
    Object.entries(table)
      .filter(([, sentence]) => forbidden.test(sentence))
      .map(([key, sentence]) => `${name}.${key}: ${sentence}`),
  );
  expect(offenders).toEqual([]);
});

it('says of every weekday what it is, what it favours and what it does not', () => {
  const DAYS = {
    SUN: 'Sunday is Surya’s day.',
    MOON: 'Monday is Chandra’s day.',
    MARS: 'Tuesday is Mangala’s day.',
    MERCURY: 'Wednesday is Budha’s day.',
    JUPITER: 'Thursday is Guru’s day.',
    VENUS: 'Friday is Shukra’s day.',
    SATURN: 'Saturday is Shani’s day.',
  };
  for (const [lord, opening] of Object.entries(DAYS)) {
    const text = DAY_LORD[lord as keyof typeof DAY_LORD];
    expect(text.startsWith(`${opening} Good for `)).toBe(true);
    expect(text).toMatch(/\. Not the day /);
    expect(text.match(/\.(\s|$)/g)).toHaveLength(3);
  }
});

// A row value needs a word; the sentence is a tap away.
describe('short labels', () => {
  const LABELS: [string, Record<string, string>, Record<string, string>][] = [
    ['day lord', DAY_LORD_LABEL, DAY_LORD],
    ['tara', TARA_LABEL, TARA],
    ['potency', POTENCY_LABEL, POTENCY],
    ['sade sati phase', SADE_SATI_PHASE_LABEL, SADE_SATI_PHASE],
    ['risk', RISK_LABEL, RISK],
  ];

  it.each(LABELS)('every %s code has a label and a sentence', (_name, labels, sentences) => {
    expect(Object.keys(labels).sort()).toEqual(Object.keys(sentences).sort());
  });

  it.each(LABELS)('no %s label is a raw code', (_name, labels) => {
    const shouting = Object.entries(labels).filter(([, label]) => /^[A-Z_]+$/.test(label));
    expect(shouting).toEqual([]);
  });

  it.each(LABELS)('every %s label is short enough for a row', (_name, labels) => {
    const long = Object.entries(labels).filter(([, label]) => label.length > 24);
    expect(long).toEqual([]);
  });
});
