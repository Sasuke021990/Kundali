/**
 * What today is for, in one word, and why.
 *
 * A ladder of five conditions, first match winning. The order is the whole
 * point: on a day that is both Chandrashtama and has a window running, the
 * app must not quietly average the two into something milder.
 *
 * Every rung is reported, not just the ones above the match, so the Why panel
 * can show the reader the whole order with the deciding row marked. A ladder
 * the reader cannot see is the hidden priority table the design rules out.
 *
 * With no profile saved the chart-dependent rows are skipped rather than
 * failed — "we checked your chart and it was fine" would be a lie when there
 * is no chart to check.
 */
import type { TimingResult } from '../api/client';
import type { components } from '../api/generated/contract';
import type { GlossaryKey } from '../copy/glossary';
import { windowStatus } from './today';

type DailyPanchanga = components['schemas']['DailyPanchanga'];
type Window = components['schemas']['Window'];

export type DayBand = 'avoid-deciding' | 'mixed' | 'good' | 'ordinary';

/** Why the band is what it is. Not a glossary key: `ordinary` explains nothing. */
export type DayReason = 'chandrashtama' | 'tara' | 'window' | 'combust' | 'ordinary';

/** The term behind a reason, where there is one to look up. */
export const glossaryFor: Partial<Record<DayReason, GlossaryKey>> = {
  chandrashtama: 'chandrashtama',
  tara: 'taraBala',
  window: 'rahuKaalam',
  combust: 'combust',
};

export interface Rung {
  reason: DayReason;
  /** What this rung would make the day, if it is the first to match. */
  band: DayBand;
  matched: boolean;
}

export interface DayVerdict {
  band: DayBand;
  /** The ladder row that decided it. */
  reason: DayReason;
  /**
   * Every rung the ladder could answer, in order, with the outcome of each.
   * Rows needing a chart the reader has not saved are left out, because they
   * were not checked. `tara` appears twice: once for the difficult stars that
   * outrank a running window, once for the favourable ones that do not.
   */
  seen: Rung[];
}

const HARD_TARA = new Set(['NAIDHANA', 'VIPAT']);
const KIND_TARA = new Set(['PARAMA_MITRA', 'SAMPAT', 'KSHEMA']);
/** The two whose combustion the app comments on: thinking, and mood. */
const COMBUST_WATCHED = ['Mercury', 'Moon'] as const;

interface Step {
  reason: DayReason;
  band: DayBand;
  /** True, false, or null when there is no chart to answer it. */
  holds(day: DailyPanchanga, timing: TimingResult | null, now: Date): boolean | null;
}

function anyWindowRunning(day: DailyPanchanga, now: Date): boolean {
  return Object.values(day.inauspicious_windows).some(
    (window: Window) => windowStatus(window, now) === 'active',
  );
}

const LADDER: Step[] = [
  {
    reason: 'chandrashtama',
    band: 'avoid-deciding',
    holds: (_day, timing) => timing && timing.daily_lunar_trigger.is_chandrashtama,
  },
  {
    reason: 'tara',
    band: 'mixed',
    holds: (_day, timing) => timing && HARD_TARA.has(timing.daily_lunar_trigger.tara_bala),
  },
  {
    reason: 'window',
    band: 'mixed',
    holds: (day, _timing, now) => anyWindowRunning(day, now),
  },
  {
    reason: 'combust',
    band: 'mixed',
    holds: (_day, timing) =>
      timing &&
      COMBUST_WATCHED.some((name) => timing.transits[name]?.is_combust === true),
  },
  {
    reason: 'tara',
    band: 'good',
    holds: (_day, timing) => timing && KIND_TARA.has(timing.daily_lunar_trigger.tara_bala),
  },
];

/** The verdict for one day, read at `now`. */
export function dayVerdict(
  day: DailyPanchanga,
  timing: TimingResult | null,
  now: Date,
): DayVerdict {
  const seen: Rung[] = [];
  let decided: Step | null = null;
  for (const step of LADDER) {
    // `null` means the step needed a chart and there was none: not checked, so
    // not reported. `false` means it was checked and did not apply.
    const holds = step.holds(day, timing, now);
    if (holds === null) continue;
    seen.push({ reason: step.reason, band: step.band, matched: holds });
    if (holds && decided === null) decided = step;
  }
  seen.push({ reason: 'ordinary', band: 'ordinary', matched: decided === null });
  return {
    band: decided?.band ?? 'ordinary',
    reason: decided?.reason ?? 'ordinary',
    seen,
  };
}
