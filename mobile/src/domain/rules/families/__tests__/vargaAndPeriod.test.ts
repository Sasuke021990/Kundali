import chartFixture from '../../../../api/__fixtures__/chart.json';
import type { NatalChartResult } from '../../../../api/client';
import { RULE_COPY } from '../../../../copy/rules';
import { chartFacts } from '../../facts';
import { factsWith } from '../../__tests__/factsWith';
import { periodLord } from '../periodLord';
import { together } from '../together';
import { vargaAgreement } from '../vargaAgreement';

const CHART = chartFixture.body.result as unknown as NatalChartResult;

describe('the navamsha, a crowded house, and the period lord', () => {
  it('reads a varga disagreement as evidence, not as an error', () => {
    const facts = factsWith({
      occupants: { 10: ['Saturn'] },
      dignity: { Saturn: 'Own' },
      d9Dignity: { Saturn: 'Debilitated' },
    });
    const fired = vargaAgreement(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('against');
  });

  it('speaks for a planet strong in both charts', () => {
    const facts = factsWith({
      occupants: { 10: ['Saturn'] },
      dignity: { Saturn: 'Own' },
      d9Dignity: { Saturn: 'Exalted' },
    });
    const fired = vargaAgreement(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
  });

  it('speaks for a vargottama planet whatever the two dignities say', () => {
    const facts = factsWith({
      occupants: { 4: ['Venus'] },
      vargottama: { Venus: true },
      dignity: { Venus: 'Neutral' },
      d9Dignity: { Venus: 'Neutral' },
    });
    const fired = vargaAgreement(4).filter((r) => r.applies(facts));
    expect(fired.map((r) => r.direction)).toEqual(['supports']);
    expect(fired[0].explain).toBe('vargottama');
  });

  it('says nothing about a planet neither occupying nor ruling the house', () => {
    const facts = factsWith({
      occupants: { 7: ['Venus'] },
      dignity: { Venus: 'Exalted' },
      d9Dignity: { Venus: 'Exalted' },
    });
    expect(vargaAgreement(4).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('speaks once for a crowded house where every occupant is strong', () => {
    const facts = factsWith({
      occupants: { 11: ['Venus', 'Mercury'] },
      dignity: { Venus: 'Exalted', Mercury: 'Own' },
    });
    const fired = together(11).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
  });

  it('says nothing about a mixed group, which families 1 and 2 already cover', () => {
    const facts = factsWith({
      occupants: { 11: ['Venus', 'Mercury'] },
      dignity: { Venus: 'Exalted', Mercury: 'Neutral' },
    });
    expect(together(11).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('says nothing about a house holding one planet', () => {
    const facts = factsWith({ occupants: { 11: ['Venus'] }, dignity: { Venus: 'Exalted' } });
    expect(together(11).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('says nothing about the period lord when no timing is saved', () => {
    const facts = chartFacts(CHART, null);
    expect(periodLord(1).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('ties the main period lord to a house it rules', () => {
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      housesRuledBy: { Saturn: [10] },
      lordOf: { 10: 'Saturn' },
      dignity: { Saturn: 'Own' },
    });
    const fired = periodLord(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
    expect(fired[0].explain).toBe('mahadasha');
  });

  it('ties the sub-period lord to a house it sits in', () => {
    const facts = factsWith({
      antardashaLord: 'Moon',
      occupants: { 4: ['Moon'] },
      dignity: { Moon: 'Debilitated' },
    });
    const fired = periodLord(4).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('against');
    expect(fired[0].explain).toBe('antardasha');
  });

  it('stays silent on a period lord whose dignity decides nothing', () => {
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      occupants: { 4: ['Saturn'] },
      dignity: { Saturn: 'Neutral' },
    });
    expect(periodLord(4).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('has a sentence for every rule these families generate', () => {
    for (const house of [1, 2, 3, 4, 6, 7, 8, 10, 11, 12] as const) {
      for (const family of [vargaAgreement, together, periodLord]) {
        for (const rule of family(house)) expect(RULE_COPY[rule.sentence]).toBeTruthy();
      }
    }
  });
});
