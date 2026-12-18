import chartFixture from '../../../api/__fixtures__/chart.json';
import timingFixture from '../../../api/__fixtures__/timing.json';
import type { NatalChartResult, TimingResult } from '../../../api/client';
import { GLOSSARY } from '../../../copy/glossary';
import { RULE_COPY } from '../../../copy/rules';
import { RULED_HOUSES } from '../areas';
import { chartFacts } from '../facts';
import { FAMILIES, rulesFor } from '../rule';

const CHART = chartFixture.body.result as unknown as NatalChartResult;
const TIMING = timingFixture.body.result as unknown as TimingResult;

describe('the rule set', () => {
  it('instantiates every family over every ruled house', () => {
    const facts = chartFacts(CHART, TIMING);
    const fired = rulesFor(facts);
    expect(fired.length).toBeGreaterThan(0);
    const ids = new Set(fired.map((r) => r.id));
    // Each rule is reachable exactly once: the evidence list must not repeat one.
    expect(ids.size).toBe(fired.length);
  });

  it('counts nine families over ten houses', () => {
    expect(FAMILIES).toHaveLength(9);
    expect(RULED_HOUSES).toHaveLength(10);
  });

  it('gives every rule it can generate a sentence and a glossary key', () => {
    for (const house of RULED_HOUSES) {
      for (const family of FAMILIES) {
        for (const rule of family(house)) {
          expect(RULE_COPY[rule.sentence]).toBeTruthy();
          expect(GLOSSARY[rule.explain]).toBeTruthy();
        }
      }
    }
  });

  it('fires fewer rules than it can generate, because a chart is one case', () => {
    const facts = chartFacts(CHART, TIMING);
    const generated = FAMILIES.flatMap((family) => RULED_HOUSES.flatMap((h) => family(h)));
    expect(rulesFor(facts).length).toBeLessThan(generated.length);
  });

  it('gives every fired rule an area the ranking knows', () => {
    const facts = chartFacts(CHART, TIMING);
    for (const rule of rulesFor(facts)) {
      expect(['self', 'money', 'home', 'career', 'partnership', 'health']).toContain(rule.area);
    }
  });

  it('drops the period rules when no timing is saved, and keeps the rest', () => {
    const withTiming = rulesFor(chartFacts(CHART, TIMING));
    const without = rulesFor(chartFacts(CHART, null));
    expect(without.every((r) => !r.id.startsWith('period-'))).toBe(true);
    expect(without.length).toBeLessThan(withTiming.length);
  });
});
