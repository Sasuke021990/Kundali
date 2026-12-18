import type { ForecastRequest, ForecastResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { migrate } from '../../store/migrations';
import { createStore, type Profile, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import { cacheKey, covers, FORECAST_DAYS, loadForecast, type ForecastDeps } from '../forecast';
import { CHART, VERSIONS } from './fakeApi';

const PROFILE: Profile = {
  id: 'p1',
  name: 'Asha',
  dob: '1990-04-02',
  tob: '06:30',
  place: {
    name: 'Gadag, Karnataka, India',
    latitude: 15.4298,
    longitude: 75.6297,
    elevationM: null,
    timezone: 'Asia/Kolkata',
  },
  utcOffsetMinutes: null,
  sex: 'female',
  createdAt: '2026-12-07T10:00:00.000Z',
};

/** A forecast of `days` days from `start`, with only the fields these tests read. */
function forecastFrom(start: string, days = 90): ForecastResult {
  const first = new Date(`${start}T00:00:00Z`);
  const timeline = Array.from({ length: days }, (_, i) => {
    const day = new Date(first.getTime() + i * 86400000);
    return { date: day.toISOString().slice(0, 10), risk_flags: [] };
  });
  return {
    metadata: { forecast_start: start, total_days: days },
    timeline,
  } as unknown as ForecastResult;
}

/** An api that counts its calls, and answers with a forecast from the request. */
function countingApi(answer: (request: ForecastRequest) => ApiResult<ForecastResult>) {
  const calls: ForecastRequest[] = [];
  return {
    calls,
    forecast: async (request: ForecastRequest) => {
      calls.push(request);
      return answer(request);
    },
  };
}

const offline = countingApi(() => ({ ok: false, failure: { kind: 'offline' } }));

let db: ReturnType<typeof nodeDb>;
let store: Store;

beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
  store = createStore(db);
  await store.saveProfile(PROFILE, CHART, VERSIONS);
});

afterEach(() => {
  db.close();
});

function deps(api: ForecastDeps['api']): ForecastDeps {
  return { api, store };
}

it('keys a forecast by profile and the day it starts', () => {
  expect(cacheKey('p1', '2026-12-08')).toBe('forecast:p1:2026-12-08');
});

it('says a forecast covers a day inside its span', () => {
  const saved = forecastFrom('2026-12-08');
  expect(covers(saved, '2026-12-08')).toBe(true);
  expect(covers(saved, '2026-12-11')).toBe(true);
  expect(covers(saved, '2027-03-06')).toBe(true);
});

it('does not call a forecast current on its own last day', () => {
  // A span whose last day is today has nothing left to say about what is
  // coming, which is what phase 2 reads it for.
  const saved = forecastFrom('2026-09-13', 90);
  expect(saved.timeline[saved.timeline.length - 1].date).toBe('2026-12-11');
  expect(covers(saved, '2026-12-11')).toBe(false);
  expect(covers(saved, '2026-12-10')).toBe(true);
});

it('says a forecast does not cover a day outside its span', () => {
  const saved = forecastFrom('2026-12-08');
  expect(covers(saved, '2026-12-07')).toBe(false);
  expect(covers(saved, '2027-03-08')).toBe(false);
});

it('serves a covering forecast from the cache without a call', async () => {
  await store.putResult(cacheKey('p1', '2026-12-08'), forecastFrom('2026-12-08'), VERSIONS, 'p1');
  const api = countingApi(() => {
    throw new Error('should not be called');
  });

  const got = await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(got?.metadata.forecast_start).toBe('2026-12-08');
  expect(api.calls).toHaveLength(0);
});

it('a forecast that no longer covers today is not returned', async () => {
  await store.putResult(cacheKey('p1', '2026-09-01'), forecastFrom('2026-09-01'), VERSIONS, 'p1');

  const got = await loadForecast(deps(offline), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(got).toBeNull();
});

it('fetches from today when the cache has nothing', async () => {
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date),
    versions: VERSIONS,
  }));

  const got = await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(got?.metadata.forecast_start).toBe('2026-12-11');
  expect(api.calls).toHaveLength(1);
  expect(api.calls[0]!.start_date).toBe('2026-12-11');
});

it('saves what it fetched, so the next call makes none', async () => {
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date),
    versions: VERSIONS,
  }));

  await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));
  await loadForecast(deps(api), PROFILE, new Date('2026-12-12T06:00:00Z'));

  expect(api.calls).toHaveLength(1);
});

it('returns null rather than a stale forecast when the refetch fails', async () => {
  await store.putResult(cacheKey('p1', '2026-09-01'), forecastFrom('2026-09-01'), VERSIONS, 'p1');

  const got = await loadForecast(deps(offline), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(got).toBeNull();
  expect(offline.calls.length).toBeGreaterThan(0);
});

it('starts the day in the birth place’s zone, not the phone’s', async () => {
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date),
    versions: VERSIONS,
  }));

  // 19:30 UTC on the 10th is already the 11th in Asia/Kolkata.
  await loadForecast(deps(api), PROFILE, new Date('2026-12-10T19:30:00Z'));

  expect(api.calls[0]!.start_date).toBe('2026-12-11');
});

it('ignores another profile’s forecast', async () => {
  await store.putResult(cacheKey('p2', '2026-12-08'), forecastFrom('2026-12-08'), VERSIONS, 'p1');
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date),
    versions: VERSIONS,
  }));

  await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(api.calls).toHaveLength(1);
});

it('asks for the whole span the design names, not the server’s default', async () => {
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date, request.days ?? 30),
    versions: VERSIONS,
  }));

  await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));

  expect(api.calls[0]!.days).toBe(FORECAST_DAYS);
  expect(FORECAST_DAYS).toBe(90);
});

it('keeps the whole span it asked for, so tomorrow needs no call', async () => {
  const api = countingApi((request) => ({
    ok: true,
    data: forecastFrom(request.start_date, request.days ?? 30),
    versions: VERSIONS,
  }));

  await loadForecast(deps(api), PROFILE, new Date('2026-12-11T06:00:00Z'));
  // Day 45 of the span: inside 90 days, outside the server's default 30.
  const got = await loadForecast(deps(api), PROFILE, new Date('2027-01-25T06:00:00Z'));

  expect(got).not.toBeNull();
  expect(api.calls).toHaveLength(1);
});
