import { copy } from '../../copy';
import {
  DAY_LORD,
  DIGNITY,
  KARANA,
  NAKSHATRA,
  PLANET,
  POTENCY,
  RISK,
  SADE_SATI_PHASE,
  SIGN,
  TARA,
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

it.each(TABLES)('no %s sentence leaves a placeholder unfilled', (_name, table) => {
  expect(Object.values(table).filter((s) => s.includes('{'))).toEqual([]);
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
