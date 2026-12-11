import chartFixture from '../../../api/__fixtures__/chart.json';
import forecastFixture from '../../../api/__fixtures__/forecast.json';
import type { ForecastResult, NatalChartResult } from '../../../api/client';
import { chartFacts } from '../facts';
import { comingMarkers, liveMarker } from '../markers';
import { factsWith } from './factsWith';

const CHART = chartFixture.body.result as unknown as NatalChartResult;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;

function forecastWithSignChange(
  ...changes: { planet: string; to_sign: string; date: string }[]
): ForecastResult {
  return {
    ...FORECAST,
    major_transits: {
      ...FORECAST.major_transits,
      sign_changes: changes.map((c) => ({ ...c, from_sign: 'Aries' })),
    },
  } as unknown as ForecastResult;
}

describe('live now', () => {
  it('marks an area live when the mahadasha lord rules its primary house', () => {
    const facts = factsWith({ mahadashaLord: 'Saturn', housesRuledBy: { Saturn: [10] } });
    expect(liveMarker('career', facts)).toBe('now');
  });

  it('marks an area live when the mahadasha lord sits in its primary house', () => {
    const facts = factsWith({ mahadashaLord: 'Saturn', occupants: { 10: ['Saturn'] } });
    expect(liveMarker('career', facts)).toBe('now');
  });

  it('marks the sub-period when only the antardasha lord is tied', () => {
    const facts = factsWith({ antardashaLord: 'Moon', housesRuledBy: { Moon: [4] } });
    expect(liveMarker('home', facts)).toBe('this-sub-period');
  });

  it('prefers the mahadasha when both lords are tied to the area', () => {
    // A house has one lord, so the two lords tie to it differently: Saturn
    // rules the tenth, the Moon sits in it.
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      antardashaLord: 'Moon',
      housesRuledBy: { Saturn: [10] },
      occupants: { 10: ['Moon'] },
    });
    expect(liveMarker('career', facts)).toBe('now');
  });

  it('marks the sub-period when the mahadasha lord is tied elsewhere', () => {
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      antardashaLord: 'Moon',
      housesRuledBy: { Saturn: [2], Moon: [10] },
    });
    expect(liveMarker('career', facts)).toBe('this-sub-period');
    expect(liveMarker('money', facts)).toBe('now');
  });

  it('marks nothing live when no timing is saved', () => {
    expect(liveMarker('career', chartFacts(CHART, null))).toBeNull();
  });

  it('reads the primary house only, not a folded one', () => {
    // Career folds house 3; a lord tied only to 3 does not make the area live.
    const facts = factsWith({ mahadashaLord: 'Saturn', housesRuledBy: { Saturn: [3] } });
    expect(liveMarker('career', facts)).toBeNull();
  });
});

const TODAY = '2026-01-01';

describe('what is coming', () => {
  it('carries no coming markers when the span holds no sign change', () => {
    // The recorded fixture's days contain none, which is the ordinary case.
    expect(FORECAST.major_transits.sign_changes).toEqual([]);
    expect(comingMarkers('money', factsWith({}), FORECAST, TODAY)).toEqual([]);
  });

  it('carries no coming markers when no forecast is cached', () => {
    expect(comingMarkers('money', factsWith({}), null, TODAY)).toEqual([]);
  });

  it('dates a planet arriving in a house of this chart', () => {
    const forecast = forecastWithSignChange({
      planet: 'Jupiter',
      to_sign: 'Taurus',
      date: '2027-02-11',
    });
    const facts = factsWith({ signOfHouse: { 2: 'Taurus' } });
    expect(comingMarkers('money', facts, forecast, TODAY)).toEqual([
      { date: '2027-02-11', kind: 'planet-arriving', planet: 'Jupiter', house: 2 },
    ]);
  });

  it('ignores a planet arriving in a house no area of this card reads', () => {
    const forecast = forecastWithSignChange({
      planet: 'Jupiter',
      to_sign: 'Taurus',
      date: '2027-02-11',
    });
    const facts = factsWith({ signOfHouse: { 2: 'Taurus' } });
    expect(comingMarkers('career', facts, forecast, TODAY)).toEqual([]);
  });

  it('dates a period change by the house the incoming lord rules', () => {
    const facts = factsWith({
      housesRuledBy: { Mercury: [10] },
      periodChanges: [{ level: 'mahadasha', date: '2034-04-07', planet: 'Mercury' }],
    });
    expect(comingMarkers('career', facts, FORECAST, TODAY)).toEqual([
      {
        date: '2034-04-07',
        kind: 'period-changing',
        planet: 'Mercury',
        house: 10,
        level: 'mahadasha',
      },
    ]);
  });

  it('reports the soonest change first', () => {
    const forecast = forecastWithSignChange({
      planet: 'Jupiter',
      to_sign: 'Taurus',
      date: '2027-02-11',
    });
    const facts = factsWith({
      signOfHouse: { 2: 'Taurus' },
      housesRuledBy: { Mercury: [11] },
      periodChanges: [{ level: 'mahadasha', date: '2026-12-20', planet: 'Mercury' }],
    });
    expect(comingMarkers('money', facts, forecast, TODAY).map((m) => m.date)).toEqual([
      '2026-12-20',
      '2027-02-11',
    ]);
  });

  it('drops a change that has already happened', () => {
    // A forecast cached 80 days ago still covers today, so its earliest sign
    // changes are in the past. Printing one under what is coming would date the
    // future wrongly, which is worse than saying nothing.
    const facts = factsWith({ signOfHouse: { 11: 'Taurus' } });
    const forecast = forecastWithSignChange(
      { date: '2026-02-10', planet: 'Jupiter', to_sign: 'Taurus' },
      { date: '2026-06-01', planet: 'Saturn', to_sign: 'Taurus' },
    );
    const dates = comingMarkers('money', facts, forecast, '2026-04-01').map((m) => m.date);
    expect(dates).toEqual(['2026-06-01']);
  });

  it('drops a period change whose date has passed', () => {
    const facts = factsWith({
      periodChanges: [
        { level: 'pratyantardasha', date: '2026-02-11', planet: 'Mercury' },
        { level: 'mahadasha', date: '2034-04-07', planet: 'Mercury' },
      ],
      housesRuledBy: { Mercury: [11] },
    });
    const dates = comingMarkers('money', facts, null, '2026-04-01').map((m) => m.date);
    expect(dates).toEqual(['2034-04-07']);
  });

  it('names one handover once, however many of the area’s houses it rules', () => {
    // Saturn rules Capricorn and Aquarius, adjacent signs, so a chart can have
    // it ruling both of money's houses. That is one handover to report.
    const facts = factsWith({
      periodChanges: [{ level: 'mahadasha', date: '2030-01-01', planet: 'Saturn' }],
      housesRuledBy: { Saturn: [11, 12] },
    });
    const marked = comingMarkers('money', facts, null, '2026-04-01');
    expect(marked).toHaveLength(1);
  });

  it('carries the level, so two handovers to one planet read apart', () => {
    const facts = factsWith({
      periodChanges: [
        { level: 'antardasha', date: '2027-02-11', planet: 'Mercury' },
        { level: 'mahadasha', date: '2034-04-07', planet: 'Mercury' },
      ],
      housesRuledBy: { Mercury: [11] },
    });
    const marked = comingMarkers('money', facts, null, '2026-04-01');
    expect(marked.map((m) => m.level)).toEqual(['antardasha', 'mahadasha']);
  });
});
