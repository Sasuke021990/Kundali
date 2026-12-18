import { copy } from '../../copy';

// Today shows whichever profile is chosen, so its day lines must read the same
// on anyone's chart.
it('keeps "your" out of the lines Today shows for any profile', () => {
  const lines = Object.entries(copy).filter(
    ([key]) => key === 'bandOrdinaryNote' || key.startsWith('reason'),
  );
  expect(lines.length).toBeGreaterThan(3);
  for (const [key, line] of lines) {
    expect(`${key}: ${String(line)}`).not.toMatch(/\byour\b/i);
  }
});
