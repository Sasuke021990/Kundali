import chartFixture from '../../api/__fixtures__/chart.json';
import type { NatalChartResult } from '../../api/client';
import { chartModel, GRAHA_ORDER, type Graha } from '../model';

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

it('counts the signs round from the lagna', () => {
  const model = chartModel(CHART, 'd1');

  // Lagna is Pisces (12), so house 2 is Aries (1) and house 12 is Aquarius (11).
  expect(model.houses[1].sign).toBe(1);
  expect(model.houses[11].sign).toBe(11);
});
