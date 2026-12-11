import { RULE_COPY } from '../../../../copy/rules';
import { RULED_HOUSES } from '../../areas';
import { factsWith } from '../../__tests__/factsWith';
import { aspects } from '../aspects';
import { lordPlacement } from '../lordPlacement';
import { signBand } from '../signBand';

describe('where the lord went, what aspects the house, and the sign it falls in', () => {
  it('reads the lord’s destination, not its dignity', () => {
    const facts = factsWith({
      lordOf: { 7: 'Mars' },
      housesRuledBy: { Mars: [7] },
      occupants: { 12: ['Mars'] },
      dignity: { Mars: 'Exalted' },
    });
    const fired = lordPlacement(7).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('against');
  });

  it('speaks for a lord that went to a house the areas care for', () => {
    const facts = factsWith({ lordOf: { 7: 'Mars' }, occupants: { 11: ['Mars'] } });
    const [rule] = lordPlacement(7).filter((r) => r.applies(facts));
    expect(rule.direction).toBe('supports');
    expect(rule.id).toBe('lord-placement-7-11');
  });

  it('says nothing when the lord went to a house this phase does not read', () => {
    const facts = factsWith({ lordOf: { 7: 'Mars' }, occupants: { 5: ['Mars'] } });
    expect(lordPlacement(7).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('weighs an aspect by the dignity of the planet casting it', () => {
    const strong = factsWith({ aspectsOnto: { 10: ['Jupiter'] }, dignity: { Jupiter: 'Exalted' } });
    expect(aspects(10).filter((r) => r.applies(strong))[0].direction).toBe('supports');

    const weak = factsWith({ aspectsOnto: { 10: ['Jupiter'] }, dignity: { Jupiter: 'Debilitated' } });
    expect(aspects(10).filter((r) => r.applies(weak))[0].direction).toBe('against');

    const plain = factsWith({ aspectsOnto: { 10: ['Jupiter'] }, dignity: { Jupiter: 'Neutral' } });
    expect(aspects(10).filter((r) => r.applies(plain))).toEqual([]);
  });

  it('bands a house from the server’s own label for its sign', () => {
    const facts = factsWith({ signOfHouse: { 2: 'Aries' }, bandOfSign: { Aries: 'VERY_HIGH' } });
    const fired = signBand(2).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(1);
    expect(fired[0].direction).toBe('supports');
    expect(fired[0].id).toBe('sign-band-2-VERY_HIGH');
  });

  it('says nothing where the sign sits at the benchmark', () => {
    const facts = factsWith({ signOfHouse: { 2: 'Aries' }, bandOfSign: { Aries: 'AVERAGE' } });
    expect(signBand(2).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('speaks against a weak sign and a below-average one alike', () => {
    for (const band of ['WEAK', 'BELOW_AVERAGE'] as const) {
      const facts = factsWith({ signOfHouse: { 4: 'Leo' }, bandOfSign: { Leo: band } });
      const fired = signBand(4).filter((r) => r.applies(facts));
      expect(fired).toHaveLength(1);
      expect(fired[0].direction).toBe('against');
    }
  });

  it('has a sentence for every rule these families generate', () => {
    for (const house of RULED_HOUSES) {
      for (const family of [lordPlacement, aspects, signBand]) {
        for (const rule of family(house)) {
          expect(RULE_COPY[rule.sentence]).toBeTruthy();
        }
      }
    }
  });
});
