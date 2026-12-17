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

/**
 * Which rung this is. Distinct from `DayReason` because the ladder asks about
 * the stars twice — once for the difficult ones, which outrank a running
 * window, once for the favourable ones, which do not. Two rows reading "Star
 * of the day" with opposite answers would read as a contradiction.
 */
export type RungName =
  | 'chandrashtama'
  | 'taraHard'
  | 'window'
  | 'combust'
  | 'taraKind'
  | 'ordinary';

/** Which window is running, in the app's words for it. */
const WINDOW_TERMS: Record<string, GlossaryKey> = {
  rahu_kaalam: 'rahuKaalam',
  gulika_kaalam: 'gulikaKaalam',
  yamaganda: 'yamaganda',
};

export interface Rung {
  name: RungName;
  reason: DayReason;
  /** What this rung would make the day, if it is the first to match. */
  band: DayBand;
  matched: boolean;
  /** The word behind this rung, where the reader can look one up. */
  term?: GlossaryKey;
}

export interface DayVerdict {
  band: DayBand;
  /** The ladder row that decided it. */
  reason: DayReason;
  /** The word behind the deciding row, where there is one to look up. */
  term?: GlossaryKey;
  /**
   * Every rung the ladder could answer, in order, with the outcome of each.
   * Rows needing a chart the reader has not saved are left out, because they
   * were not checked. `tara` appears twice: once for the difficult stars that
   * outrank a running window, once for the favourable ones that do not.
   */
  seen: Rung[];
}

export const HARD_TARA = new Set(['NAIDHANA', 'VIPAT']);
export const KIND_TARA = new Set(['PARAMA_MITRA', 'SAMPAT', 'KSHEMA']);
/** The two whose combustion the app comments on: thinking, and mood. */
const COMBUST_WATCHED = ['Mercury', 'Moon'] as const;

interface Step {
  name: RungName;
  reason: DayReason;
  band: DayBand;
  /** The fixed word behind this rung, for rungs that always mean one thing. */
  term?: GlossaryKey;
  /** True, false, or null when there is no chart to answer it. */
  holds(day: DailyPanchanga, timing: TimingResult | null, now: Date): boolean | null;
  /** The word behind this rung on this day, for rungs that vary. */
  termOn?(day: DailyPanchanga, now: Date): GlossaryKey | undefined;
}

/** The key of a window running at `now`, or null. Earliest start wins. */
function runningWindow(day: DailyPanchanga, now: Date): string | null {
  const running = Object.entries(day.inauspicious_windows)
    .filter(([, window]) => windowStatus(window as Window, now) === 'active')
    .sort(([, a], [, b]) => (a as Window).start.localeCompare((b as Window).start));
  return running[0]?.[0] ?? null;
}

const LADDER: Step[] = [
  {
    name: 'chandrashtama',
    reason: 'chandrashtama',
    band: 'avoid-deciding',
    term: 'chandrashtama',
    holds: (_day, timing) => timing && timing.daily_lunar_trigger.is_chandrashtama,
  },
  {
    name: 'taraHard',
    reason: 'tara',
    band: 'mixed',
    term: 'taraBala',
    holds: (_day, timing) => timing && HARD_TARA.has(timing.daily_lunar_trigger.tara_bala),
  },
  {
    name: 'window',
    reason: 'window',
    band: 'mixed',
    holds: (day, _timing, now) => runningWindow(day, now) !== null,
    termOn: (day, now) => {
      const key = runningWindow(day, now);
      return key === null ? undefined : WINDOW_TERMS[key];
    },
  },
  {
    name: 'combust',
    reason: 'combust',
    band: 'mixed',
    term: 'combust',
    holds: (_day, timing) => {
      if (!timing) return null;
      // A timing answer saved before the server reported this cannot say.
      const known = COMBUST_WATCHED.map((name) => timing.transits[name]?.is_combust).filter(
        (value) => value !== undefined,
      );
      return known.length === 0 ? null : known.some((value) => value === true);
    },
  },
  {
    name: 'taraKind',
    reason: 'tara',
    band: 'good',
    term: 'taraBala',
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
  let decidedTerm: GlossaryKey | undefined;
  for (const step of LADDER) {
    // `null` means the step needed a chart and there was none: not checked, so
    // not reported. `false` means it was checked and did not apply.
    const holds = step.holds(day, timing, now);
    if (holds === null) continue;
    const term = step.termOn ? step.termOn(day, now) : step.term;
    seen.push({ name: step.name, reason: step.reason, band: step.band, matched: holds, term });
    if (holds && decided === null) {
      decided = step;
      decidedTerm = term;
    }
  }
  seen.push({
    name: 'ordinary',
    reason: 'ordinary',
    band: 'ordinary',
    matched: decided === null,
  });
  return {
    band: decided?.band ?? 'ordinary',
    reason: decided?.reason ?? 'ordinary',
    term: decidedTerm,
    seen,
  };
}
