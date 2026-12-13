import type { ApiClient, LocatedRecord } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { isObserver, observerFromDevice, observerFromPlace } from '../observer';
import { VERSIONS } from './fakeApi';

function locator(answer: ApiResult<LocatedRecord>): ApiClient & { asked: [number, number][] } {
  const asked: [number, number][] = [];
  const no = (name: string) => () => Promise.reject(new Error(`${name} not expected`));
  return {
    asked,
    locate: async (latitude, longitude) => {
      asked.push([latitude, longitude]);
      return answer;
    },
    states: no('states'),
    searchPlaces: no('searchPlaces'),
    chart: no('chart'),
    timing: no('timing'),
    panchanga: no('panchanga'),
    forecast: no('forecast'),
    dasha: no('dasha'),
    compatibility: no('compatibility'),
    districts: no('districts'),
    towns: no('towns'),
  };
}

const FOUND: ApiResult<LocatedRecord> = {
  ok: true,
  data: { elevation_assumed: false, elevation_m: 650, timezone: 'Asia/Kolkata' },
  versions: VERSIONS,
};

it('rounds the phone position to about a kilometre before sending it', async () => {
  const api = locator(FOUND);

  const observer = await observerFromDevice(api, { latitude: 15.42987, longitude: 75.62971 });

  expect(observer).toMatchObject({ latitude: 15.43, longitude: 75.63, timezone: 'Asia/Kolkata' });
  expect(api.asked).toEqual([[15.43, 75.63]]);
});

it('names the rounded position, since there is no place name', async () => {
  const observer = await observerFromDevice(locator(FOUND), {
    latitude: 15.42987,
    longitude: 75.62971,
  });

  expect(isObserver(observer) && observer.label).toBe('15.43, 75.63');
  expect(isObserver(observer) && observer.elevationM).toBe(650);
});

it('forgets an elevation the server only guessed', async () => {
  const observer = await observerFromDevice(
    locator({
      ok: true,
      data: { elevation_assumed: true, elevation_m: 0, timezone: 'Asia/Kolkata' },
      versions: VERSIONS,
    }),
    { latitude: 15.43, longitude: 75.63 },
  );

  expect(isObserver(observer) && observer.elevationM).toBeNull();
});

it('hands back the failure when the server cannot place the phone', async () => {
  const observer = await observerFromDevice(
    locator({ ok: false, failure: { kind: 'offline' } }),
    { latitude: 15.43, longitude: 75.63 },
  );

  expect(isObserver(observer)).toBe(false);
  expect(observer).toEqual({ kind: 'offline' });
});

it('takes a saved place as it is', () => {
  const observer = observerFromPlace({
    name: 'Hubli, Dharwad, Karnataka, India',
    latitude: 15.3647,
    longitude: 75.124,
    elevationM: 650,
    timezone: 'Asia/Kolkata',
  });

  expect(observer).toEqual({
    latitude: 15.3647,
    longitude: 75.124,
    elevationM: 650,
    timezone: 'Asia/Kolkata',
    label: 'Hubli, Dharwad, Karnataka, India',
  });
});
