import dayFixture from '../../api/__fixtures__/panchanga-day.json';
import noSunriseFixture from '../../api/__fixtures__/panchanga-no-sunrise.json';
import nowFixture from '../../api/__fixtures__/panchanga-now.json';
import type { ApiClient, PanchangaRequest, PanchangaResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import type { components } from '../../api/generated/contract';
import { migrate } from '../../store/migrations';
import { createStore, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import type { Observer } from '../observer';
import { loadToday, nextChange, transitsStillCurrent, wallClock, windowStatus } from '../today';
import { VERSIONS } from './fakeApi';

type DailyPanchanga = components['schemas']['DailyPanchanga'];

const TODAY = nowFixture.body.result as unknown as PanchangaResult;
const SOLAR_DAY = dayFixture.body.result as unknown as PanchangaResult;
const NO_SUNRISE = noSunriseFixture.body.result as unknown as PanchangaResult;

const GADAG: Observer = {
  latitude: 15.43,
  longitude: 75.63,
  elevationM: null,
  timezone: 'Asia/Kolkata',
  label: '15.43, 75.63',
};

const ELSEWHERE: Observer = { ...GADAG, latitude: 28.61, longitude: 77.21, label: 'elsewhere' };

function answer(result: PanchangaResult): ApiResult<PanchangaResult> {
  return { ok: true, data: result, versions: VERSIONS };
}

interface FakeApi extends ApiClient {
  asked: PanchangaRequest[];
}

function panchangaApi(answers: ApiResult<PanchangaResult>[]): FakeApi {
  const asked: PanchangaRequest[] = [];
  const no = (name: string) => () => Promise.reject(new Error(`${name} not expected`));
  return {
    asked,
    panchanga: async (request) => {
      asked.push(request);
      return answers[Math.min(asked.length - 1, answers.length - 1)];
    },
    states: no('states'),
    searchPlaces: no('searchPlaces'),
    forecast: no('forecast'),
    dasha: no('dasha'),
    compatibility: no('compatibility'),
    districts: no('districts'),
    towns: no('towns'),
    locate: no('locate'),
    chart: no('chart'),
    timing: no('timing'),
  };
}

/** The same day, but its solar day began at yesterday's sunrise. */
function startedYesterday(result: PanchangaResult): PanchangaResult {
  const day = result.daily_panchanga as DailyPanchanga;
  return {
    ...result,
    daily_panchanga: {
      ...day,
      solar_day: {
        ...day.solar_day,
        sunrise: '2026-12-06T06:40:35+05:30',
        sunrise_current: '2026-12-06T06:40:35+05:30',
        sunrise_next: '2026-12-07T06:41:07+05:30',
      },
    },
  };
}

let store: Store & { close(): void };

beforeEach(async () => {
  const db = nodeDb();
  await migrate(db);
  store = Object.assign(createStore(db), { close: () => db.close() });
});

afterEach(() => {
  store.close();
});

it('reads the wall clock out of the text, without touching time zones', () => {
  expect(wallClock('2026-12-07T06:39:12.250+05:30')).toEqual({
    date: '2026-12-07',
    time: '06:39',
  });
  expect(wallClock('2026-12-07T23:05:00-08:00')).toEqual({ date: '2026-12-07', time: '23:05' });
});

it('says whether a window is still to come, on now, or over', () => {
  const window = { start: '2026-12-07T08:00:00+05:30', end: '2026-12-07T09:30:00+05:30' };

  expect(windowStatus(window, new Date('2026-12-07T07:59:59+05:30'))).toBe('upcoming');
  expect(windowStatus(window, new Date('2026-12-07T08:00:00+05:30'))).toBe('active');
  expect(windowStatus(window, new Date('2026-12-07T09:29:59+05:30'))).toBe('active');
  expect(windowStatus(window, new Date('2026-12-07T09:30:00+05:30'))).toBe('elapsed');
});

it('asks for the day and the moment, once, after sunrise', async () => {
  const api = panchangaApi([answer(TODAY)]);

  const view = await loadToday(api, store, GADAG, new Date('2026-12-07T12:00:00+05:30'));

  expect(api.asked).toHaveLength(1);
  expect(api.asked[0]).toMatchObject({
    date: '2026-12-07',
    at_time: '12:00:00',
    latitude: 15.43,
    longitude: 75.63,
    timezone: 'Asia/Kolkata',
  });
  expect(view).toMatchObject({ kind: 'live', coming: null });
  expect(view.kind === 'live' && view.now?.local).toBe('2026-12-07T12:00:00+05:30');
});

it('also fetches the coming day when it is still before sunrise', async () => {
  const api = panchangaApi([answer(startedYesterday(TODAY)), answer(SOLAR_DAY)]);

  const view = await loadToday(api, store, GADAG, new Date('2026-12-07T05:00:00+05:30'));

  expect(api.asked).toHaveLength(2);
  expect(api.asked[1]).toMatchObject({ date: '2026-12-07' });
  expect(api.asked[1].at_time).toBeUndefined();
  expect(view.kind === 'live' && view.coming).not.toBeNull();
});

it('keeps the day but not the moment', async () => {
  const api = panchangaApi([answer(TODAY)]);

  await loadToday(api, store, GADAG, new Date('2026-12-07T12:00:00+05:30'));

  const kept = await store.latestResult<DailyPanchanga>('panchanga:15.43,75.63,Asia/Kolkata:');
  expect(kept?.value.instant).toBeUndefined();
  expect(kept?.value.solar_day.sunrise).toBe('2026-12-07T06:41:07+05:30');
});

it('falls back to the kept day, and says it is still the right one', async () => {
  await loadToday(
    panchangaApi([answer(TODAY)]),
    store,
    GADAG,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  const view = await loadToday(
    panchangaApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
    GADAG,
    new Date('2026-12-07T20:00:00+05:30'),
  );

  expect(view).toMatchObject({ kind: 'cached', current: true, failure: { kind: 'offline' } });
});

it('says the kept day has run out once the next sunrise has passed', async () => {
  await loadToday(
    panchangaApi([answer(TODAY)]),
    store,
    GADAG,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  const view = await loadToday(
    panchangaApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
    GADAG,
    new Date('2026-12-08T06:41:41+05:30'),
  );

  expect(view).toMatchObject({ kind: 'cached', current: false });
});

it('has nothing to fall back on at a place it has never been', async () => {
  await loadToday(
    panchangaApi([answer(TODAY)]),
    store,
    GADAG,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  const view = await loadToday(
    panchangaApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
    ELSEWHERE,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  expect(view).toEqual({ kind: 'failed', failure: { kind: 'offline' } });
});

it('says plainly when the Sun does not rise', async () => {
  const api = panchangaApi([answer(NO_SUNRISE)]);

  const view = await loadToday(api, store, GADAG, new Date('2026-12-07T12:00:00+05:30'));

  expect(view).toEqual({ kind: 'no-sunrise', date: '2026-12-07' });
});

it('knows when the screen next needs to change', async () => {
  const api = panchangaApi([answer(TODAY)]);
  const view = await loadToday(api, store, GADAG, new Date('2026-12-07T12:00:00+05:30'));

  // Yamaganda ends at 12:18:47.500 and is the next edge after noon.
  expect(nextChange(view, new Date('2026-12-07T12:00:00+05:30'), 'Asia/Kolkata')?.toISOString()).toBe(
    new Date('2026-12-07T12:18:47.500+05:30').toISOString(),
  );
  // Once every window is past, the date itself turns over first.
  expect(nextChange(view, new Date('2026-12-07T20:00:00+05:30'), 'Asia/Kolkata')?.toISOString()).toBe(
    new Date('2026-12-08T00:00:00+05:30').toISOString(),
  );
  // And after midnight, the coming sunrise is what is left.
  expect(nextChange(view, new Date('2026-12-08T02:00:00+05:30'), 'Asia/Kolkata')?.toISOString()).toBe(
    new Date('2026-12-08T06:41:41+05:30').toISOString(),
  );
});

it('has nothing to wait for when there is no day at all', async () => {
  const view = await loadToday(
    panchangaApi([answer(NO_SUNRISE)]),
    store,
    GADAG,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  expect(nextChange(view, new Date('2026-12-07T12:00:00+05:30'), 'Asia/Kolkata')).toBeNull();
});

it('does not pass the coming day off as the one running now', async () => {
  // Online before sunrise, so both the running day and the coming one are kept.
  await loadToday(
    panchangaApi([answer(startedYesterday(TODAY)), answer(SOLAR_DAY)]),
    store,
    GADAG,
    new Date('2026-12-07T05:00:00+05:30'),
  );

  const view = await loadToday(
    panchangaApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
    GADAG,
    new Date('2026-12-07T05:30:00+05:30'),
  );

  // At 05:30 the day that is running is the one that began yesterday.
  expect(view).toMatchObject({ kind: 'cached', current: true });
  expect(view.kind === 'cached' && wallClock(view.day.solar_day.sunrise).date).toBe('2026-12-06');
});

it('dates a kept day that no longer covers this moment', async () => {
  await loadToday(
    panchangaApi([answer(TODAY)]),
    store,
    GADAG,
    new Date('2026-12-07T12:00:00+05:30'),
  );

  // A week later nothing in the cache covers now, so it is not current.
  const view = await loadToday(
    panchangaApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
    GADAG,
    new Date('2026-12-14T12:00:00+05:30'),
  );

  expect(view).toMatchObject({ kind: 'cached', current: false });
});

it('comes back at local midnight, when the date the screen leads with changes', async () => {
  const late = new Date('2026-12-07T23:00:00+05:30');
  const view = await loadToday(panchangaApi([answer(TODAY)]), store, GADAG, late);

  // Every window is past; the next sunrise is hours after midnight, and it is
  // midnight that turns this into the day before the one being named.
  expect(nextChange(view, late, 'Asia/Kolkata')?.toISOString()).toBe(
    new Date('2026-12-08T00:00:00+05:30').toISOString(),
  );
});

it('still says the day changes at sunrise when the coming day cannot be had', async () => {
  const view = await loadToday(
    panchangaApi([answer(startedYesterday(TODAY)), { ok: false, failure: { kind: 'offline' } }]),
    store,
    GADAG,
    new Date('2026-12-07T05:00:00+05:30'),
  );

  expect(view).toMatchObject({ kind: 'live', beforeSunrise: true, coming: null });
});

describe('whether a saved reading can still be called "now"', () => {
  const now = new Date('2026-12-11T06:00:00Z');

  it('accepts a reading worked out today', () => {
    expect(transitsStillCurrent('2026-12-11T05:00:00.000Z', now)).toBe(true);
  });

  it('accepts one from a few days ago', () => {
    expect(transitsStillCurrent('2026-12-06T05:00:00.000Z', now)).toBe(true);
  });

  it('refuses one old enough for a planet to have changed sign', () => {
    expect(transitsStillCurrent('2026-03-01T05:00:00.000Z', now)).toBe(false);
  });

  it('refuses one from the future, which it cannot vouch for', () => {
    expect(transitsStillCurrent('2027-01-01T05:00:00.000Z', now)).toBe(false);
  });
});
