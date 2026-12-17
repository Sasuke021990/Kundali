import { HOUSE_HEADING, RULE_COPY } from '../rules';
import { GLOSSARY, TERM_WORD } from '../glossary';
import { RULED_HOUSES } from '../../domain/rules/areas';

// The panel names each house once, above its rules, so a sentence no longer
// carries the house's meaning: with it, the Money card said "the house of
// gains and allies" six times over.
const entries = Object.entries(RULE_COPY);

function words(sentence: string): number {
  return sentence.split(/\s+/).filter(Boolean).length;
}

it('names a heading for every house a rule can be about', () => {
  for (const house of RULED_HOUSES) expect(HOUSE_HEADING[house]).toMatch(/^[A-Z][a-z]+ house: /);
});

it('lets the heading carry the house, so a sentence says "this house"', () => {
  for (const [key, sentence] of entries) {
    if (/^lord-placement-(\d+)-(?!\1$)\d+$/.test(key)) continue;
    expect(`${key}: ${sentence}`).toMatch(/this (same )?house/);
    expect(`${key}: ${sentence}`).not.toMatch(/the house of/);
  }
});

it('names the other house only where the ruler has gone to it', () => {
  for (const [key, sentence] of entries) {
    const moved = /^lord-placement-(\d+)-(\d+)$/.exec(key);
    if (!moved || moved[1] === moved[2]) continue;
    expect(sentence).toMatch(/^The ruler of this house sits in the [a-z]+ house, the house of /);
  }
});

it('does not send a ruler to the house it already rules', () => {
  // "The lord of your eleventh house has gone to your eleventh house" read
  // as if it had travelled somewhere.
  for (const [key, sentence] of entries) {
    const moved = /^lord-placement-(\d+)-(\d+)$/.exec(key);
    if (!moved || moved[1] !== moved[2]) continue;
    expect(sentence).toBe('The ruler of this house sits in this same house.');
  }
});

it('keeps every sentence short enough to read at a glance', () => {
  for (const [key, sentence] of entries) {
    expect(words(sentence)).toBeLessThanOrEqual(22);
  }
});

it('says "your" nowhere, so the same sentence serves someone else’s chart', () => {
  for (const [key, sentence] of entries) expect(`${key}: ${sentence}`).not.toMatch(/\byour\b/i);
});

it('says what the two charts disagree about, rather than "one of your two charts"', () => {
  for (const [key, sentence] of entries) {
    if (!key.endsWith('-disagree')) continue;
    expect(sentence).toMatch(/birth chart and the navamsha/);
    expect(sentence).not.toMatch(/two charts/);
  }
});

it('gives every glossary entry a word a reader would write, not the code’s name for it', () => {
  for (const key of Object.keys(GLOSSARY) as (keyof typeof GLOSSARY)[]) {
    expect(TERM_WORD[key]).toMatch(/^[A-Z0-9]/);
    // A capital inside a word is the code's camelCase showing through.
    expect(TERM_WORD[key]).not.toMatch(/[a-z][A-Z]/);
  }
  expect(TERM_WORD.ownSign).toBe('Own sign');
});
