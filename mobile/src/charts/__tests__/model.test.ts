import chartFixture from '../../api/__fixtures__/chart.json';
import type { NatalChartResult } from '../../api/client';
import { chartModel, GRAHA_ORDER, signNumber, type Graha } from '../model';

const CHART = chartFixture.body.result as unknown as NatalChartResult;

it('starts at the lagna and runs through twelve houses', () => {
  const model = chartModel(CHART, 'd1');

  expect(model.lagnaSign).toBe(CHART.lagna.sign_number);
  expect(model.houses).toHaveLength(12);
  expect(model.houses[0].sign).toBe(CHART.lagna.sign_number);
  expect(model.houses.map((house) => house.house)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  ]);
});

it('places every graha exactly once', () => {
  const model = chartModel(CHART, 'd1');

  const placed = model.houses.flatMap((house) => house.grahas).map((graha) => graha.name);
  expect([...placed].sort()).toEqual([...GRAHA_ORDER].sort());
});

it('puts each graha in the house the server gave it', () => {
  const model = chartModel(CHART, 'd1');

  const inHouse = (house: number) =>
    model.houses[house - 1].grahas.map((graha) => graha.abbr);
  expect(inHouse(1)).toEqual(['Su']);
  expect(inHouse(4)).toEqual(['Mo', 'Ju']);
  expect(inHouse(11)).toEqual(['Ma', 'Sa', 'Ra']);
  expect(inHouse(3)).toEqual([]);
});

it('keeps the grahas of a house in the traditional order', () => {
  const model = chartModel(CHART, 'd1');

  expect(model.houses[10].grahas.map((graha) => graha.name)).toEqual(['Mars', 'Saturn', 'Rahu']);
});

it('marks a graha that is moving backwards', () => {
  const model = chartModel(CHART, 'd1');

  const ketu = model.houses
    .flatMap((house) => house.grahas)
    .find((graha: Graha) => graha.name === 'Ketu');
  expect(ketu).toEqual({ name: 'Ketu', abbr: 'Ke', retrograde: true });
});

it('reads the navamsha from its own lagna', () => {
  const d9 = chartModel(CHART, 'd9');

  expect(d9.lagnaSign).toBe(signNumber(CHART.navamsha_d9.lagna.d9_sign));
  expect(d9.houses[0].sign).toBe(signNumber(CHART.navamsha_d9.lagna.d9_sign));
});

it('places each graha in its navamsha sign', () => {
  const d9 = chartModel(CHART, 'd9');

  const moonHouse = d9.houses.find((house) =>
    house.grahas.some((graha) => graha.name === 'Moon'),
  );
  expect(moonHouse?.sign).toBe(signNumber(CHART.navamsha_d9.planets.Moon.d9_sign));
  expect(d9.houses.flatMap((house) => house.grahas)).toHaveLength(9);
});

it('counts houses round from the navamsha lagna', () => {
  const d9 = chartModel(CHART, 'd9');

  // Navamsha lagna is Sagittarius (9), Moon is in Capricorn (10): house 2.
  expect(d9.houses[1].sign).toBe(10);
  expect(d9.houses[1].grahas.map((graha) => graha.name)).toContain('Moon');
});

it('names the signs', () => {
  expect(signNumber('Aries')).toBe(1);
  expect(signNumber('Pisces')).toBe(12);
});

it('counts the signs round from the lagna', () => {
  const model = chartModel(CHART, 'd1');

  // Lagna is Pisces (12), so house 2 is Aries (1) and house 12 is Aquarius (11).
  expect(model.houses[1].sign).toBe(1);
  expect(model.houses[11].sign).toBe(11);
});
