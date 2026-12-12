import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { ForecastResult } from '../../api/client';
import { GLOSSARY } from '../../copy/glossary';
import { notableDates } from '../future';

const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
const BEFORE = '2026-12-06';

function quiet(): ForecastResult {
  return {
    ...FORECAST,
    critical_windows: {
      chandrashtama_dates: [],
      combustion_dates: [],
      friction_dates: [],
      peak_execution_dates: [],
    },
    major_transits: { ...FORECAST.major_transits, sign_changes: [] },
    timeline: FORECAST.timeline.map((day) => ({ ...day, dasha_transition: false })),
  } as unknown as ForecastResult;
}

it('reports the soonest first', () => {
  const dates = notableDates(FORECAST, BEFORE).map((n) => n.date);
  expect(dates).toEqual([...dates].sort());
});

it('collapses a run of days into one span', () => {
  // Combustion runs every day of this fourteen-day fixture, and over ninety
  // days it would run longer still. Fourteen rows saying the same thing is
  // not fourteen things to know.
  const combust = notableDates(FORECAST, BEFORE).filter((n) => n.kind === 'combustion');
  expect(combust).toHaveLength(1);
  expect(combust[0]).toMatchObject({ date: '2026-12-07', until: '2026-12-20' });
});

it('keeps a single day single, with no span', () => {
  const peak = notableDates(FORECAST, BEFORE).filter((n) => n.kind === 'peak');
  expect(peak).toHaveLength(1);
  expect(peak[0].date).toBe('2026-12-11');
  expect(peak[0].until).toBeUndefined();
});

it('splits a kind that comes back after a gap', () => {
  // Friction falls on the 8th, the 12th and the 18th: three separate runs.
  const friction = notableDates(FORECAST, BEFORE).filter((n) => n.kind === 'friction');
  expect(friction.map((n) => n.date)).toEqual(['2026-12-08', '2026-12-12', '2026-12-18']);
  expect(friction.every((n) => n.until === undefined)).toBe(true);
});

it('spans the two days the Moon sits on the eighth', () => {
  const found = notableDates(FORECAST, BEFORE).filter((n) => n.kind === 'chandrashtama');
  expect(found).toHaveLength(1);
  expect(found[0]).toMatchObject({ date: '2026-12-13', until: '2026-12-14' });
});

it('says nothing for a quiet three months', () => {
  expect(notableDates(quiet(), BEFORE)).toEqual([]);
});

it('drops what has already happened, and trims a run to what is left', () => {
  const found = notableDates(FORECAST, '2026-12-12');
  expect(found.every((n) => (n.until ?? n.date) > '2026-12-12')).toBe(true);
  const combust = found.filter((n) => n.kind === 'combustion');
  expect(combust[0].date).toBe('2026-12-13');
});

it('drops everything once the whole span is past', () => {
  expect(notableDates(FORECAST, '2099-01-01')).toEqual([]);
});

it('names a planet arriving in a sign', () => {
  const withChange = {
    ...FORECAST,
    major_transits: {
      ...FORECAST.major_transits,
      sign_changes: [
        { date: '2026-12-19', planet: 'Jupiter', from_sign: 'Aries', to_sign: 'Taurus' },
      ],
    },
  } as unknown as ForecastResult;
  const found = notableDates(withChange, BEFORE).filter((n) => n.kind === 'sign-change');
  expect(found).toHaveLength(1);
  expect(found[0]).toMatchObject({ planet: 'Jupiter', sign: 'Taurus' });
});

it('marks the day a chapter turns over', () => {
  const withTurn = {
    ...FORECAST,
    timeline: FORECAST.timeline.map((day, i) => ({ ...day, dasha_transition: i === 5 })),
  } as unknown as ForecastResult;
  const found = notableDates(withTurn, BEFORE).filter((n) => n.kind === 'dasha-change');
  expect(found).toHaveLength(1);
  expect(found[0].date).toBe(FORECAST.timeline[5].date);
});

it('gives every entry a glossary key the glossary knows', () => {
  for (const entry of notableDates(FORECAST, BEFORE)) {
    expect(GLOSSARY[entry.explain]).toBeTruthy();
  }
});

it('keeps a run trimmed to its last day a single day, not a range', () => {
  // A fourteen-day combustion read on its second-to-last day leaves one day,
  // and "from the 13th to the 13th" is not a range.
  const found = notableDates(FORECAST, '2026-12-19');
  const combust = found.filter((n) => n.kind === 'combustion');
  expect(combust).toHaveLength(1);
  expect(combust[0].date).toBe('2026-12-20');
  expect(combust[0].until).toBeUndefined();
});
