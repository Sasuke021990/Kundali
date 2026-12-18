/**
 * Birth dates and times are wall-clock text, never instants. `toISOString`
 * would shift them into UTC and change the day, so nothing here uses it.
 */

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const pad = (value: number) => String(value).padStart(2, '0');

/** `YYYY-MM-DD` from the date the picker shows. */
export function toDobText(picked: Date): string {
  return `${picked.getFullYear()}-${pad(picked.getMonth() + 1)}-${pad(picked.getDate())}`;
}

/** `HH:MM` from the time the picker shows. */
export function toTobText(picked: Date): string {
  return `${pad(picked.getHours())}:${pad(picked.getMinutes())}`;
}

/**
 * A Date carrying `tob` for the time picker. The date part is 1 January 2000,
 * a day no time zone changes its clocks on, so no hour is missing or doubled.
 */
export function timePickerValue(tob: string): Date {
  const [hours, minutes] = tob.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes);
}

/** `1990-04-02` → `2 April 1990`. */
export function describeDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** A birth date, written the same way as any other. */
export const describeDob = describeDate;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** `2026-12-18` → `Friday, 18 December 2026`. Read at noon UTC, so no zone moves the day. */
export function describeWeekday(date: string): string {
  return `${WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]}, ${describeDate(date)}`;
}

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** `2026-12-15` → `Tue 15 Dec`, for a tile with room for little. */
export function describeShortDay(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  const weekday = SHORT_WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
  return `${weekday} ${day} ${MONTHS[month - 1].slice(0, 3)}`;
}

/** `2034-04-07` → `April 2034`, for a date years off where the day is noise. */
export function describeMonth(date: string): string {
  const [year, month] = date.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** `18:25` → `6:25 PM`. Midnight and noon are named, since 12 AM confuses. */
export function describeTime(tob: string): string {
  const [hours, minutes] = tob.split(':').map(Number);
  const clock = `${hours % 12 === 0 ? 12 : hours % 12}:${pad(minutes)}`;
  if (hours === 0 && minutes === 0) return `${clock} midnight`;
  if (hours === 12 && minutes === 0) return `${clock} noon`;
  return `${clock} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** `330` → `UTC+5:30`. */
export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const total = Math.abs(minutes);
  return `UTC${sign}${Math.floor(total / 60)}:${pad(total % 60)}`;
}

/**
 * The calendar date an instant falls on in `timezone`. A result is stamped with
 * a UTC instant, so east of UTC the first hours of a day belong to the day
 * before unless they are read back in the reader's own zone.
 */
export function dateInZone(instant: string, timezone: string): string {
  return nowInZone(timezone, new Date(instant)).date;
}

/** The wall-clock date and time in `timezone` at the instant `now`. */
export function nowInZone(
  timezone: string,
  now: Date,
): { date: string; time: string; seconds: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? '00';
  // Some platforms still write midnight as hour 24 of the day before.
  const hour = part('hour') === '24' ? '00' : part('hour');
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${hour}:${part('minute')}`,
    seconds: `${hour}:${part('minute')}:${part('second')}`,
  };
}
