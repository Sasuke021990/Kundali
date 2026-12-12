import type { DashaRequest, DashaResult } from '../api/client';
import type { ApiResult } from '../api/failures';
import type { Profile, Store } from '../store/store';
import { dateInZone } from './time';

/** A mahadasha, or one of the antardashas nested inside it. */
export type DashaPeriod = DashaResult['mahadashas'][number]['antardashas'][number];
export type DashaMahadasha = DashaResult['mahadashas'][number];

export interface DashaDeps {
  api: { dasha(request: DashaRequest): Promise<ApiResult<DashaResult>> };
  store: Store;
}

/**
 * Where one profile's cycle is kept: `dasha:<id>:`.
 *
 * No date in the key, unlike the forecast's. The Vimshottari cycle for a birth
 * is fixed for life, so there is only ever one answer to keep and nothing to
 * expire - which is why `currentPeriod` takes today rather than trusting the
 * `is_current` flag frozen into whatever was saved.
 */
export function cacheKey(profileId: string): string {
  return `dasha:${profileId}:`;
}

/**
 * The calendar date a boundary falls on.
 *
 * `/v1/dasha` dates its periods as full timestamps carrying the birth place's
 * own offset, where `/v1/timing` sends plain dates. The first ten characters
 * are therefore already the local day, and converting the instant through a
 * zone could move it: at `1981-04-07T19:47:13+05:30` a UTC reading is still
 * the 7th, but an hour later it would not be.
 */
export function dayOf(stamp: string): string {
  return stamp.slice(0, 10);
}

/**
 * The period `today` falls inside, or null.
 *
 * Decided here rather than read from `is_current`, which was true when the
 * answer was saved and says nothing about now. A saved cycle is served for
 * years, so the flag and the calendar part company almost immediately.
 */
export function currentPeriod<T extends DashaPeriod>(
  periods: readonly T[],
  today: string,
): T | null {
  return periods.find((p) => dayOf(p.start) <= today && today < dayOf(p.end)) ?? null;
}

/**
 * When a period began, as a reader can be told it.
 *
 * The cycle starts from the Moon's position at birth, so its first mahadasha
 * opened before the birth itself - the real answer has Rahu starting nine years
 * early. Printing that date would show a date before the person existed, so
 * the birth is the honest start for the chapter they were born into.
 */
export function startedAt(period: DashaPeriod, birthDate: string): string {
  return period.started_before_birth ? birthDate : dayOf(period.start);
}

/**
 * The chapters of this life, earliest first.
 *
 * A saved cycle is always served: it cannot go stale. With nothing saved and
 * the call failing the answer is null, and the caller says it has nothing yet
 * rather than showing an empty timeline.
 */
export async function loadDashas(
  deps: DashaDeps,
  profile: Profile,
  now: Date,
): Promise<DashaMahadasha[] | null> {
  const { api, store } = deps;

  const [saved] = await store.listResults<DashaResult>(cacheKey(profile.id));
  if (saved) return ofThisLife(saved.value);

  const chart = await store.getChart(profile.id);
  if (!chart) return null;

  const answer = await api.dasha({
    natal_chart: chart.value,
    as_of_date: dateInZone(now.toISOString(), profile.place.timezone),
  });
  if (!answer.ok) return null;

  await store.putResult(cacheKey(profile.id), answer.data, answer.versions, profile.id);
  return ofThisLife(answer.data);
}

/**
 * The chapters and sub-periods that belong to this life.
 *
 * `ended_before_birth` is false for all nine mahadashas in the real answer but
 * true for three of the first chapter's antardashas - the cycle counts from the
 * Moon's position, so it opens years before the birth. Filtering only the outer
 * level left those three rendering as "from 2 April 1990 to 19 December 1983":
 * `startedAt` clamps the start to the birth while the end stays where it was.
 */
function ofThisLife(answer: DashaResult): DashaMahadasha[] {
  return answer.mahadashas
    .filter((m) => !m.ended_before_birth)
    .map((m) => ({
      ...m,
      antardashas: m.antardashas.filter((sub) => !sub.ended_before_birth),
    }));
}
