import type { ApiResult, Versions } from '../../api/failures';
import { migrate } from '../../store/migrations';
import { createStore, type Profile, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import { chartDiffers, isStale, refreshChart, withSavedChart } from '../charts';
import {
  CHART,
  VERSIONS,
  broke,
  chartAnswer,
  fakeApi,
  refused,
  withMovedPlanet,
  withNudgedAyanamsha,
} from './fakeApi';

const PROFILE: Profile = {
  id: 'a',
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

let db: ReturnType<typeof nodeDb>;
let store: Store;

beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
  store = createStore(db);
});

afterEach(() => {
  db.close();
});

it('calls a chart stale when any version key moved', () => {
  expect(isStale(VERSIONS, VERSIONS)).toBe(false);
  for (const key of ['api', 'engine', 'ephemeris', 'tzdata'] as (keyof Versions)[]) {
    expect(isStale(VERSIONS, { ...VERSIONS, [key]: 'moved' })).toBe(true);
  }
});

it('notices a planet that changed sign but not a rounding nudge', () => {
  expect(chartDiffers(CHART, withMovedPlanet(CHART))).toBe(true);
  expect(chartDiffers(CHART, withNudgedAyanamsha(CHART))).toBe(false);
  expect(chartDiffers(CHART, CHART)).toBe(false);
});

it('stores the new chart and says the positions changed', async () => {
  await store.saveProfile(PROFILE, CHART, VERSIONS);
  const moved = withMovedPlanet(CHART);
  const api = fakeApi([chartAnswer(moved)]);

  expect(await refreshChart(api, store, PROFILE)).toEqual({ kind: 'updated', changed: true });
  expect((await store.getChart('a'))?.value).toEqual(moved);
});

it('stores the new chart quietly when only the arithmetic moved', async () => {
  await store.saveProfile(PROFILE, CHART, VERSIONS);
  await store.putResult('today:a:2026-12-07', { sunrise: '06:31' }, VERSIONS, 'a');
  const nudged = withNudgedAyanamsha(CHART);
  const api = fakeApi([chartAnswer(nudged)]);

  expect(await refreshChart(api, store, PROFILE)).toEqual({ kind: 'updated', changed: false });
  expect((await store.getChart('a'))?.value).toEqual(nudged);
  expect(await store.getResult('today:a:2026-12-07')).not.toBeNull();
});

it('keeps the chart it has when the refresh cannot reach the server', async () => {
  await store.saveProfile(PROFILE, CHART, VERSIONS);
  const api = fakeApi([broke({ kind: 'offline' })]);

  expect(await refreshChart(api, store, PROFILE)).toEqual({
    kind: 'kept',
    failure: { kind: 'offline' },
  });
  expect((await store.getChart('a'))?.value).toEqual(CHART);
});

it('rebuilds a chart the server rejected and asks again', async () => {
  await store.saveProfile(PROFILE, CHART, VERSIONS);
  const rebuilt = withMovedPlanet(CHART);
  const api = fakeApi([chartAnswer(rebuilt)]);
  const seen: string[] = [];
  const call = async (chart: typeof CHART): Promise<ApiResult<string>> => {
    seen.push(chart.planets.Moon.sign);
    return seen.length === 1
      ? { ok: false, failure: { kind: 'api', status: 400, code: 'INVALID_CHART', details: {} } }
      : { ok: true, data: 'worked', versions: VERSIONS };
  };

  const result = await withSavedChart(api, store, PROFILE, call);

  expect(result).toEqual({ ok: true, data: 'worked', versions: VERSIONS });
  expect(seen).toEqual([CHART.planets.Moon.sign, rebuilt.planets.Moon.sign]);
  expect((await store.getChart('a'))?.value).toEqual(rebuilt);
});

it('gives up after one rebuild and keeps the profile', async () => {
  await store.saveProfile(PROFILE, CHART, VERSIONS);
  const api = fakeApi([chartAnswer(withMovedPlanet(CHART))]);
  let calls = 0;
  const call = async (): Promise<ApiResult<string>> => {
    calls += 1;
    return { ok: false, failure: { kind: 'api', status: 400, code: 'INVALID_CHART', details: {} } };
  };

  const result = await withSavedChart(api, store, PROFILE, call);

  expect(calls).toBe(2);
  expect(result).toMatchObject({ ok: false, failure: { code: 'INVALID_CHART' } });
  expect(await store.getProfile('a')).toEqual(PROFILE);
});

it('builds the chart first when there is none saved', async () => {
  const api = fakeApi([chartAnswer(CHART)]);

  const result = await withSavedChart(api, store, PROFILE, async () => ({
    ok: true as const,
    data: 'worked',
    versions: VERSIONS,
  }));

  expect(result).toMatchObject({ ok: true, data: 'worked' });
  expect((await store.getChart('a'))?.value).toEqual(CHART);
});

it('reports the failure when the chart cannot be built at all', async () => {
  const api = fakeApi([refused('DATE_OUT_OF_RANGE')]);

  const result = await withSavedChart(api, store, PROFILE, async () => {
    throw new Error('should not be called');
  });

  expect(result).toMatchObject({ ok: false, failure: { code: 'DATE_OUT_OF_RANGE' } });
});
