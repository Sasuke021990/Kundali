import timingFixture from '../../api/__fixtures__/timing.json';
import dayFixture from '../../api/__fixtures__/panchanga-day.json';
import type { PanchangaResult, TimingResult } from '../../api/client';
import type { components } from '../../api/generated/contract';
import { dayVerdict, type DayReason } from '../dayVerdict';

type DailyPanchanga = components['schemas']['DailyPanchanga'];

const DAY = (dayFixture.body.result as unknown as PanchangaResult).daily_panchanga as DailyPanchanga;
const TIMING = timingFixture.body.result as unknown as TimingResult;

/** A day whose Rahu Kaalam is running at `NOON`, and one where none is. */
const NOON = new Date('2026-12-07T12:00:00+05:30');

function dayWith(windowStart: string, windowEnd: string): DailyPanchanga {
  return {
    ...DAY,
    inauspicious_windows: {
      ...DAY.inauspicious_windows,
      rahu_kaalam: { start: windowStart, end: windowEnd },
      yamaganda: { start: '2026-12-07T03:00:00+05:30', end: '2026-12-07T04:00:00+05:30' },
      gulika_kaalam: { start: '2026-12-07T04:00:00+05:30', end: '2026-12-07T05:00:00+05:30' },
    },
  };
}

const WINDOW_NOW = dayWith('2026-12-07T11:30:00+05:30', '2026-12-07T13:00:00+05:30');
const QUIET_DAY = dayWith('2026-12-07T06:00:00+05:30', '2026-12-07T07:00:00+05:30');

function timingWith(edit: {
  tara?: string;
  chandrashtama?: boolean;
  combust?: string[];
}): TimingResult {
  const combust = new Set(edit.combust ?? []);
  return {
    ...TIMING,
    daily_lunar_trigger: {
      ...TIMING.daily_lunar_trigger,
      tara_bala: (edit.tara ?? 'MITRA') as TimingResult['daily_lunar_trigger']['tara_bala'],
      is_chandrashtama: edit.chandrashtama ?? false,
    },
    transits: Object.fromEntries(
      Object.entries(TIMING.transits).map(([name, record]) => [
        name,
        { ...record, is_combust: combust.has(name) },
      ]),
    ) as TimingResult['transits'],
  };
}

const reasons = (timing: TimingResult | null, day = WINDOW_NOW): DayReason[] =>
  dayVerdict(day, timing, NOON).seen.map((row) => row.reason);

it('Chandrashtama wins over a window running at the same moment', () => {
  const verdict = dayVerdict(WINDOW_NOW, timingWith({ chandrashtama: true }), NOON);
  expect(verdict.band).toBe('avoid-deciding');
  expect(verdict.reason).toBe('chandrashtama');
});

it('a hard tara wins over a window running at the same moment', () => {
  const verdict = dayVerdict(WINDOW_NOW, timingWith({ tara: 'NAIDHANA' }), NOON);
  expect([verdict.band, verdict.reason]).toEqual(['mixed', 'tara']);
});

it('treats Vipat the same as Naidhana', () => {
  expect(dayVerdict(QUIET_DAY, timingWith({ tara: 'VIPAT' }), NOON).reason).toBe('tara');
});

it('reports a running window when the chart is quiet', () => {
  const verdict = dayVerdict(WINDOW_NOW, timingWith({}), NOON);
  expect([verdict.band, verdict.reason]).toEqual(['mixed', 'window']);
});

it('reports combustion only for Mercury or the Moon', () => {
  expect(dayVerdict(QUIET_DAY, timingWith({ combust: ['Mercury'] }), NOON).reason).toBe('combust');
  expect(dayVerdict(QUIET_DAY, timingWith({ combust: ['Moon'] }), NOON).reason).toBe('combust');
  expect(dayVerdict(QUIET_DAY, timingWith({ combust: ['Venus'] }), NOON).reason).toBe('ordinary');
});

it('calls a favourable tara good', () => {
  for (const tara of ['PARAMA_MITRA', 'SAMPAT', 'KSHEMA']) {
    const verdict = dayVerdict(QUIET_DAY, timingWith({ tara }), NOON);
    expect([tara, verdict.band, verdict.reason]).toEqual([tara, 'good', 'tara']);
  }
});

it('a quiet day with a profile reads as ordinary', () => {
  expect(dayVerdict(QUIET_DAY, timingWith({ tara: 'MITRA' }), NOON).band).toBe('ordinary');
});

it('with no profile the chart rows are skipped, not failed', () => {
  const verdict = dayVerdict(WINDOW_NOW, null, NOON);
  expect(verdict.band).toBe('mixed');
  expect(reasons(null)).toEqual(['window', 'ordinary']);
});

it('with a profile every row is looked at, in ladder order', () => {
  // `tara` twice: the difficult stars outrank a running window, the
  // favourable ones do not, so they are two rungs at different heights.
  expect(reasons(timingWith({}))).toEqual([
    'chandrashtama',
    'tara',
    'window',
    'combust',
    'tara',
    'ordinary',
  ]);
});

it('takes the band from the highest row that matched', () => {
  // Both Chandrashtama and a running window apply; the ladder must not average
  // them into something milder.
  const verdict = dayVerdict(WINDOW_NOW, timingWith({ chandrashtama: true }), NOON);
  expect(verdict.band).toBe('avoid-deciding');
});

it('every rung carries the band it would give', () => {
  const verdict = dayVerdict(QUIET_DAY, timingWith({ tara: 'SAMPAT' }), NOON);
  const good = verdict.seen.filter((row) => row.matched);
  expect(good.map((row) => [row.reason, row.band])).toEqual([['tara', 'good']]);
});

it('reports the whole ladder, not only the rows above the match', () => {
  // The reader is shown the order the app judges in. Hiding the rows below the
  // match would leave the precedence invisible.
  const verdict = dayVerdict(WINDOW_NOW, timingWith({ chandrashtama: true }), NOON);
  expect(verdict.seen).toHaveLength(6);
  expect(verdict.seen.filter((row) => row.matched).map((row) => row.reason)).toEqual([
    'chandrashtama',
    'window',
  ]);
  expect(verdict.reason).toBe('chandrashtama');
});

it('gives every rung but the last a term to look up', () => {
  const verdict = dayVerdict(WINDOW_NOW, timingWith({ tara: 'SAMPAT' }), NOON);
  const missing = verdict.seen.filter((rung) => rung.name !== 'ordinary' && !rung.term);

  expect(missing).toEqual([]);
  // `ordinary` is the absence of a finding; there is no word behind it.
  expect(verdict.seen.at(-1)?.name).toBe('ordinary');
  expect(verdict.seen.at(-1)?.term).toBeUndefined();
});

describe('what the reader is told decided the day', () => {
  it('names each rung distinctly, so the two star rows are not a contradiction', () => {
    const verdict = dayVerdict(WINDOW_NOW, timingWith({ tara: 'SAMPAT' }), NOON);
    const names = verdict.seen.map((rung) => rung.name);

    expect(names).toEqual(['chandrashtama', 'taraHard', 'window', 'combust', 'taraKind', 'ordinary']);
  });

  it('explains the window that is actually running, not always Rahu Kaalam', () => {
    const yamagandaNow: DailyPanchanga = {
      ...DAY,
      inauspicious_windows: {
        rahu_kaalam: { start: '2026-12-07T06:00:00+05:30', end: '2026-12-07T07:00:00+05:30' },
        gulika_kaalam: { start: '2026-12-07T04:00:00+05:30', end: '2026-12-07T05:00:00+05:30' },
        yamaganda: { start: '2026-12-07T11:30:00+05:30', end: '2026-12-07T13:00:00+05:30' },
      },
    };

    const verdict = dayVerdict(yamagandaNow, timingWith({}), NOON);

    expect(verdict.reason).toBe('window');
    expect(verdict.term).toBe('yamaganda');
    expect(verdict.seen.find((rung) => rung.name === 'window')?.term).toBe('yamaganda');
  });

  it('carries Rahu Kaalam when that is the window running', () => {
    const verdict = dayVerdict(WINDOW_NOW, timingWith({}), NOON);
    expect(verdict.term).toBe('rahuKaalam');
  });

  it('does not report a combustion it could not check', () => {
    // A timing answer cached by a build from before the server sent the field.
    const older = {
      ...TIMING,
      transits: Object.fromEntries(
        Object.entries(TIMING.transits).map(([name, record]) => {
          const { is_combust: _dropped, ...rest } = record as Record<string, unknown>;
          return [name, rest];
        }),
      ) as TimingResult['transits'],
      daily_lunar_trigger: { ...TIMING.daily_lunar_trigger, tara_bala: 'MITRA' },
    } as TimingResult;

    const verdict = dayVerdict(QUIET_DAY, older, NOON);

    expect(verdict.seen.map((rung) => rung.reason)).not.toContain('combust');
  });
});
