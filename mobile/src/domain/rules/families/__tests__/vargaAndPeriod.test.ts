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

  it('stays silent on a vargottama planet whose dignity says nothing', () => {
    // Vargottama doubles what the planet already does. A neutral placement does
    // nothing, and twice nothing is still not evidence either way.
    const facts = factsWith({
      occupants: { 4: ['Venus'] },
      vargottama: { Venus: true },
      dignity: { Venus: 'Neutral' },
      d9Dignity: { Venus: 'Neutral' },
    });
    expect(vargaAgreement(4).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('names vargottama as the term behind either direction', () => {
    for (const [dignity, direction] of [
      ['Exalted', 'supports'],
      ['Debilitated', 'against'],
    ] as const) {
      const facts = factsWith({
        occupants: { 4: ['Venus'] },
        vargottama: { Venus: true },
        dignity: { Venus: dignity },
        d9Dignity: { Venus: dignity },
      });
      const fired = vargaAgreement(4).filter((r) => r.applies(facts));
      expect(fired).toHaveLength(1);
      expect(fired[0].direction).toBe(direction);
      expect(fired[0].explain).toBe('vargottama');
    }
  });

  it('reads a vargottama debility as a doubled weakness, not a strength', () => {
    // Vargottama means the same sign in both charts, so the two dignities are
    // necessarily equal: Saturn at 2 degrees Aries is debilitated twice over.
    const facts = factsWith({
      occupants: { 10: ['Saturn'] },
      vargottama: { Saturn: true },
      dignity: { Saturn: 'Debilitated' },
      d9Dignity: { Saturn: 'Debilitated' },
    });
    const fired = vargaAgreement(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('against');
  });

  it('reads a vargottama strength as a doubled strength', () => {
    const facts = factsWith({
      occupants: { 10: ['Jupiter'] },
      vargottama: { Jupiter: true },
      dignity: { Jupiter: 'Exalted' },
      d9Dignity: { Jupiter: 'Exalted' },
    });
    const fired = vargaAgreement(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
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

  it('counts one period tie once, however many ways it holds', () => {
    // Saturn runs the mahadasha, the first antardasha of a mahadasha is the
    // same lord, and here it both rules the tenth and sits in it. That is one
    // thing to know, not four.
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      antardashaLord: 'Saturn',
      housesRuledBy: { Saturn: [10] },
      occupants: { 10: ['Saturn'] },
      dignity: { Saturn: 'Own' },
    });
    const fired = periodLord(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
  });

  it('still names the sub-period when its lord differs from the main one', () => {
    const facts = factsWith({
      mahadashaLord: 'Saturn',
      antardashaLord: 'Moon',
      housesRuledBy: { Saturn: [2] },
      occupants: { 10: ['Moon'] },
      dignity: { Moon: 'Own', Saturn: 'Own' },
    });
    const fired = periodLord(10).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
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
