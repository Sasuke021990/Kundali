import type { Graha } from '../model';
import { cellLabels, centreOf, NORTH_HOUSES, SOUTH_CELLS, type Point } from '../geometry';

function shoelaceArea(points: Point[]): number {
  let twice = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[(index + 1) % points.length];
    twice += x1 * y2 - x2 * y1;
  }
  return Math.abs(twice) / 2;
}

function graha(name: string, abbr: Graha['abbr'], retrograde = false): Graha {
  return { name, abbr, retrograde };
}

const NINE: Graha[] = [
  graha('Sun', 'Su'),
  graha('Moon', 'Mo'),
  graha('Mars', 'Ma'),
  graha('Mercury', 'Me'),
  graha('Jupiter', 'Ju'),
  graha('Venus', 'Ve'),
  graha('Saturn', 'Sa'),
  graha('Rahu', 'Ra'),
  graha('Ketu', 'Ke'),
];

it('covers the square exactly once', () => {
  const total = Object.values(NORTH_HOUSES)
    .map(shoelaceArea)
    .reduce((sum, area) => sum + area, 0);

  expect(total).toBeCloseTo(1, 6);
});

it('has a region for each of the twelve houses, inside the square', () => {
  expect(Object.keys(NORTH_HOUSES)).toHaveLength(12);
  for (const points of Object.values(NORTH_HOUSES)) {
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  }
});

it('puts house 1 at the top of the diamond', () => {
  const [x, y] = centreOf(NORTH_HOUSES[1]);

  expect(x).toBeCloseTo(0.5, 6);
  expect(y).toBeLessThan(0.5);
});

it('gives each sign its own cell around the edge of the square', () => {
  const cells = Object.values(SOUTH_CELLS);

  expect(cells).toHaveLength(12);
  expect(new Set(cells.map((cell) => `${cell.col},${cell.row}`)).size).toBe(12);
  expect(cells.some((cell) => [1, 2].includes(cell.col) && [1, 2].includes(cell.row))).toBe(false);
});

it('runs the signs clockwise from Pisces at the top left', () => {
  expect(SOUTH_CELLS[12]).toEqual({ col: 0, row: 0 });
  expect(SOUTH_CELLS[1]).toEqual({ col: 1, row: 0 });
  expect(SOUTH_CELLS[6]).toEqual({ col: 3, row: 3 });
  expect(SOUTH_CELLS[11]).toEqual({ col: 0, row: 1 });
});

it('shows up to four grahas in a cell and counts the rest', () => {
  expect(cellLabels(NINE)).toEqual(['Su', 'Mo', 'Ma', '+6']);
  expect(cellLabels(NINE.slice(0, 4))).toEqual(['Su', 'Mo', 'Ma', 'Me']);
  expect(cellLabels(NINE.slice(0, 5))).toEqual(['Su', 'Mo', 'Ma', '+2']);
  expect(cellLabels([])).toEqual([]);
});

it('marks a backwards graha in the cell', () => {
  expect(cellLabels([graha('Saturn', 'Sa', true)])).toEqual(['Sa(R)']);
});
