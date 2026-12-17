import { NAKSHATRA, rashiName } from '../values';
import { SIGN_NAMES } from '../../charts/model';
import { CHANDRA_NOTE, HOUSE_ORDINAL, HOUSE_TOPIC, RISING_NOTE, STAR_NOTE } from '../birth';
import { HOUSE_HEADING } from '../rules';

it('has a sentence for every sign, rising and Chandra, and every star', () => {
  expect(Object.keys(RISING_NOTE).sort()).toEqual([...SIGN_NAMES].sort());
  expect(Object.keys(CHANDRA_NOTE).sort()).toEqual([...SIGN_NAMES].sort());
  expect(Object.keys(STAR_NOTE).sort()).toEqual(Object.keys(NAKSHATRA).sort());
  expect(Object.keys(STAR_NOTE)).toHaveLength(27);
});

it('says whose claim each sentence is, and keeps it to one sentence', () => {
  const all = [...Object.values(RISING_NOTE), ...Object.values(CHANDRA_NOTE), ...Object.values(STAR_NOTE)];
  expect(all).toHaveLength(51);
  for (const sentence of all) {
    expect(sentence).toMatch(/^Tradition (links|reads) /);
    expect(sentence.match(/[.!?](\s|$)/g)).toHaveLength(1);
  }
});

it('names the sign or star it describes', () => {
  // By its Sanskrit name: the tables are keyed by the contract's English names.
  for (const [sign, sentence] of Object.entries(RISING_NOTE)) {
    expect(sentence).toContain(`${rashiName(sign)} rising`);
  }
  for (const [sign, sentence] of Object.entries(CHANDRA_NOTE)) {
    expect(sentence).toContain(`Chandra in ${rashiName(sign)}`);
  }
  for (const [star, sentence] of Object.entries(STAR_NOTE)) {
    expect(sentence).toContain(star);
  }
});

it('names all twelve houses, in the words Reading already uses', () => {
  const houses = Array.from({ length: 12 }, (_, i) => i + 1);
  expect(houses.every((house) => HOUSE_TOPIC[house] && HOUSE_ORDINAL[house])).toBe(true);
  for (const [house, heading] of Object.entries(HOUSE_HEADING)) {
    expect(heading.toLowerCase()).toBe(`${HOUSE_ORDINAL[Number(house)]}: ${HOUSE_TOPIC[Number(house)]}`);
  }
});

it('names the fifth house without children, which the Strengths card can call least supported', () => {
  expect(HOUSE_TOPIC[5]).toBe('learning and creativity');
});
