import {
  describeDob,
  describeMonth,
  describeTime,
  formatOffset,
  nowInZone,
  timePickerValue,
  toDobText,
  toTobText,
} from '../time';

it('keeps the picked calendar date and clock time', () => {
  const picked = new Date(1990, 3, 2, 0, 15);

  expect([toDobText(picked), toTobText(picked)]).toEqual(['1990-04-02', '00:15']);
  expect(toTobText(timePickerValue('02:30'))).toBe('02:30');
});

it('puts the time picker on a day with no clock change', () => {
  const value = timePickerValue('02:30');

  expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2000, 0, 1]);
});

it.each([
  ['00:00', '12:00 midnight'],
  ['12:00', '12:00 noon'],
  ['00:30', '12:30 AM'],
  ['12:30', '12:30 PM'],
  ['18:25', '6:25 PM'],
])('%s reads as %s', (tob, text) => {
  expect(describeTime(tob)).toBe(text);
});

it('writes the birth date the way it is read aloud', () => {
  expect(describeDob('1990-04-02')).toBe('2 April 1990');
  expect(describeDob('2026-12-31')).toBe('31 December 2026');
});

it('writes a date far off by its month alone', () => {
  expect(describeMonth('2034-04-07')).toBe('April 2034');
});

it('writes an offset from UTC', () => {
  expect([formatOffset(330), formatOffset(-240), formatOffset(0)]).toEqual([
    'UTC+5:30',
    'UTC-4:00',
    'UTC+0:00',
  ]);
});

it('tells the time where the reader is, not where the clock is set', () => {
  expect(nowInZone('Asia/Kolkata', new Date('2026-12-06T18:30:05Z'))).toEqual({
    date: '2026-12-07',
    time: '00:00',
    seconds: '00:00:05',
  });
  expect(nowInZone('America/New_York', new Date('2026-12-07T03:00:00Z')).date).toBe('2026-12-06');
});

it('calls the hour after midnight 00, never 24', () => {
  expect(nowInZone('Asia/Kolkata', new Date('2026-12-06T18:30:00Z')).time).toBe('00:00');
});
