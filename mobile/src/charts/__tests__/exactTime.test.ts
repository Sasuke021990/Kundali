import chartFixture from '../../api/__fixtures__/chart.json';
import type { NatalChartResult } from '../../api/client';
import { exactTimeMatters } from '../exactTime';

const CHART = chartFixture.body.result as unknown as NatalChartResult;

function withLagnaDegree(chart: NatalChartResult, degree: number): NatalChartResult {
  return { ...chart, lagna: { ...chart.lagna, degree_in_sign: degree } };
}

it.each([
  [0.9, 'd1', true],
  [29.1, 'd1', true],
  [15, 'd1', false],
  [3.0, 'd9', true],
  [1.7, 'd9', false],
] as const)('a lagna at %s degrees in %s', (degree, division, expected) => {
  expect(exactTimeMatters(withLagnaDegree(CHART, degree), division)).toBe(expected);
});

it('warns at the very start and the very end of a sign', () => {
  expect(exactTimeMatters(withLagnaDegree(CHART, 0), 'd1')).toBe(true);
  expect(exactTimeMatters(withLagnaDegree(CHART, 29.99), 'd1')).toBe(true);
  expect(exactTimeMatters(withLagnaDegree(CHART, 1.01), 'd1')).toBe(false);
});

it('warns near every navamsha edge, not only the first', () => {
  // The divisions are 10/3 degrees wide: 3.33, 6.67, 10, and so on.
  expect(exactTimeMatters(withLagnaDegree(CHART, 9.8), 'd9')).toBe(true);
  expect(exactTimeMatters(withLagnaDegree(CHART, 20.2), 'd9')).toBe(true);
  expect(exactTimeMatters(withLagnaDegree(CHART, 8.3), 'd9')).toBe(false);
});
