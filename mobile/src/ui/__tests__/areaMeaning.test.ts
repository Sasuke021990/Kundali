import { AREA_MEANING, HOUSE_TOPIC } from '../../copy/areas';
import { fill } from '../../copy';
import { RULED_HOUSES } from '../../domain/rules/areas';
import { DESTINATIONS } from '../../domain/rules/families/lordPlacement';
import { FAMILIES, type Rule } from '../../domain/rules/rule';
import { highlightsFor, meaningOf } from '../areaMeaning';

function rule(sentence: string, direction: Rule['direction'], patch: Partial<Rule> = {}): Rule {
  return {
    id: sentence,
    area: 'health',
    house: 6,
    direction,
    applies: () => true,
    sentence,
    values: {},
    explain: 'house',
    ...patch,
  };
}

const EVERY_RULE: Rule[] = FAMILIES.flatMap((family) => RULED_HOUSES.flatMap((house) => family(house)));

describe('what a reason means', () => {
  it('ties the two houses a ruler joins', () => {
    expect(meaningOf(rule('lord-placement-6-1', 'supports'))).toBe(
      'So daily routine and personal energy are closely linked, which tradition reads as each helping the other.',
    );
  });

  it('says which way a ruler in a hard house pulls the area', () => {
    expect(meaningOf(rule('lord-placement-2-12', 'against', { house: 2, area: 'money' }))).toBe(
      'So this area leans towards outgoings, which tradition reads as earnings needing more care.',
    );
  });

  it('reads a ruler in its own house as firm ground', () => {
    expect(meaningOf(rule('lord-placement-2-2', 'supports', { house: 2, area: 'money' }))).toBe(
      AREA_MEANING.rulerHome,
    );
  });

  it('names what a strong planet brings, in its Sanskrit name', () => {
    expect(meaningOf(rule('lord-dignity-6-Exalted', 'supports', { values: { planet: 'Mars' } }))).toBe(
      'Tradition links Mangala with energy and courage, and here it adds those to this area.',
    );
  });

  it('names what a weak planet gives less of', () => {
    expect(meaningOf(rule('aspect-6-Debilitated', 'against', { values: { planet: 'Saturn' } }))).toBe(
      'Tradition links Shani with hard work and patience, and here it gives less of them to this area.',
    );
  });

  it('reads a planet close to Surya as outshone', () => {
    expect(meaningOf(rule('occupant-combust-6', 'against', { values: { planet: 'Mercury' } }))).toBe(
      'Tradition reads a planet this close to Surya as outshone, so learning and communication show less clearly here.',
    );
  });

  it('gives no meaning for a period rule, which the active line already says', () => {
    expect(meaningOf(rule('period-mahadasha-rules-6', 'supports', { values: { planet: 'Saturn' } }))).toBeNull();
  });

  it('has a meaning for every rule the app can state, other than the period rules', () => {
    const missing = EVERY_RULE.filter((each) => !each.sentence.startsWith('period-'))
      .filter((each) => {
        const meaning = meaningOf(each);
        return meaning === null || /\{|undefined/.test(meaning);
      })
      .map((each) => each.sentence);
    expect(missing).toEqual([]);
  });

  it('never says your, sign, or anything near harm', () => {
    const lines = EVERY_RULE.map((each) => meaningOf(each)).filter((line): line is string => line !== null);
    expect(lines.length).toBeGreaterThan(100);
    for (const line of lines) {
      expect(line).not.toMatch(/\byour\b/i);
      expect(line).not.toMatch(/\bsigns?\b/i);
      expect(line).not.toMatch(/\b(ill|illness|sick|death|die|disease|divorce|health)\b/i);
      expect(line).not.toMatch(/\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\b/);
    }
  });

  it('has a topic for every house a ruler can sit in or rule', () => {
    const houses = new Set([...RULED_HOUSES, ...Object.keys(DESTINATIONS).map(Number)]);
    for (const house of houses) {
      expect([house, HOUSE_TOPIC[house as keyof typeof HOUSE_TOPIC]]).toEqual([house, expect.stringMatching(/\S/)]);
    }
    expect(fill(AREA_MEANING.rulerTied, { from: 'a', to: 'b' })).toMatch(/^So a and b /);
  });
});

describe('the reasons an open area leads with', () => {
  const tied = rule('lord-placement-6-1', 'supports');
  const strong = rule('lord-dignity-6-Exalted', 'supports', { id: 'strong', values: { planet: 'Mars' } });
  const period = rule('period-mahadasha-rules-6', 'supports', { id: 'period', values: { planet: 'Saturn' } });
  const third = rule('together-6-strong', 'supports', { id: 'third' });

  it('takes at most two, in the order the panel lists them, each with its sentence and meaning', () => {
    const picked = highlightsFor([tied, strong, third], [6]);
    expect(picked.map((each) => each.id)).toEqual(['lord-placement-6-1', 'strong']);
    expect(picked[0].claim).toBe('The ruler of this house sits in the first house, the house of the self.');
    expect(picked[0].meaning).toMatch(/^So daily routine and personal energy/);
    expect(picked[0].group).toBe('Sixth house: daily work and obstacles');
  });

  it('leaves out the period rules', () => {
    expect(highlightsFor([period, tied], [6]).map((each) => each.id)).toEqual(['lord-placement-6-1']);
  });
});
