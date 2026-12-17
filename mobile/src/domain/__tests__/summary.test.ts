import {
  DAY_LORD_SHORT,
  KARANA_SHORT,
  NAKSHATRA_SHORT,
  TITHI_SHORT,
  YOGA_SHORT,
} from '../../copy';
import { summarise, type SummaryInput } from '../summary';

const FIXTURE: SummaryInput = {
  verdict: 'An ordinary day',
  chapter: { lord: 'Saturn', name: 'Asha', isSelf: true },
  dayLord: 'MOON',
  tithi: 'Shukla Panchami',
  nakshatra: 'Shravana',
  yoga: 'Vyaghata',
  karana: 'Balava',
};

it('reads as the paragraph that was agreed', () => {
  expect(summarise(FIXTURE)).toBe(
    'An ordinary day, and you are in your Shani chapter. ' +
      'Monday belongs to Chandra, good for home and family. ' +
      'At sunrise the tithi is Shukla Panchami, bright and productive; ' +
      'Chandra sits in Shravana, which favours study and listening; ' +
      'the yoga is Vyaghata, which is disruptive; ' +
      'the karana is Balava, favourable and energetic.',
  );
});

it('names the five limbs in the order the tradition counts them', () => {
  const text = summarise(FIXTURE);
  const places = ['Monday', 'Shukla Panchami', 'Shravana', 'Vyaghata', 'Balava'].map((word) =>
    text.indexOf(word),
  );
  expect(places.every((place) => place >= 0)).toBe(true);
  expect([...places].sort((a, b) => a - b)).toEqual(places);
});

it('names someone else’s chapter as theirs', () => {
  const text = summarise({
    ...FIXTURE,
    chapter: { lord: 'Saturn', name: 'Shashi', isSelf: false },
  });
  expect(text).toMatch(/^An ordinary day, and Shashi is in their Shani chapter\. /);
  expect(text).not.toMatch(/\byour?\b/i);
});

it('opens on the day alone when no birth is saved', () => {
  expect(summarise({ ...FIXTURE, chapter: null })).toMatch(
    /^An ordinary day\. Monday belongs to Chandra/,
  );
});

/** Every join holds: no stray comma, no blank, no lower-case opening, one ending. */
function readsWhole(text: string) {
  expect(text).not.toMatch(/[{}]|undefined|null/);
  expect(text).not.toMatch(/[,;]\s*[.,;]|\s{2}|\s[.,;]|\b(is|which|and)\s*[.,;]/);
  expect(text).toMatch(/^[A-Z].*\.$/);
  expect(text).not.toMatch(/\.\s+[a-z]/);
  expect(text).not.toMatch(/\.\./);
}

const LIMBS = ['dayLord', 'tithi', 'nakshatra', 'yoga', 'karana'] as const;

it('still reads as sentences with any set of limbs missing', () => {
  // A limb is missing when a saved payload lacks it, and equally when the
  // server names a value this build has no phrase for.
  for (const gap of [null, 'Not A Value']) {
    for (let mask = 0; mask < 2 ** LIMBS.length; mask += 1) {
      const input: SummaryInput = { ...FIXTURE };
      LIMBS.forEach((limb, bit) => {
        if (mask & (1 << bit)) input[limb] = gap;
      });
      const text = summarise(input);
      readsWhole(text);
      expect(text).not.toContain('Not A Value');
      // Whichever limb comes first, the moment they were read at comes before
      // it: all four move on during the day, and the karana every evening.
      const named = /the tithi is|Chandra sits in|the yoga is|the karana is/.exec(text);
      if (named) expect(text.slice(0, named.index)).toMatch(/At sunrise $/);
    }
  }
});

it('drops the whole clause of a missing limb, and only that one', () => {
  const text = summarise({ ...FIXTURE, yoga: null });
  expect(text).not.toMatch(/yoga/);
  expect(text).toMatch(/study and listening; the karana is Balava, favourable and energetic\.$/);
});

it('reads whole for every value the server can send', () => {
  const tables = [
    ['dayLord', DAY_LORD_SHORT],
    ['tithi', TITHI_SHORT],
    ['nakshatra', NAKSHATRA_SHORT],
    ['yoga', YOGA_SHORT],
    ['karana', KARANA_SHORT],
  ] as const;
  for (const [limb, table] of tables) {
    for (const [value, phrase] of Object.entries(table)) {
      const text = summarise({ ...FIXTURE, [limb]: value });
      readsWhole(text);
      expect(text).toContain(phrase);
      // Nothing ranks the five or settles a disagreement between them, and no
      // daytime window is mentioned: the card for those is further down.
      expect(text).not.toMatch(/\b(but|however|on balance|outweighs|despite|overall)\b/i);
      expect(text).not.toMatch(/Rahu Kaalam|Gulika|Yamaganda/);
    }
  }
});
