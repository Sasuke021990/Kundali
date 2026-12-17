import type { NatalChartResult } from '../api/client';
import { rashiName } from '../copy';

/** The order a chart is read in, not alphabetical. */
export const GRAHA_ORDER = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

export type GrahaName = (typeof GRAHA_ORDER)[number];
export type GrahaAbbr = 'Su' | 'Ch' | 'Ma' | 'Bu' | 'Gu' | 'Sk' | 'Sa' | 'Ra' | 'Ke';

/** Shukra is `Sk`: both it and Shani begin "Sh", so neither may take that. */
export const ABBREVIATIONS: Record<GrahaName, GrahaAbbr> = {
  Sun: 'Su',
  Moon: 'Ch',
  Mars: 'Ma',
  Mercury: 'Bu',
  Jupiter: 'Gu',
  Venus: 'Sk',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

export const SIGN_NAMES = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

/** `number` is 1 to 12, Mesha to Meena: the sign's Sanskrit name, as a reader sees it. */
export function signName(number: number): string {
  const name = SIGN_NAMES[number - 1];
  return name ? rashiName(name) : String(number);
}

/** The other way round: `'Aries'` is 1. */
export function signNumber(name: string): number {
  return SIGN_NAMES.indexOf(name as (typeof SIGN_NAMES)[number]) + 1;
}

export interface Graha {
  name: string;
  abbr: GrahaAbbr;
  retrograde: boolean;
}

export interface ChartHouse {
  house: number;
  sign: number;
  grahas: Graha[];
}

export interface ChartModel {
  lagnaSign: number;
  /** Twelve, in house order, house 1 first. */
  houses: ChartHouse[];
}

export type Division = 'd1' | 'd9';

/** What both chart styles draw: which sign each house holds and who is in it. */
export function chartModel(chart: NatalChartResult, division: Division): ChartModel {
  if (division === 'd9') return navamshaModel(chart);
  const houses: ChartHouse[] = [];
  for (let house = 1; house <= 12; house += 1) {
    const record = chart.houses[String(house)];
    houses.push({
      house,
      sign: record?.sign_number ?? wrapSign(chart.lagna.sign_number + house - 1),
      grahas: GRAHA_ORDER.filter((name) => chart.planets[name].house === house).map((name) => ({
        name,
        abbr: ABBREVIATIONS[name],
        retrograde: chart.planets[name].is_retrograde,
      })),
    });
  }
  return { lagnaSign: chart.lagna.sign_number, houses };
}

/**
 * The navamsha is read as a chart in its own right: its own lagna, and each
 * graha counted round from it.
 */
function navamshaModel(chart: NatalChartResult): ChartModel {
  const lagnaSign = signNumber(chart.navamsha_d9.lagna.d9_sign);
  const houses: ChartHouse[] = [];
  for (let step = 0; step < 12; step += 1) {
    houses.push({ house: step + 1, sign: wrapSign(lagnaSign + step), grahas: [] });
  }
  for (const name of GRAHA_ORDER) {
    const sign = signNumber(chart.navamsha_d9.planets[name].d9_sign);
    const house = ((sign - lagnaSign + 12) % 12) + 1;
    houses[house - 1].grahas.push({
      name,
      abbr: ABBREVIATIONS[name],
      retrograde: chart.planets[name].is_retrograde,
    });
  }
  return { lagnaSign, houses };
}

function wrapSign(number: number): number {
  return ((number - 1) % 12) + 1;
}
