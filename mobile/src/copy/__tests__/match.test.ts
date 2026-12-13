import compatibilityFixture from '../../api/__fixtures__/compatibility.json';
import type { CompatibilityResult } from '../../api/client';
import { copy } from '../../copy';
import { GLOSSARY } from '../glossary';
import {
  GANA,
  KOOTA_LABEL,
  KOOTA_ORDER,
  KOOTA_SENTENCE,
  KOOTA_TERM,
  MATCH_VERDICT,
  NADI,
  TARA_DIRECTIONS,
  VARNA,
  VASHYA,
  YONI,
} from '../match';

const ANSWER = compatibilityFixture.body.result as unknown as CompatibilityResult;

const TABLES = [VARNA, VASHYA, YONI, GANA, NADI, MATCH_VERDICT];

/** Every sentence this tab can put on screen, from every table. */
function everySentence(): string[] {
  return [
    ...TABLES.flatMap((table) => Object.values<string>(table)),
    ...Object.values<string>(KOOTA_SENTENCE),
    ...Object.values<string>(KOOTA_LABEL),
    ...Object.values<string>(TARA_DIRECTIONS),
    ...KOOTA_ORDER.map((koota) => GLOSSARY[KOOTA_TERM[koota]].what),
    ...KOOTA_ORDER.map((koota) => GLOSSARY[KOOTA_TERM[koota]].why),
    // Every Match string in copy.ts, and the four terms that are not a koota.
    ...Object.entries(copy)
      .filter(([key]) => key.startsWith('match'))
      .map(([, sentence]) => sentence),
    ...(['ashtakoota', 'gunMilan', 'manglik', 'dosha'] as const).flatMap((key) => [
      GLOSSARY[key].what,
      GLOSSARY[key].why,
    ]),
  ];
}

it('has a word for every value the contract allows', () => {
  // Each table is a Record over a union from the contract, so a value the
  // server adds is a compile error here rather than a blank on screen.
  for (const table of TABLES) {
    const sentences = Object.values<string>(table);
    expect(sentences.length).toBeGreaterThan(0);
    for (const sentence of sentences) expect(sentence.trim().length).toBeGreaterThan(0);
  }
});

it('has a word for every value the recorded answer actually sent', () => {
  const breakdown = ANSWER.ashtakoota_breakdown;
  expect(VARNA[breakdown.varna.male_varna]).toBeTruthy();
  expect(VASHYA[breakdown.vashya.male_vashya]).toBeTruthy();
  expect(YONI[breakdown.yoni.female_yoni]).toBeTruthy();
  expect(GANA[breakdown.gana.male_gana]).toBeTruthy();
  expect(NADI[breakdown.nadi.female_nadi]).toBeTruthy();
  expect(MATCH_VERDICT[ANSWER.gun_milan_summary.verdict]).toBeTruthy();
});

it('words all four verdicts as what the measures found, never as advice', () => {
  const forbidden =
    /\b(recommend\w*|advis\w*|avoid|should|must|marry|marriage|wed\w*|refuse\w*|reject\w*|unsuitable|incompatible|compatible)\b/i;
  for (const sentence of Object.values<string>(MATCH_VERDICT)) {
    expect(sentence).not.toMatch(forbidden);
  }
});

it('names the tally in every verdict, so the band is never bare', () => {
  for (const sentence of Object.values<string>(MATCH_VERDICT)) {
    expect(sentence).toMatch(/\{total\}|\{maximum\}/);
  }
});

it('claims nothing in a verdict that the band does not decide', () => {
  // The band is `total >= N and not nadi_active and manglik_compatible`
  // (compatibility.py:518-526) and nothing else. It does not say how many
  // measures agreed, nor that any koota reports a dosha - and both are
  // falsifiable: a 36 of 36 pair with a one-sided Mars reading lands in
  // ACCEPTABLE_WITH_DOSHA_REMEDIES with eight full scores and no dosha at all.
  // "The eight measures" is the fixed set, not a claim. What the band cannot
  // know is how many of them did anything, whether a dosha was reported, and
  // where the figure sits other than in its own band.
  const claims =
    /\bof them\b|\b(?:dis)?agree\w*\b|\bdosha\b|\bmiddle\b|\bhalfway\b|\bas high as\b|\breport\w*\b/i;
  for (const [band, sentence] of Object.entries(MATCH_VERDICT)) {
    expect([band, sentence.match(claims)?.[0] ?? null]).toEqual([band, null]);
  }
});

it('places every band on the scale it belongs to, so the figure means something', () => {
  for (const sentence of Object.values<string>(MATCH_VERDICT)) {
    expect(sentence).toMatch(/bands this reckoning uses/);
  }
});

it('says nothing anti-goal 4 forbids, anywhere in this tab’s words', () => {
  const forbidden =
    /\b(illness|ill|disease|death|dies?|dying|lifespan|divorce\w*|infertil\w*|barren|childless|offspring|court|lawsuit|legal|medical|doctor|widow\w*)\b/i;
  for (const sentence of everySentence()) expect(sentence).not.toMatch(forbidden);
});

it('gives every measure a label, a sentence and a term the glossary knows', () => {
  for (const koota of KOOTA_ORDER) {
    expect(KOOTA_LABEL[koota]).toBeTruthy();
    expect(KOOTA_SENTENCE[koota]).toBeTruthy();
    expect(GLOSSARY[KOOTA_TERM[koota]]).toBeTruthy();
  }
});

it('orders exactly the eight measures the server sends, and no other', () => {
  expect([...KOOTA_ORDER].sort()).toEqual(Object.keys(ANSWER.ashtakoota_breakdown).sort());
});

it('names both values in the sentence of every measure that compares two', () => {
  // Six of the eight compare a value for each person. A sentence that named
  // only one would read as a fact about the pair rather than a comparison.
  for (const koota of ['varna', 'vashya', 'yoni', 'graha_maitri', 'gana', 'nadi'] as const) {
    expect(KOOTA_SENTENCE[koota]).toContain('{male}');
    expect(KOOTA_SENTENCE[koota]).toContain('{female}');
  }
});

it('counts the Bhakoot distance from the sign it is counted from', () => {
  // moon_distance = ((male_sign - female_sign) % 12) + 1, so it counts FROM
  // her sign TO his: Leo against Gemini gives 3, and Gemini-Cancer-Leo is
  // three. The sentence therefore says his stands {forward} from hers.
  const words = KOOTA_SENTENCE.bhakoot;
  const forward = words.indexOf('{forward}');
  const back = words.indexOf('{back}');
  expect(forward).toBeGreaterThan(-1);
  expect(back).toBeGreaterThan(forward);
  expect(words.slice(0, forward)).toMatch(/^His\b/);
});

it('adds exactly the twelve terms this tab needs', () => {
  const added = [
    'ashtakoota',
    'gunMilan',
    'varna',
    'vashya',
    'taraKoota',
    'yoni',
    'grahaMaitri',
    'gana',
    'bhakoot',
    'nadiKoota',
    'manglik',
    'dosha',
  ] as const;
  for (const key of added) {
    expect(GLOSSARY[key].what.length).toBeGreaterThan(0);
    expect(GLOSSARY[key].why.length).toBeGreaterThan(0);
  }
});

it('promises nothing is "below", now that the working is behind a tap', () => {
  // Three sentences ended "The figures for each are below." The eight
  // measures moved inside the score's panel, so one of those sentences is
  // now the heading above the tap that holds them, and nothing is below.
  const sentences = [
    ...Object.values(copy).filter((value) => typeof value === 'string'),
    ...Object.values(MATCH_VERDICT),
  ];
  const promising = sentences.filter((line) => / below\./.test(line));

  expect(promising).toEqual([]);
});
