import { copy } from '../../copy';
import {
  DAY_LORD,
  DAY_LORD_LABEL,
  DAY_LORD_SHORT,
  DIGNITY,
  GRAHA,
  KARANA,
  KARANA_SHORT,
  NAKSHATRA,
  NAKSHATRA_SHORT,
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
  TITHI_SHORT,
  YOGA,
  YOGA_SHORT,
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

it('calls a karana a time and not a day, since it is half a tithi', () => {
  // The glossary says so, and by evening the one at sunrise is always over.
  const wrong = Object.entries(KARANA).filter(
    ([, text]) => /\bday\b/i.test(text) || !/ Not the time (for|to) /.test(text),
  );
  expect(wrong).toEqual([]);
});

it('never calls a karana "fixed", a word the glossary does not explain', () => {
  const texts = [...Object.values(KARANA), ...Object.values(KARANA_SHORT)];
  expect(texts.filter((text) => /\bfixed\b/i.test(text))).toEqual([]);
});

// The point shows the long form; the summary paragraph inlines the short one.
const LONG_AND_SHORT: [string, Record<string, string>, Record<string, string>][] = [
  ['day lord', DAY_LORD, DAY_LORD_SHORT],
  ['tithi', TITHI, TITHI_SHORT],
  ['nakshatra', NAKSHATRA, NAKSHATRA_SHORT],
  ['yoga', YOGA, YOGA_SHORT],
  ['karana', KARANA, KARANA_SHORT],
];

describe.each(LONG_AND_SHORT)('the long and short forms of every %s', (_name, long, short) => {
  it('cover the same values', () => {
    expect(Object.keys(short).sort()).toEqual(Object.keys(long).sort());
  });

  it('give the long form two sentences or three', () => {
    // Three is the shape. Two is allowed where a third would be invented.
    const misshapen = Object.entries(long).filter(([, text]) => {
      const stops = text.match(/[.!?](\s|$)/g)?.length ?? 0;
      return stops < 2 || stops > 3;
    });
    expect(misshapen).toEqual([]);
  });

  it('give the short form five words at most, and no full stop', () => {
    const misshapen = Object.entries(short).filter(
      ([, text]) => /[.!?]$/.test(text) || text.split(' ').length > 5 || !/^[a-z]/.test(text),
    );
    expect(misshapen).toEqual([]);
  });

  it('never say the same thing of two values', () => {
    expect(new Set(Object.values(long)).size).toBe(Object.keys(long).length);
  });

  it('never weigh one thing against another in the short form', () => {
    // The paragraph sets five of these side by side and must not rank them.
    const weighing = /\b(but|however|though|despite|outweighs?|overall)\b/i;
    expect(Object.entries(short).filter(([, text]) => weighing.test(text))).toEqual([]);
  });
});

it('phrases every nakshatra to follow "Chandra sits in Shravana, which"', () => {
  const odd = Object.entries(NAKSHATRA_SHORT).filter(([, text]) => !text.startsWith('favours '));
  expect(odd).toEqual([]);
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
