import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { ForecastResult } from '../../api/client';
import { countAhead, nextGoodDay, readForecastDays, type FutureDay } from '../futureDay';
import { leanFor, planDay } from '../dayPlan';

const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
type Day = ForecastResult['timeline'][number];

/** A forecast with these days instead of the fixture's fourteen. */
function forecastOf(days: Partial<Day>[], signChanges: object[] = []): ForecastResult {
  const base = FORECAST.timeline[0]!;
  return {
    ...FORECAST,
    timeline: days.map((day, i) => ({
      ...base,
      date: `2027-01-${String(i + 1).padStart(2, '0')}`,
      risk_flags: [],
      transit_moon: { ...base.transit_moon, is_chandrashtama: false },
      dasha_transition: false,
      ...day,
    })) as Day[],
    major_transits: { ...FORECAST.major_transits, sign_changes: signChanges },
  } as ForecastResult;
}

const quiet = { tara_bala: 'MITRA' } as const;

describe('a forecast day read with Today’s ladder', () => {
  it('reads 18 December as mixed, from the setback star and Budha close to Surya', () => {
    const day = readForecastDays(FORECAST).find((d) => d.date === '2026-12-18')!;
    expect(day.band).toBe('mixed');
    expect(day.marks).toEqual([
      { kind: 'tara', tara: 'VIPAT' },
      { kind: 'outshone', planet: 'Mercury' },
    ]);
    expect(day.moonHouse).toBe(1);
  });

  it('puts Chandra on the eighth above everything else', () => {
    const day = readForecastDays(FORECAST).find((d) => d.date === '2026-12-13')!;
    expect(day.band).toBe('avoid-deciding');
    expect(day.marks[0]).toEqual({ kind: 'chandrashtama' });
  });

  it('calls a kind star good only when nothing above it holds', () => {
    const [good, spoilt] = readForecastDays(
      forecastOf([
        { tara_bala: 'SAMPAT' },
        { tara_bala: 'SAMPAT', risk_flags: [{ code: 'COMBUSTION', planets: ['Moon'] }] },
      ]),
    );
    expect(good!.band).toBe('good');
    expect(spoilt!.band).toBe('mixed');
  });

  it('reads only Budha and Chandra close to Surya, as Today does', () => {
    const [day] = readForecastDays(
      forecastOf([{ ...quiet, risk_flags: [{ code: 'COMBUSTION', planets: ['Venus', 'Mars'] }] }]),
    );
    expect(day!.band).toBe('ordinary');
    expect(day!.marks).toEqual([]);
  });

  it('names a change of main period, or of sub-period, but not a smaller one', () => {
    const days = readForecastDays(
      forecastOf([
        { ...quiet, active_dasha: 'Saturn-Moon-Venus' },
        { ...quiet, active_dasha: 'Saturn-Moon-Sun', dasha_transition: true },
        { ...quiet, active_dasha: 'Saturn-Mars-Mars', dasha_transition: true },
        { ...quiet, active_dasha: 'Mercury-Mercury-Mercury', dasha_transition: true },
      ]),
    );
    expect(days.map((d) => d.periodChange)).toEqual([
      null,
      null,
      { level: 'sub', from: 'Moon', to: 'Mars' },
      { level: 'main', from: 'Saturn', to: 'Mercury' },
    ]);
  });

  it('puts a slow planet’s change of sign on its own day', () => {
    const days = readForecastDays(
      forecastOf([quiet, quiet], [{ date: '2027-01-02', planet: 'Jupiter', from_sign: 'Leo', to_sign: 'Virgo' }]),
    );
    expect(days[0]!.signChanges).toEqual([]);
    expect(days[1]!.signChanges).toEqual([{ planet: 'Jupiter', sign: 'Virgo' }]);
  });
});

describe('counting ahead', () => {
  const days = readForecastDays(
    forecastOf([
      { tara_bala: 'SAMPAT' },
      { tara_bala: 'VIPAT' },
      { tara_bala: 'MITRA', transit_moon: { ...FORECAST.timeline[0]!.transit_moon, is_chandrashtama: true } },
      { tara_bala: 'KSHEMA' },
    ]),
  );

  it('finds the next good day strictly after the one given', () => {
    expect(nextGoodDay(days, '2027-01-01')?.date).toBe('2027-01-04');
    expect(nextGoodDay(days, '2027-01-04')).toBeNull();
  });

  it('counts the days from today on, and the good and not-for-deciding ones among them', () => {
    expect(countAhead(days, '2027-01-02')).toEqual({ total: 3, good: 1, avoid: 1, firstGood: '2027-01-04' });
  });
});

describe('a day’s plan', () => {
  const day18 = () => readForecastDays(FORECAST).find((d) => d.date === '2026-12-18')!;

  it('reads 18 December as the user agreed it', () => {
    const plan = planDay(day18(), { house: 1, band: 'strong', area: 'self' });
    expect(plan.why).toBe('The setback star (Vipat) and Budha close to Surya make it mixed.');
    expect(plan.weight).toBe('It goes better when kept simple.');
    expect(plan.lean).toBe('Its attention leans towards the self, an area this chart supports strongly.');
    expect(plan.good).toEqual([
      'Routine work, and finishing what is already started',
      'Tidying, sorting and quiet study',
      'Plans with room to move',
    ]);
    expect(plan.later).toEqual([
      'Starting something new, or making a big commitment',
      'Important talks, pitches or negotiations',
    ]);
    expect(plan.helps).toEqual([
      'Extra time between plans, for the small delays',
      'A second read of anything written, before it goes out',
      'Saying the important things twice',
    ]);
  });

  it('keeps each list to three, with no item twice', () => {
    const [day] = readForecastDays(
      forecastOf([
        {
          tara_bala: 'NAIDHANA',
          transit_moon: { ...FORECAST.timeline[0]!.transit_moon, is_chandrashtama: true },
          risk_flags: [{ code: 'COMBUSTION', planets: ['Mercury', 'Moon'] }],
        },
      ]),
    );
    const plan = planDay(day!, null);
    for (const list of [plan.good, plan.later, plan.helps]) {
      expect(list.length).toBeLessThanOrEqual(3);
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('gives every kind of day something it is good for', () => {
    const days = readForecastDays(
      forecastOf([{ tara_bala: 'SAMPAT' }, { tara_bala: 'VIPAT' }, quiet, { tara_bala: 'SADHANA' }]),
    );
    for (const day of days) expect(planDay(day, null).good.length).toBeGreaterThan(0);
  });

  it('says an ordinary day has nothing marking it, and leaves out the weight', () => {
    const [day] = readForecastDays(forecastOf([quiet]));
    const plan = planDay(day!, null);
    expect(plan.why).toBe('Nothing in this chart marks the day out, either way.');
    expect(plan.weight).toBeNull();
  });

  it('names one mark with a singular verb', () => {
    const [day] = readForecastDays(forecastOf([{ tara_bala: 'SAMPAT' }]));
    expect(planDay(day!, null).why).toBe('The gain star (Sampat) makes it a good day.');
  });
});

describe('where a day leans', () => {
  const verdicts = [
    { area: 'self', band: 'strong' },
    { area: 'money', band: 'favourable' },
  ] as Parameters<typeof leanFor>[1];

  it('takes Reading’s verdict for the area whose house Chandra passes', () => {
    expect(leanFor(11, verdicts)).toEqual({ house: 11, band: 'favourable', area: 'money' });
  });

  it('names the house alone where Reading has no area for it', () => {
    expect(leanFor(5, verdicts)).toEqual({ house: 5, band: null, area: null });
    const [day] = readForecastDays(forecastOf([quiet]));
    expect(planDay(day!, leanFor(5, verdicts)).lean).toBe('Its attention leans towards learning and creativity.');
  });
});

it('reads every fixture day without throwing', () => {
  const days: FutureDay[] = readForecastDays(FORECAST);
  expect(days).toHaveLength(14);
});
