import { AREA_ORDER } from '../../domain/rules/areas';
import { AREA_BANDS } from '../../domain/rules/verdict';
import { copy } from '../../copy';
import { AREA_COVERS, AREA_DAY, AREA_LINE, AREA_LINE_UNOPPOSED } from '../areas';

it('has a line for every area at every band', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).toMatch(/\S/);
    }
  }
});

it('gives no two areas the same line', () => {
  const lines = AREA_ORDER.flatMap((area) => AREA_BANDS.map((band) => AREA_LINE[area][band]));
  expect(lines).toHaveLength(30);
  expect(new Set(lines).size).toBe(lines.length);
});

it('says nothing about illness, death or a relationship ending', () => {
  const forbidden = /\b(ill|illness|sick|death|die|lifespan|divorce|separat|infertil|disease)/i;
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).not.toMatch(forbidden);
    }
  }
});

it('says rules, never signs, because a sign is a rashi here', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).not.toMatch(/\bsigns?\b/i);
    }
  }
});

it('knows every band the tally can produce', () => {
  expect(AREA_BANDS).toHaveLength(5);
  expect([...AREA_BANDS].sort()).toEqual(
    ['divided', 'favourable', 'quiet', 'strain', 'strong'].sort(),
  );
});

it('no longer carries the generic band notes', () => {
  for (const key of [
    'areaStrongNote',
    'areaFavourableNote',
    'areaDividedNote',
    'areaQuietNote',
    'areaStrainNote',
  ]) {
    expect(key in copy).toBe(false);
  }
});

it('reads the same on anyone’s chart: no line says "your"', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).not.toMatch(/\byour\b/i);
    }
  }
});

it('says in the strain line itself what the chart does not claim', () => {
  for (const area of AREA_ORDER) {
    expect(AREA_LINE[area].strain).toMatch(/not what will happen\.$/);
  }
  expect('areaStrainHedge' in copy).toBe(false);
});

it('labels each band in plain words', () => {
  expect([copy.areaStrong, copy.areaFavourable, copy.areaDivided, copy.areaStrain, copy.areaQuiet]).toEqual([
    'Strong',
    'Mostly good',
    'Mixed',
    'Needs effort',
    'Little to say',
  ]);
});

describe('a mostly good area with nothing against it', () => {
  it('has its own line for every area, saying nothing points the other way', () => {
    for (const area of AREA_ORDER) {
      const line = AREA_LINE_UNOPPOSED[area];
      expect(line).toMatch(/\S/);
      expect(line).not.toMatch(/other way/);
      expect(line).not.toBe(AREA_LINE[area].favourable);
      expect(line).not.toMatch(/\byour\b/i);
      expect(line).not.toMatch(/\bsigns?\b/i);
      expect(line).not.toMatch(/\b(ill|illness|sick|death|die|lifespan|divorce|separat|infertil|disease)/i);
    }
  });
});

describe('what an open area says beyond its verdict', () => {
  it('says what each area covers', () => {
    for (const area of AREA_ORDER) {
      expect(AREA_COVERS[area]).toMatch(/^Covers \S.*\.$/);
    }
  });

  it('has a day-to-day reading for every area at every band, no two alike', () => {
    const lines = AREA_ORDER.flatMap((area) => AREA_BANDS.map((band) => AREA_DAY[area][band]));
    expect(lines).toHaveLength(30);
    expect(new Set(lines).size).toBe(30);
  });

  it('names the tradition or the chart in every day-to-day reading, and never says your or sign', () => {
    for (const area of AREA_ORDER) {
      for (const band of AREA_BANDS) {
        const line = AREA_DAY[area][band];
        expect([area, band, /^(Tradition reads this as|The chart )/.test(line)]).toEqual([area, band, true]);
        expect(line).not.toMatch(/\byour\b/i);
        expect(line).not.toMatch(/\bsigns?\b/i);
        expect(line).not.toMatch(/\b(ill|illness|sick|death|die|disease|divorce|separat|health)/i);
      }
    }
  });

  it('labels the day-to-day reading in plain words, and has no lead-reason labels left', () => {
    expect(copy.areaDayLabel).toBe('Day to day');
    expect('areaHelpsLabel' in copy).toBe(false);
    expect('areaAgainstLabel' in copy).toBe(false);
  });
});
