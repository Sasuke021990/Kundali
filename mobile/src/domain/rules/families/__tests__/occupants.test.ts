import { RULE_COPY } from '../../../../copy/rules';
import { RULED_HOUSES } from '../../areas';
import { factsWith } from '../../__tests__/factsWith';
import { lordDignity } from '../lordDignity';
import { occupantAfflicted } from '../occupantAfflicted';
import { occupantDignity } from '../occupantDignity';

const FAMILIES = [occupantDignity, occupantAfflicted, lordDignity];

describe('the occupants and the lord', () => {
  it('speaks for an exalted occupant and against a debilitated one', () => {
    const facts = factsWith({ occupants: { 4: ['Jupiter'] }, dignity: { Jupiter: 'Exalted' } });
    const [rule] = occupantDignity(4).filter((r) => r.applies(facts));
    expect(rule.direction).toBe('supports');
    expect(rule.id).toBe('occupant-dignity-4-Jupiter');
    expect(rule.area).toBe('home');

    const weak = factsWith({ occupants: { 4: ['Jupiter'] }, dignity: { Jupiter: 'Debilitated' } });
    expect(occupantDignity(4).filter((r) => r.applies(weak))[0].direction).toBe('against');
  });

  it('says nothing about a neutral occupant', () => {
    const facts = factsWith({ occupants: { 4: ['Jupiter'] }, dignity: { Jupiter: 'Neutral' } });
    expect(occupantDignity(4).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('says nothing about a planet that is not in the house', () => {
    const facts = factsWith({ occupants: { 7: ['Jupiter'] }, dignity: { Jupiter: 'Exalted' } });
    expect(occupantDignity(4).filter((r) => r.applies(facts))).toEqual([]);
  });

  it('counts combust and retrograde as two pieces of evidence, not one', () => {
    const facts = factsWith({
      occupants: { 7: ['Mercury'] },
      combust: { Mercury: true },
      retrograde: { Mercury: true },
    });
    const fired = occupantAfflicted(7).filter((r) => r.applies(facts));
    expect(fired).toHaveLength(2);
    expect(fired.every((r) => r.direction === 'against')).toBe(true);
  });

  it('says nothing about the nodes moving backwards, which they always do', () => {
    // The engine requires Rahu and Ketu to be retrograde in every chart it can
    // produce, so a rule for it would be true of everyone and news to no one.
    for (const planet of ['Rahu', 'Ketu'] as const) {
      const facts = factsWith({ occupants: { 11: [planet] }, retrograde: { [planet]: true } });
      expect(occupantAfflicted(11).filter((r) => r.applies(facts))).toEqual([]);
    }
  });

  it('says nothing about the Sun or the nodes being combust, which they cannot be', () => {
    for (const planet of ['Sun', 'Rahu', 'Ketu'] as const) {
      const facts = factsWith({ occupants: { 2: [planet] }, combust: { [planet]: true } });
      expect(occupantAfflicted(2).filter((r) => r.applies(facts))).toEqual([]);
    }
  });

  it('still speaks for a planet that really can turn back', () => {
    const facts = factsWith({ occupants: { 11: ['Mercury'] }, retrograde: { Mercury: true } });
    expect(occupantAfflicted(11).filter((r) => r.applies(facts))).toHaveLength(1);
  });

  it('speaks for the house lord wherever it sits', () => {
    const facts = factsWith({ lordOf: { 10: 'Saturn' }, dignity: { Saturn: 'Own' } });
    const [rule] = lordDignity(10).filter((r) => r.applies(facts));
    expect(rule.direction).toBe('supports');
    expect(rule.id).toBe('lord-dignity-10-Saturn');
  });

  it('has a sentence for every rule these families generate', () => {
    for (const house of RULED_HOUSES) {
      for (const family of FAMILIES) {
        for (const rule of family(house)) {
          expect(RULE_COPY[rule.sentence]).toBeTruthy();
        }
      }
    }
  });

  it('states no consequence for illness, death, lifespan, divorce or infertility', () => {
    const forbidden =
      /\b(ill|illness|disease|death|die|dying|lifespan|longevity|divorce|infertil|barren|surgery|lawsuit|court)\w*/i;
    for (const sentence of Object.values(RULE_COPY)) expect(sentence).not.toMatch(forbidden);
  });

  it('writes whole sentences, never fragments', () => {
    for (const sentence of Object.values(RULE_COPY)) {
      expect(sentence).toMatch(/^[A-Z{]/);
      expect(sentence.trimEnd()).toMatch(/[.?]$/);
    }
  });

  it('names the planet through a placeholder, so one sentence serves all nine', () => {
    for (const house of RULED_HOUSES) {
      for (const rule of occupantDignity(house)) {
        expect(RULE_COPY[rule.sentence]).toContain('{planet}');
      }
    }
  });
});
