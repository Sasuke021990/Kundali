import chartFixture from '../../../api/__fixtures__/chart.json';
import timingFixture from '../../../api/__fixtures__/timing.json';
import type { NatalChartResult, TimingResult } from '../../../api/client';
import { factsWith } from './factsWith';
import type { AreaId } from '../areas';
import { chartFacts } from '../facts';
import type { AreaVerdict } from '../verdict';
import { areaVerdict, bandFor, rankAreas } from '../verdict';

const CHART = chartFixture.body.result as unknown as NatalChartResult;
const TIMING = timingFixture.body.result as unknown as TimingResult;

function verdictFor(area: AreaId, s: number, a: number): AreaVerdict {
  return {
    area,
    band: bandFor(s, a),
    supporting: Array.from({ length: s }, (_, i) => ({ id: `s${i}` })) as never,
    opposing: Array.from({ length: a }, (_, i) => ({ id: `a${i}` })) as never,
    ratio: s + a === 0 ? null : s / (s + a),
    printBothSides: bandFor(s, a) === 'divided',
  };
}

describe('an area verdict', () => {
  it('reads a near-tie as divided, at both ends of the interval and in the middle', () => {
    for (const [s, a] of [
      [2, 3],
      [1, 1],
      [3, 2],
    ] as const) {
      expect(bandFor(s, a)).toBe('divided');
    }
  });

  it('prefers strong over favourable when nothing opposes', () => {
    expect(bandFor(4, 0)).toBe('strong');
    expect(bandFor(3, 0)).toBe('strong');
    expect(bandFor(2, 0)).toBe('favourable');
  });

  it('reads a clear majority as favourable and a clear minority as under strain', () => {
    expect(bandFor(7, 2)).toBe('favourable');
    expect(bandFor(1, 3)).toBe('strain');
  });

  it('reads an area no rule spoke about as quiet, with no ratio', () => {
    const verdict = areaVerdict('home', factsWith({}));
    expect(verdict.band).toBe('quiet');
    expect(verdict.ratio).toBeNull();
    expect(verdict.printBothSides).toBe(false);
    expect(verdict.supporting).toEqual([]);
    expect(verdict.opposing).toEqual([]);
  });

  it('prints both sides, and no paragraph, for a divided area', () => {
    const verdict = verdictFor('money', 2, 2);
    expect(verdict.printBothSides).toBe(true);
    expect(verdict.supporting).toHaveLength(2);
    expect(verdict.opposing).toHaveLength(2);
  });

  it('counts only the rules of the area it was asked about', () => {
    const facts = chartFacts(CHART, TIMING);
    const verdict = areaVerdict('career', facts);
    for (const rule of [...verdict.supporting, ...verdict.opposing]) {
      expect(rule.area).toBe('career');
    }
    expect(verdict.ratio).toBeCloseTo(
      verdict.supporting.length / (verdict.supporting.length + verdict.opposing.length),
    );
  });
});

describe('ranking the five', () => {
  it('breaks a ratio tie on the primary sign’s bindus, then the primary house', () => {
    // self primary 1, money primary 2, career primary 10.
    const facts = factsWith({
      signOfHouse: { 1: 'Aries', 2: 'Taurus', 10: 'Gemini' },
      bindusBySign: { Aries: 30, Taurus: 34, Gemini: 30 },
    });
    const ranked = rankAreas(
      [verdictFor('career', 2, 2), verdictFor('money', 2, 2), verdictFor('self', 2, 2)],
      facts,
    );
    expect(ranked.map((v) => v.area)).toEqual(['money', 'self', 'career']);
  });

  it('ranks a quiet area last whatever its bindus', () => {
    const facts = factsWith({
      signOfHouse: { 2: 'Taurus', 4: 'Leo' },
      bindusBySign: { Taurus: 40, Leo: 20 },
    });
    const ranked = rankAreas([verdictFor('money', 0, 0), verdictFor('home', 1, 3)], facts);
    expect(ranked.map((v) => v.area)).toEqual(['home', 'money']);
  });

  it('sorts by ratio before anything else', () => {
    const facts = factsWith({});
    const ranked = rankAreas(
      [verdictFor('self', 1, 3), verdictFor('money', 3, 1), verdictFor('home', 2, 2)],
      facts,
    );
    expect(ranked.map((v) => v.area)).toEqual(['money', 'home', 'self']);
  });

  it('is stable when ratio, bindus and house all tie', () => {
    const facts = factsWith({});
    const input = [verdictFor('money', 2, 2), verdictFor('money', 2, 2)];
    expect(rankAreas(input, facts)).toHaveLength(2);
  });

  it('ranks the real chart without throwing, and names a first of five', () => {
    const facts = chartFacts(CHART, TIMING);
    const ranked = rankAreas(
      (['self', 'money', 'home', 'career', 'partnership'] as AreaId[]).map((id) =>
        areaVerdict(id, facts),
      ),
      facts,
    );
    expect(ranked).toHaveLength(5);
    expect(ranked[0].band).not.toBe('quiet');
  });
});
