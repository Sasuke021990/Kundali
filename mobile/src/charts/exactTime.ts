import type { NatalChartResult } from '../api/client';
import type { Division } from './model';

/** About four minutes of birth time at the equator. */
const SIGN_EDGE_DEGREES = 1;
/** A navamsha is a ninth of a sign: 3 degrees 20 minutes. */
const NAVAMSHA_DEGREES = 10 / 3;
/** About two minutes of birth time. */
const NAVAMSHA_EDGE_DEGREES = 0.5;

/**
 * True when the lagna sits close enough to an edge that a few minutes either
 * way would move it, so a guessed birth time would change what is shown.
 */
export function exactTimeMatters(chart: NatalChartResult, division: Division): boolean {
  const degree = chart.lagna.degree_in_sign;
  if (division === 'd1') {
    return degree <= SIGN_EDGE_DEGREES || degree >= 30 - SIGN_EDGE_DEGREES;
  }
  const past = degree % NAVAMSHA_DEGREES;
  return Math.min(past, NAVAMSHA_DEGREES - past) <= NAVAMSHA_EDGE_DEGREES;
}
