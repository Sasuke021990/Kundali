import { copy } from '../../copy';

it('names no time zone, nor the row that held one', () => {
  const zone = /Asia\/Kolkata|\btime zone\b|Calculated in/i;
  const offenders = Object.entries(copy)
    .filter(([, text]) => zone.test(text))
    .map(([key]) => key);
  expect(offenders).toEqual([]);
});
