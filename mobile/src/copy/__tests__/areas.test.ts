import { AREA_ORDER } from '../../domain/rules/areas';
import { AREA_BANDS } from '../../domain/rules/verdict';
import { copy } from '../../copy';
import { AREA_LINE } from '../areas';

it('has a line for every area at every band', () => {
  for (const area of AREA_ORDER) {
    for (const band of AREA_BANDS) {
      expect(AREA_LINE[area][band]).toMatch(/\S/);
    }
  }
});

it('gives no two areas the same line', () => {
  const lines = AREA_ORDER.flatMap((area) => AREA_BANDS.map((band) => AREA_LINE[area][band]));
  expect(lines).toHaveLength(25);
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
