import { copy } from '../../copy';
import { summariseReading, type ReadingSummaryInput } from '../readingSummary';

const SELF = { isSelf: true, name: 'Asha' };

function input(patch: Partial<ReadingSummaryInput> = {}): ReadingSummaryInput {
  return {
    // Asha's chart, as the Reading tab ranks it.
    ranked: [
      { area: 'self', band: 'strong' },
      { area: 'money', band: 'favourable' },
      { area: 'home', band: 'divided' },
      { area: 'partnership', band: 'divided' },
      { area: 'career', band: 'strain' },
    ],
    live: {
      money: { level: 'now', planet: 'Saturn' },
      home: { level: 'this-sub-period', planet: 'Mercury' },
    },
    whose: SELF,
    ...patch,
  };
}

it('reads the five areas and the period running, in a few plain sentences', () => {
  expect(summariseReading(input())).toBe(
    'Your chart is clearest about self and vitality. ' +
      'It is mostly good for money and income. ' +
      'It is split on home and family, and partnership. ' +
      'It asks for effort in career and standing. ' +
      'Your current main period, run by Shani, works through money and income. ' +
      'Your current sub-period, run by Budha, works through home and family.',
  );
});

it('names whose chart it is when the reading is someone else’s', () => {
  const text = summariseReading(input({ whose: { isSelf: false, name: 'Ravi' } }));
  expect(text).toMatch(/^Ravi’s chart is clearest about/);
  expect(text).toMatch(/Ravi’s current main period, run by Shani,/);
  expect(text).not.toMatch(/\b[Yy]our\b/);
});

it('opens with whichever band comes first when the chart has no strong area', () => {
  const text = summariseReading(
    input({
      ranked: [
        { area: 'money', band: 'divided' },
        { area: 'career', band: 'strain' },
      ],
      live: {},
    }),
  );
  expect(text).toBe('Your chart is split on money and income. It asks for effort in career and standing.');
});

it('lists three areas with commas and one "and"', () => {
  const text = summariseReading(
    input({
      ranked: [
        { area: 'self', band: 'favourable' },
        { area: 'money', band: 'favourable' },
        { area: 'home', band: 'favourable' },
      ],
      live: {},
    }),
  );
  expect(text).toBe(
    'Your chart is mostly good for self and vitality, money and income, and home and family.',
  );
});

it('names the areas a chart says little about, last', () => {
  const text = summariseReading(
    input({
      ranked: [
        { area: 'self', band: 'strong' },
        { area: 'partnership', band: 'quiet' },
      ],
      live: {},
    }),
  );
  expect(text).toBe(
    'Your chart is clearest about self and vitality. It says little about partnership.',
  );
});

it('says nothing about periods when none is tied to an area', () => {
  expect(summariseReading(input({ live: {} }))).not.toMatch(/period/);
});

it('joins two areas under one sentence when one lord runs both', () => {
  const text = summariseReading(
    input({ live: { money: { level: 'now', planet: 'Saturn' }, career: { level: 'now', planet: 'Saturn' } } }),
  );
  expect(text).toMatch(
    /Your current main period, run by Shani, works through money and income, and career and standing\.$/,
  );
});

it('builds every sentence from copy, so nothing here is English of its own', () => {
  expect(copy.readingStrong).toContain('{chart}');
  expect(copy.readingLiveMainSelf).toContain('{areas}');
});
