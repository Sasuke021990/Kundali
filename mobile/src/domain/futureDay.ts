import type { ForecastResult } from '../api/client';
import type { WatchedPlanet } from '../copy/future';
import type { PlanetName, SignName, TaraBala } from '../copy/values';
import { HARD_TARA, KIND_TARA, type DayBand } from './dayVerdict';

type TimelineDay = ForecastResult['timeline'][number];

/** Something about a day that tradition reads, in the order the ladder asks. */
export type FutureMark =
  | { kind: 'chandrashtama' }
  | { kind: 'tara'; tara: TaraBala }
  | { kind: 'outshone'; planet: WatchedPlanet };

export interface FutureDay {
  /** `YYYY-MM-DD`. */
  date: string;
  band: DayBand;
  /** Every mark that holds, in the ladder's order. Empty on an ordinary day. */
  marks: FutureMark[];
  tara: TaraBala;
  /** The house Chandra passes, counted from the rising sign. */
  moonHouse: number;
  /** A main or sub-period that changes on this day. Smaller periods are not named. */
  periodChange: { level: 'main' | 'sub'; from: PlanetName; to: PlanetName } | null;
  /** Slow planets that change sign on this day. */
  signChanges: { planet: PlanetName; sign: SignName }[];
}

const WATCHED: readonly WatchedPlanet[] = ['Mercury', 'Moon'];

/**
 * Each forecast day read with Today's ladder, so a date reads the same on the
 * calendar as it does on Today when it arrives.
 *
 * The ladder's window rung is left out: a running window is an hour of the
 * day, and D26 keeps hours on Today. Everything else is the same order -
 * Chandra on the eighth, then a difficult star, then Budha or Chandra close
 * to Surya, then a kind star - first match deciding.
 */
export function readForecastDays(forecast: ForecastResult): FutureDay[] {
  const changes = forecast.major_transits?.sign_changes ?? [];
  return forecast.timeline.map((day, index) => {
    const marks = marksOf(day);
    return {
      date: day.date,
      band: bandOf(day, marks),
      marks,
      tara: day.tara_bala as TaraBala,
      moonHouse: day.transit_moon.house_from_lagna,
      periodChange: changeOf(forecast.timeline[index - 1], day),
      signChanges: changes
        .filter((change) => change.date === day.date)
        .map((change) => ({ planet: change.planet as PlanetName, sign: change.to_sign as SignName })),
    };
  });
}

function outshone(day: TimelineDay): WatchedPlanet[] {
  const close = new Set(
    day.risk_flags.filter((flag) => flag.code === 'COMBUSTION').flatMap((flag) => flag.planets),
  );
  return WATCHED.filter((planet) => close.has(planet));
}

function marksOf(day: TimelineDay): FutureMark[] {
  const tara = day.tara_bala as TaraBala;
  const marks: FutureMark[] = [];
  if (day.transit_moon.is_chandrashtama) marks.push({ kind: 'chandrashtama' });
  if (HARD_TARA.has(tara)) marks.push({ kind: 'tara', tara });
  for (const planet of outshone(day)) marks.push({ kind: 'outshone', planet });
  if (KIND_TARA.has(tara)) marks.push({ kind: 'tara', tara });
  return marks;
}

function bandOf(day: TimelineDay, marks: FutureMark[]): DayBand {
  if (day.transit_moon.is_chandrashtama) return 'avoid-deciding';
  if (HARD_TARA.has(day.tara_bala)) return 'mixed';
  if (marks.some((mark) => mark.kind === 'outshone')) return 'mixed';
  if (KIND_TARA.has(day.tara_bala)) return 'good';
  return 'ordinary';
}

/**
 * The period that turns over on this day, read by comparing it with the day
 * before. The server's own flag says only that something changed, and the
 * smallest periods change every few weeks: naming those would put a "life
 * period changes" line on a third of the calendar.
 */
function changeOf(before: TimelineDay | undefined, day: TimelineDay): FutureDay['periodChange'] {
  if (!before || !day.dasha_transition) return null;
  const [mainBefore, subBefore] = before.active_dasha.split('-') as PlanetName[];
  const [main, sub] = day.active_dasha.split('-') as PlanetName[];
  if (mainBefore && main && mainBefore !== main) return { level: 'main', from: mainBefore, to: main };
  if (subBefore && sub && subBefore !== sub) return { level: 'sub', from: subBefore, to: sub };
  return null;
}

/** The first good day strictly after `after`, or null. */
export function nextGoodDay(days: readonly FutureDay[], after: string): FutureDay | null {
  return days.find((day) => day.date > after && day.band === 'good') ?? null;
}

/** The days from `from` on, and how many of them are good or not for deciding. */
export function countAhead(
  days: readonly FutureDay[],
  from: string,
): { total: number; good: number; avoid: number; firstGood: string | null } {
  const ahead = days.filter((day) => day.date >= from);
  return {
    total: ahead.length,
    good: ahead.filter((day) => day.band === 'good').length,
    avoid: ahead.filter((day) => day.band === 'avoid-deciding').length,
    firstGood: ahead.find((day) => day.band === 'good')?.date ?? null,
  };
}
