import type { NatalChartResult } from '../api/client';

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
export type GrahaAbbr = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke';

export const ABBREVIATIONS: Record<GrahaName, GrahaAbbr> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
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

/** `signNumber` is 1 to 12, Aries to Pisces. */
export function signName(signNumber: number): string {
  return SIGN_NAMES[signNumber - 1] ?? String(signNumber);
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

/** What both chart styles draw: which sign each house holds and who is in it. */
export function chartModel(chart: NatalChartResult, division: 'd1'): ChartModel {
  void division;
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

function wrapSign(signNumber: number): number {
  return ((signNumber - 1) % 12) + 1;
}
