import { summariseReading, type ReadingSummaryInput } from '../readingSummary';

function input(patch: Partial<ReadingSummaryInput> = {}): ReadingSummaryInput {
  return {
    // Asha's chart, as the Life tab ranks it.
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
    ...patch,
  };
}

it('gives each band one labelled line, from the strongest down, then what is active', () => {
  expect(summariseReading(input())).toEqual([
    { key: 'strong', label: 'Strongest:', lines: ['Self and vitality'] },
    { key: 'favourable', label: 'Mostly good:', lines: ['Money and income'] },
    { key: 'divided', label: 'Mixed:', lines: ['Home and family', 'Partnership'] },
    { key: 'strain', label: 'Needs effort:', lines: ['Career and standing'] },
    {
      key: 'live',
      label: 'Active now:',
      lines: ['Shani’s period works through money and income, and Budha’s sub-period through home and family.'],
    },
  ]);
});

it('leaves out a band no area fell in', () => {
  const rows = summariseReading(
    input({
      ranked: [
        { area: 'self', band: 'quiet' },
        { area: 'money', band: 'quiet' },
        { area: 'home', band: 'quiet' },
        { area: 'partnership', band: 'quiet' },
        { area: 'career', band: 'quiet' },
      ],
      live: {},
    }),
  );
  expect(rows).toEqual([
    {
      key: 'quiet',
      label: 'Little to say:',
      lines: ['Self and vitality', 'Money and income', 'Home and family', 'Partnership', 'Career and standing'],
    },
  ]);
});

it('names only the period when no sub-period is tied to an area', () => {
  const rows = summariseReading(input({ live: { money: { level: 'now', planet: 'Saturn' } } }));
  expect(rows.at(-1)).toEqual({
    key: 'live',
    label: 'Active now:',
    lines: ['Shani’s period works through money and income.'],
  });
});

it('names only the sub-period when the period is tied to none', () => {
  const rows = summariseReading(input({ live: { home: { level: 'this-sub-period', planet: 'Mercury' } } }));
  expect(rows.at(-1)?.lines).toEqual(['Budha’s sub-period works through home and family.']);
});

it('lists every area one period works through', () => {
  const rows = summariseReading(
    input({
      live: {
        money: { level: 'now', planet: 'Saturn' },
        partnership: { level: 'now', planet: 'Saturn' },
      },
    }),
  );
  expect(rows.at(-1)?.lines).toEqual(['Shani’s period works through money and income, and partnership.']);
});

it('has no active line when no period is tied to an area', () => {
  const rows = summariseReading(input({ live: {} }));
  expect(rows.map((row) => row.key)).not.toContain('live');
});

it('reads the same on anyone’s chart: it never says "your"', () => {
  expect(JSON.stringify(summariseReading(input()))).not.toMatch(/\byour\b/i);
});

it('says Active now waits on Today when Today has not worked out the day', () => {
  const rows = summariseReading(input({ live: {}, timed: false }));
  expect(rows.at(-1)).toEqual({
    key: 'live',
    label: 'Active now:',
    lines: ['Shown once Today has worked out the day.'],
  });
});
