import * as values from '../values';
import { copy } from '../../copy';
import { AREA_LINE } from '../areas';
import * as birth from '../birth';
import * as future from '../future';
import { GLOSSARY } from '../glossary';
import * as match from '../match';
import { RULE_COPY } from '../rules';

/** Every string reachable from a module or a table, with the path to it. */
function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) => strings(inner, `${path}.${key}`));
}

const EVERYTHING = [
  ...strings(copy, 'copy'),
  ...strings({ ...values }, 'values'),
  ...strings({ ...match }, 'match'),
  ...strings(GLOSSARY, 'glossary'),
  ...strings(RULE_COPY, 'rules'),
  ...strings(AREA_LINE, 'areas'),
  ...strings({ ...birth }, 'birth'),
  ...strings({ ...future }, 'future'),
];

it('gives every graha its Sanskrit name', () => {
  expect(values.GRAHA).toEqual({
    Sun: 'Surya',
    Moon: 'Chandra',
    Mars: 'Mangala',
    Mercury: 'Budha',
    Jupiter: 'Guru',
    Venus: 'Shukra',
    Saturn: 'Shani',
    Rahu: 'Rahu',
    Ketu: 'Ketu',
  });
});

it('keeps no English graha name in any sentence, whichever table holds it', () => {
  const english = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\b/;
  expect(EVERYTHING.length).toBeGreaterThan(400);
  expect(EVERYTHING.filter(([, text]) => english.test(text)).map(([path]) => path)).toEqual([]);
});

it('gives every rashi its Sanskrit name', () => {
  expect(values.RASHI).toEqual({
    Aries: 'Mesha',
    Taurus: 'Vrishabha',
    Gemini: 'Mithuna',
    Cancer: 'Karka',
    Leo: 'Simha',
    Virgo: 'Kanya',
    Libra: 'Tula',
    Scorpio: 'Vrishchika',
    Sagittarius: 'Dhanu',
    Capricorn: 'Makara',
    Aquarius: 'Kumbha',
    Pisces: 'Meena',
  });
  expect(values.rashiName('Pisces')).toBe('Meena');
  expect(values.rashiName('Nowhere')).toBe('Nowhere');
});

it('keeps no English rashi name in any sentence, whichever table holds it', () => {
  const english = /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/;
  expect(EVERYTHING.filter(([, text]) => english.test(text)).map(([path]) => path)).toEqual([]);
});

it('leaves words that merely contain a graha name alone', () => {
  expect(copy.todaySunrise).toBe('Sunrise');
  expect(copy.todaySunset).toBe('Sunset');
  expect(copy.todayRahu).toBe('Rahu Kaalam');
  expect(copy.noSunrise).toContain('Surya does not rise here today');
  expect(values.DAY_LORD.SUN).toMatch(/^Sunday/);
});

it('never puts an article in front of a graha, which is a name', () => {
  // "The Sun" renamed word for word is "The Surya", which no one says.
  const article = /\bthe (Surya|Chandra|Mangala|Budha|Guru|Shukra|Shani)\b(?! (chapter|sign))/i;
  expect(EVERYTHING.filter(([, text]) => article.test(text)).map(([path]) => path)).toEqual([]);
});

it('falls back to the server’s own word for a body this build does not know', () => {
  expect(values.grahaName('Saturn')).toBe('Shani');
  expect(values.grahaName('Pluto')).toBe('Pluto');
});
