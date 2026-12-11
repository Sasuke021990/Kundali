/**
 * What a saved chart states, read once into the shape the rules ask questions of.
 *
 * Every field comes from the chart the app already holds, plus the cached timing
 * answer for the dasha lords. No field is calculated here: where a value carries
 * meaning the server has already said which case it is, and this module only
 * re-indexes what it was given.
 */
import type { NatalChartResult, TimingResult } from '../../api/client';
import type { Dignity, PlanetName, Potency, SignName } from '../../copy/values';

export type HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export const HOUSE_NUMBERS: readonly HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** The three levels, soonest change first — the order `periodChanges` reports. */
export const DASHA_LEVELS = ['pratyantardasha', 'antardasha', 'mahadasha'] as const;

export type DashaLevel = (typeof DASHA_LEVELS)[number];

export interface PeriodChange {
  level: DashaLevel;
  /** `YYYY-MM-DD`, the day the level's current lord hands over. */
  date: string;
  planet: PlanetName;
}

export interface ChartFacts {
  occupants: Record<HouseNumber, PlanetName[]>;
  lordOf: Record<HouseNumber, PlanetName>;
  housesRuledBy: Record<PlanetName, HouseNumber[]>;
  aspectsOnto: Record<HouseNumber, PlanetName[]>;
  dignity: Record<PlanetName, Dignity>;
  d9Dignity: Record<PlanetName, Dignity>;
  vargottama: Record<PlanetName, boolean>;
  combust: Record<PlanetName, boolean>;
  retrograde: Record<PlanetName, boolean>;
  bindusBySign: Record<SignName, number>;
  bandOfSign: Record<SignName, Potency>;
  signOfHouse: Record<HouseNumber, SignName>;
  /** Null when no timing answer is saved: the lord is not known, not absent. */
  mahadashaLord: PlanetName | null;
  antardashaLord: PlanetName | null;
  /** Empty when no timing is saved. Soonest first. */
  periodChanges: PeriodChange[];
}

function emptyByHouse<T>(make: () => T): Record<HouseNumber, T> {
  const out = {} as Record<HouseNumber, T>;
  for (const house of HOUSE_NUMBERS) out[house] = make();
  return out;
}

export function chartFacts(chart: NatalChartResult, timing: TimingResult | null): ChartFacts {
  const occupants = emptyByHouse<PlanetName[]>(() => []);
  const signOfHouse = {} as Record<HouseNumber, SignName>;
  for (const house of HOUSE_NUMBERS) {
    const record = chart.houses[String(house) as keyof typeof chart.houses];
    occupants[house] = [...record.planets] as PlanetName[];
    signOfHouse[house] = record.sign;
  }

  const housesRuledBy = {} as Record<PlanetName, HouseNumber[]>;
  const lordOf = {} as Record<HouseNumber, PlanetName>;
  const aspectsOnto = emptyByHouse<PlanetName[]>(() => []);
  const dignity = {} as Record<PlanetName, Dignity>;
  const combust = {} as Record<PlanetName, boolean>;
  const retrograde = {} as Record<PlanetName, boolean>;

  for (const [name, placement] of Object.entries(chart.planets)) {
    const planet = name as PlanetName;
    const ruled = (placement.lord_of_houses ?? []) as HouseNumber[];
    housesRuledBy[planet] = [...ruled];
    // The server says which houses a planet rules; reading it the other way round
    // keeps classical rulership in one place, which is the engine.
    for (const house of ruled) lordOf[house] = planet;
    for (const house of (placement.aspected_houses ?? []) as HouseNumber[]) {
      aspectsOnto[house].push(planet);
    }
    dignity[planet] = placement.dignity;
    combust[planet] = placement.is_combust;
    retrograde[planet] = placement.is_retrograde;
  }

  const d9Dignity = {} as Record<PlanetName, Dignity>;
  const vargottama = {} as Record<PlanetName, boolean>;
  for (const [name, placement] of Object.entries(chart.navamsha_d9.planets)) {
    d9Dignity[name as PlanetName] = placement.d9_dignity;
    vargottama[name as PlanetName] = placement.is_vargottama;
  }

  const dasha = timing?.active_dasha ?? null;
  const periods = dasha?.periods ?? null;
  const nextLords = dasha?.next_lords ?? null;
  const periodChanges: PeriodChange[] = [];
  if (periods && nextLords) {
    for (const level of DASHA_LEVELS) {
      const span = periods[level];
      const planet = nextLords[level];
      if (span?.end && planet) periodChanges.push({ level, date: span.end, planet });
    }
  }

  return {
    occupants,
    lordOf,
    housesRuledBy,
    aspectsOnto,
    dignity,
    d9Dignity,
    vargottama,
    combust,
    retrograde,
    bindusBySign: chart.ashtakavarga.sarvashtakavarga as Record<SignName, number>,
    // A chart saved before the server banded every sign has no bands at all.
    // Empty makes family 6 silent for that chart, which is the honest answer
    // until a refresh reaches a server - and offline there may never be one.
    bandOfSign: (chart.ashtakavarga.sav_potency ?? {}) as Record<SignName, Potency>,
    signOfHouse,
    mahadashaLord: dasha?.mahadasha ?? null,
    antardashaLord: dasha?.antardasha ?? null,
    periodChanges,
  };
}
