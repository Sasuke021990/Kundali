import type { ApiResult } from '../api/failures';
import type { ForecastRequest, ForecastResult } from '../api/client';
import type { Profile, Store } from '../store/store';
import { dateInZone } from './time';

/**
 * How many days to ask for. The server's own default is 30, which is less
 * than the design asks of this cache, so it is always sent explicitly;
 * `MAX_FORECAST_DAYS` on the server is the ceiling.
 */
export const FORECAST_DAYS = 90;

export interface ForecastDeps {
  api: { forecast(request: ForecastRequest): Promise<ApiResult<ForecastResult>> };
  store: Store;
}

/** Where one profile's forecast is kept: `forecast:<id>:<the day it starts>`. */
export function cacheKey(profileId: string, startDate: string): string {
  return `forecast:${profileId}:${startDate}`;
}

/**
 * True when `on` (`YYYY-MM-DD`) is one of the days this forecast describes.
 *
 * Read from the timeline rather than counted from the metadata: a server that
 * trimmed a day is believed over arithmetic about what it meant to send.
 *
 * The span must also extend past `on`. A forecast whose last day is the day
 * asked about has nothing left to say about what is coming, which is what the
 * area markers read it for, so it counts as exhausted rather than current.
 */
export function covers(saved: ForecastResult, on: string): boolean {
  const last = saved.timeline[saved.timeline.length - 1];
  if (!last || last.date <= on) return false;
  return saved.timeline.some((day) => day.date === on);
}

/**
 * The profile's forecast for today, from the phone where that is possible.
 *
 * A saved forecast that still covers today is served without a call. One that
 * does not is refetched from today; if that call fails, the answer is null and
 * never the stale forecast — a date from a forecast that has run out is worse
 * than no date at all.
 */
export async function loadForecast(
  deps: ForecastDeps,
  profile: Profile,
  now: Date,
): Promise<ForecastResult | null> {
  const { api, store } = deps;
  const today = dateInZone(now.toISOString(), profile.place.timezone);

  for (const saved of await store.listResults<ForecastResult>(`forecast:${profile.id}:`)) {
    if (covers(saved.value, today)) return saved.value;
  }

  const chart = await store.getChart(profile.id);
  if (!chart) return null;

  const answer = await api.forecast({
    natal_chart: chart.value,
    start_date: today,
    days: FORECAST_DAYS,
  });
  if (!answer.ok) return null;

  await store.putResult(
    cacheKey(profile.id, answer.data.metadata.forecast_start),
    answer.data,
    answer.versions,
    profile.id,
  );
  return answer.data;
}
