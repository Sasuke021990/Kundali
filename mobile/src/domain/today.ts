import type { ApiClient, PanchangaRequest } from '../api/client';
import type { Failure, Versions } from '../api/failures';
import type { components } from '../api/generated/contract';
import type { Store } from '../store/store';
import type { Observer } from './observer';
import { nowInZone } from './time';

type DailyPanchanga = components['schemas']['DailyPanchanga'];
type Instant = components['schemas']['Instant'];
type Window = components['schemas']['Window'];

export type TodayView =
  | {
      kind: 'live';
      day: DailyPanchanga;
      now: Instant | null;
      /** The running day began at yesterday's sunrise, so today's is to come. */
      beforeSunrise: boolean;
      /** Today's own solar day, when it could be fetched. */
      coming: DailyPanchanga | null;
    }
  | { kind: 'no-sunrise'; date: string }
  | { kind: 'cached'; day: DailyPanchanga; savedAt: string; current: boolean; failure: Failure }
  | { kind: 'failed'; failure: Failure };

/**
 * The date and time as the server wrote them. These are wall-clock readings in
 * the place's own zone, so they are read out of the text: parsing them into a
 * `Date` and formatting again would move them into the phone's zone.
 */
export function wallClock(iso: string): { date: string; time: string } {
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** Where `now` stands against a window: before it, inside it, or past it. */
export function windowStatus(window: Window, now: Date): 'upcoming' | 'active' | 'elapsed' {
  const at = now.getTime();
  if (at < Date.parse(window.start)) return 'upcoming';
  return at < Date.parse(window.end) ? 'active' : 'elapsed';
}

/** Everything kept for one observer shares this prefix, one key per solar day. */
function keyPrefix(observer: Observer): string {
  return `panchanga:${observer.latitude},${observer.longitude},${observer.timezone}:`;
}

function panchangaRequest(observer: Observer, date: string, atTime?: string): PanchangaRequest {
  return {
    date,
    latitude: observer.latitude,
    longitude: observer.longitude,
    elevation_m: observer.elevationM,
    timezone: observer.timezone,
    ...(atTime === undefined ? {} : { at_time: atTime }),
  };
}

/**
 * Keeps the day, without the moment: `instant` describes the second it was
 * asked about, and would be read back later as if it were still true.
 */
async function keep(
  store: Store,
  observer: Observer,
  day: DailyPanchanga,
  versions: Versions,
): Promise<void> {
  const { instant: _moment, ...lasting } = day;
  const date = wallClock(day.solar_day.sunrise).date;
  await store.putResult(`${keyPrefix(observer)}${date}`, lasting, versions);
}

async function fromCache(
  store: Store,
  observer: Observer,
  now: Date,
  failure: Failure,
): Promise<TodayView> {
  const kept = await store.listResults<DailyPanchanga>(keyPrefix(observer));
  if (kept.length === 0) return { kind: 'failed', failure };
  // More than one day can be here: before sunrise the coming one is kept too.
  // A day covers this moment only from its own sunrise until the next one.
  const at = now.getTime();
  const running = kept.find(
    (saved) =>
      at >= Date.parse(saved.value.solar_day.sunrise) &&
      at < Date.parse(saved.value.solar_day.sunrise_next),
  );
  const shown = running ?? kept[0];
  return {
    kind: 'cached',
    day: shown.value,
    savedAt: shown.savedAt,
    current: running !== undefined,
    failure,
  };
}

/** The panchanga for where the reader is, falling back to the last one kept. */
export async function loadToday(
  api: ApiClient,
  store: Store,
  observer: Observer,
  now: Date,
): Promise<TodayView> {
  const here = nowInZone(observer.timezone, now);
  const answer = await api.panchanga(panchangaRequest(observer, here.date, here.seconds));
  if (!answer.ok) return fromCache(store, observer, now, answer.failure);
  const day = answer.data.daily_panchanga;
  if (!day) return { kind: 'no-sunrise', date: here.date };

  await keep(store, observer, day, answer.versions);

  // Before sunrise the solar day still running began yesterday, so the one
  // this calendar date is named after has not started yet. Fetch it too.
  const beforeSunrise = wallClock(day.solar_day.sunrise).date !== here.date;
  let coming: DailyPanchanga | null = null;
  if (beforeSunrise) {
    const next = await api.panchanga(panchangaRequest(observer, here.date));
    if (next.ok && next.data.daily_panchanga) {
      coming = next.data.daily_panchanga;
      await keep(store, observer, coming, next.versions);
    }
  }

  return { kind: 'live', day, now: day.instant ?? null, beforeSunrise, coming };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The next 00:00 in `timezone`, as milliseconds since the epoch. */
function nextMidnight(now: Date, timezone: string): number {
  const [hours, minutes, seconds] = nowInZone(timezone, now).seconds.split(':').map(Number);
  const sinceMidnight = ((hours * 60 + minutes) * 60 + seconds) * 1000 + (now.getTime() % 1000);
  return now.getTime() + DAY_MS - sinceMidnight;
}

/**
 * When the screen stops being right: the next window edge, the next sunrise, or
 * the next local midnight — which is when the calendar date, and so whether the
 * screen is before sunrise, changes.
 */
export function nextChange(view: TodayView, now: Date, timezone: string): Date | null {
  if (view.kind !== 'live' && view.kind !== 'cached') return null;
  const at = now.getTime();
  const edges = [
    ...Object.values(view.day.inauspicious_windows).flatMap((window: Window) => [
      Date.parse(window.start),
      Date.parse(window.end),
    ]),
    Date.parse(view.day.solar_day.sunrise_next),
    nextMidnight(now, timezone),
  ].filter((edge) => edge > at);
  return edges.length ? new Date(Math.min(...edges)) : null;
}

/**
 * How long a saved transit reading may still be described as "now".
 *
 * The slow planets move a sign in months, so a week is well inside a change;
 * past that the app cannot promise the sign it saved is the sign today.
 */
export const TRANSIT_FRESH_DAYS = 7;

/** True when a reading saved at `savedAt` may still be presented as current. */
export function transitsStillCurrent(savedAt: string, now: Date): boolean {
  const age = now.getTime() - new Date(savedAt).getTime();
  // A reading from the future is a clock the app cannot vouch for either.
  return age >= 0 && age <= TRANSIT_FRESH_DAYS * 86400000;
}
