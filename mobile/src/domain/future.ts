import type { ForecastResult } from '../api/client';
import type { GlossaryKey } from '../copy/glossary';
import type { PlanetName, SignName } from '../copy/values';

export type NotableKind =
  | 'chandrashtama'
  | 'combustion'
  | 'friction'
  | 'peak'
  | 'dasha-change'
  | 'sign-change';

export interface Notable {
  /** `YYYY-MM-DD`, the first day. */
  date: string;
  /**
   * The last day, when this one runs. Absent for a single day.
   *
   * Several of these conditions last as long as a transit does rather than
   * falling on one date: combustion runs every day of the recorded fourteen,
   * and the Moon sits on the eighth for two or three. One line per day would
   * bury the dates that are genuinely single under repetition.
   */
  until?: string;
  kind: NotableKind;
  planet?: PlanetName;
  sign?: SignName;
  explain: GlossaryKey;
}

/**
 * The term behind each kind. All six already exist: this tab adds none.
 *
 * Friction and peak are both Tara Bala readings in the engine - friction is the
 * days it reads Naidhana or Vipat, peak the days it reads Sadhana without
 * Chandrashtama - so both point at the same term, which is also the one row 2
 * of Today's ladder names.
 */
const EXPLAINS: Record<NotableKind, GlossaryKey> = {
  chandrashtama: 'chandrashtama',
  combustion: 'combust',
  friction: 'taraBala',
  peak: 'taraBala',
  'dasha-change': 'dasha',
  'sign-change': 'house',
};

/** The day after `date`, as `YYYY-MM-DD`. Read at noon UTC, so no zone shifts it. */
function nextDay(date: string): string {
  const noon = new Date(`${date}T12:00:00Z`).getTime();
  return new Date(noon + 86400000).toISOString().slice(0, 10);
}

/** Consecutive dates become one entry spanning them; gaps start a new one. */
function runs(dates: readonly string[], kind: NotableKind): Notable[] {
  const sorted = [...dates].sort();
  const out: Notable[] = [];
  for (const date of sorted) {
    const open = out[out.length - 1];
    if (open && nextDay(open.until ?? open.date) === date) {
      open.until = date;
      continue;
    }
    out.push({ date, kind, explain: EXPLAINS[kind] });
  }
  return out;
}

/**
 * What is worth knowing in the span the forecast covers, soonest first.
 *
 * Only the exceptions. The server marks the days itself, in four lists plus
 * the timeline's own turnovers, and ninety near-identical days would say less
 * than the handful that differ.
 *
 * Anything wholly in the past is dropped, and a run still under way is trimmed
 * to the part that is left.
 */
export function notableDates(forecast: ForecastResult, today: string): Notable[] {
  const windows = forecast.critical_windows;
  const found: Notable[] = [
    ...runs(windows.chandrashtama_dates, 'chandrashtama'),
    ...runs(windows.combustion_dates, 'combustion'),
    ...runs(windows.friction_dates, 'friction'),
    ...runs(windows.peak_execution_dates, 'peak'),
  ];

  for (const day of forecast.timeline) {
    if (day.dasha_transition) {
      found.push({ date: day.date, kind: 'dasha-change', explain: EXPLAINS['dasha-change'] });
    }
  }

  for (const change of forecast.major_transits?.sign_changes ?? []) {
    found.push({
      date: change.date,
      kind: 'sign-change',
      planet: change.planet as PlanetName,
      sign: change.to_sign as SignName,
      explain: EXPLAINS['sign-change'],
    });
  }

  return found
    .filter((entry) => (entry.until ?? entry.date) > today)
    .map((entry) => (entry.date > today ? entry : { ...entry, date: nextDay(today) }))
    // A run trimmed down to its last day is a day, not a range: "from the 20th
    // to the 20th" is what the span sentence would otherwise read.
    .map((entry) => (entry.until === entry.date ? { ...entry, until: undefined } : entry))
    .sort((left, right) => left.date.localeCompare(right.date));
}
