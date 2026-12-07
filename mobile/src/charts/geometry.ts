import type { Graha } from './model';

/** A corner in the unit square: x then y, both 0 to 1, y downwards. */
export type Point = [number, number];

const T: Point = [0.5, 0];
const R: Point = [1, 0.5];
const B: Point = [0.5, 1];
const L: Point = [0, 0.5];
const O: Point = [0.5, 0.5];
const a: Point = [0.25, 0.25];
const b: Point = [0.75, 0.25];
const c: Point = [0.75, 0.75];
const d: Point = [0.25, 0.75];
const NW: Point = [0, 0];
const NE: Point = [1, 0];
const SE: Point = [1, 1];
const SW: Point = [0, 1];

/**
 * The North Indian diamond: house 1 at top centre, the rest anticlockwise.
 * The twelve regions tile the square exactly, with no gap and no overlap.
 */
export const NORTH_HOUSES: Record<number, Point[]> = {
  1: [T, b, O, a],
  2: [NW, T, a],
  3: [NW, a, L],
  4: [L, a, O, d],
  5: [L, d, SW],
  6: [d, B, SW],
  7: [O, c, B, d],
  8: [B, c, SE],
  9: [c, R, SE],
  10: [b, R, c, O],
  11: [NE, R, b],
  12: [T, NE, b],
};

/** Where each sign sits in the South Indian four by four grid. */
export const SOUTH_CELLS: Record<number, { col: number; row: number }> = {
  12: { col: 0, row: 0 },
  1: { col: 1, row: 0 },
  2: { col: 2, row: 0 },
  3: { col: 3, row: 0 },
  4: { col: 3, row: 1 },
  5: { col: 3, row: 2 },
  6: { col: 3, row: 3 },
  7: { col: 2, row: 3 },
  8: { col: 1, row: 3 },
  9: { col: 0, row: 3 },
  10: { col: 0, row: 2 },
  11: { col: 0, row: 1 },
};

/** The middle of a region, for placing its labels and its tap target. */
export function centreOf(points: Point[]): Point {
  const total = points.reduce<Point>(([x, y], [px, py]) => [x + px, y + py], [0, 0]);
  return [total[0] / points.length, total[1] / points.length];
}

const SHOWN = 4;

/**
 * What fits in one cell: up to four grahas, otherwise the first three and how
 * many more there are. `(R)` marks one moving backwards.
 */
export function cellLabels(grahas: Graha[]): string[] {
  const label = (graha: Graha) => `${graha.abbr}${graha.retrograde ? '(R)' : ''}`;
  if (grahas.length <= SHOWN) return grahas.map(label);
  return [...grahas.slice(0, SHOWN - 1).map(label), `+${grahas.length - (SHOWN - 1)}`];
}
