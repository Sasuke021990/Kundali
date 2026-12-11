/**
 * A chart stating only what a test cares about. Not a suite: jest collects
 * `*.test.ts` only, so this sits beside the tests that import it.
 */
import type { Dignity, PlanetName, Potency, SignName } from '../../../copy/values';
import type { ChartFacts, HouseNumber, PeriodChange } from '../facts';
import { HOUSE_NUMBERS } from '../facts';

const PLANETS: PlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const SIGNS: SignName[] = [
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
];

export interface FactsPatch {
  occupants?: Partial<Record<HouseNumber, PlanetName[]>>;
  lordOf?: Partial<Record<HouseNumber, PlanetName>>;
  housesRuledBy?: Partial<Record<PlanetName, HouseNumber[]>>;
  aspectsOnto?: Partial<Record<HouseNumber, PlanetName[]>>;
  dignity?: Partial<Record<PlanetName, Dignity>>;
  d9Dignity?: Partial<Record<PlanetName, Dignity>>;
  vargottama?: Partial<Record<PlanetName, boolean>>;
  combust?: Partial<Record<PlanetName, boolean>>;
  retrograde?: Partial<Record<PlanetName, boolean>>;
  bindusBySign?: Partial<Record<SignName, number>>;
  bandOfSign?: Partial<Record<SignName, Potency>>;
  signOfHouse?: Partial<Record<HouseNumber, SignName>>;
  mahadashaLord?: PlanetName | null;
  antardashaLord?: PlanetName | null;
  periodChanges?: PeriodChange[];
}

function byHouse<T>(fill: () => T, patch?: Partial<Record<HouseNumber, T>>): Record<HouseNumber, T> {
  const out = {} as Record<HouseNumber, T>;
  for (const house of HOUSE_NUMBERS) out[house] = patch?.[house] ?? fill();
  return out;
}

function byPlanet<T>(fill: T, patch?: Partial<Record<PlanetName, T>>): Record<PlanetName, T> {
  const out = {} as Record<PlanetName, T>;
  for (const planet of PLANETS) out[planet] = patch?.[planet] ?? fill;
  return out;
}

function bySign<T>(fill: T, patch?: Partial<Record<SignName, T>>): Record<SignName, T> {
  const out = {} as Record<SignName, T>;
  for (const sign of SIGNS) out[sign] = patch?.[sign] ?? fill;
  return out;
}

/**
 * `lordOf` and `housesRuledBy` are one fact read two ways, so patching either
 * derives the other. A helper that let them disagree would build charts no
 * engine can produce, and a rule reading the other direction would see nothing.
 */
function rulership(patch: FactsPatch): {
  lordOf: Record<HouseNumber, PlanetName>;
  housesRuledBy: Record<PlanetName, HouseNumber[]>;
} {
  const lordOf = {} as Record<HouseNumber, PlanetName>;
  const housesRuledBy = byPlanet<HouseNumber[]>([]);
  for (const planet of PLANETS) housesRuledBy[planet] = [];

  if (patch.housesRuledBy) {
    for (const [name, houses] of Object.entries(patch.housesRuledBy)) {
      housesRuledBy[name as PlanetName] = [...(houses ?? [])];
      for (const house of houses ?? []) lordOf[house] = name as PlanetName;
    }
  }
  if (patch.lordOf) {
    for (const [house, planet] of Object.entries(patch.lordOf)) {
      if (!planet) continue;
      const number = Number(house) as HouseNumber;
      lordOf[number] = planet;
      if (!housesRuledBy[planet].includes(number)) housesRuledBy[planet].push(number);
    }
  }
  // Any house left over gets a lord that rules nothing else, so no single
  // planet accidentally rules the whole chart.
  for (const house of HOUSE_NUMBERS) {
    if (lordOf[house]) continue;
    const planet = PLANETS[(house - 1) % PLANETS.length];
    lordOf[house] = planet;
    if (!housesRuledBy[planet].includes(house)) housesRuledBy[planet].push(house);
  }
  return { lordOf, housesRuledBy };
}

/** Everything quiet unless the patch says otherwise. */
export function factsWith(patch: FactsPatch = {}): ChartFacts {
  const signOfHouse = byHouse<SignName>(() => 'Aries', patch.signOfHouse);
  for (const house of HOUSE_NUMBERS) {
    if (!patch.signOfHouse?.[house]) signOfHouse[house] = SIGNS[(house - 1) % 12];
  }
  const { lordOf, housesRuledBy } = rulership(patch);
  return {
    occupants: byHouse<PlanetName[]>(() => [], patch.occupants),
    lordOf,
    housesRuledBy,
    aspectsOnto: byHouse<PlanetName[]>(() => [], patch.aspectsOnto),
    dignity: byPlanet<Dignity>('Neutral', patch.dignity),
    d9Dignity: byPlanet<Dignity>('Neutral', patch.d9Dignity),
    vargottama: byPlanet(false, patch.vargottama),
    combust: byPlanet(false, patch.combust),
    retrograde: byPlanet(false, patch.retrograde),
    bindusBySign: bySign(28, patch.bindusBySign),
    bandOfSign: bySign<Potency>('AVERAGE', patch.bandOfSign),
    signOfHouse,
    mahadashaLord: patch.mahadashaLord ?? null,
    antardashaLord: patch.antardashaLord ?? null,
    periodChanges: patch.periodChanges ?? [],
  };
}
