import panchangaFixture from '../__fixtures__/panchanga-day.json';
import searchFixture from '../__fixtures__/search.json';
import statesFixture from '../__fixtures__/states.json';
import { createApiClient, type ApiClient } from '../client';
import type { ApiResult, Failure, Versions } from '../failures';
import { harness, INSTALL_BODY, memoryTokens, type Step } from './harness';

const BASE = 'https://api.example.test';
const STATES = '/v1/places/states?country=IN';
const SEARCH = '/v1/places/search';
const PANCHANGA = '/v1/panchanga';
const INSTALL = '/v1/install';

const UNAUTHORIZED = {
  status: 401,
  body: { error: { code: 'UNAUTHORIZED', message: 'A valid install token is required.', details: {} } },
};
const OK_STATES = { status: 200, body: statesFixture.body };
const SEARCH_BODY = { country: 'IN', state: '19', query: 'hosur' };
const PANCHANGA_BODY = {
  date: '2026-12-07',
  latitude: 15.4298,
  longitude: 75.6297,
  timezone: 'Asia/Kolkata',
};

interface Options {
  token?: string | null;
  onVersions?: (versions: Versions) => void;
  onUpdateRequired?: () => void;
}

function clientWith(script: Record<string, Step[]>, options: Options = {}) {
  const { token = null, ...rest } = options;
  const net = harness({ [INSTALL]: [{ status: 200, body: INSTALL_BODY }], ...script });
  const api: ApiClient = createApiClient({
    baseUrl: BASE,
    appVersion: '0.1.0',
    fetch: net.fetch,
    tokens: memoryTokens(token),
    ...rest,
  });
  return { api, net };
}

function failureOf<T>(result: ApiResult<T>): Failure {
  if (result.ok) throw new Error(`expected a failure, got ${JSON.stringify(result.data)}`);
  return result.failure;
}

it('fetches a token before the first request and sends it', async () => {
  const { api, net } = clientWith({ [STATES]: [OK_STATES] });

  const result = await api.states('IN');

  expect(result.ok).toBe(true);
  expect(net.callsTo(INSTALL)).toHaveLength(1);
  expect(net.callsTo(STATES)[0].headers).toMatchObject({
    Authorization: 'Bearer token-from-server',
    'X-App-Version': '0.1.0',
  });
});

it('re-issues the token once and replays the request', async () => {
  const { api, net } = clientWith({ [STATES]: [UNAUTHORIZED, OK_STATES] }, { token: 'stale' });

  const result = await api.states('IN');

  expect(result.ok).toBe(true);
  expect(net.callsTo(INSTALL)).toHaveLength(1);
  expect(net.callsTo(STATES)).toHaveLength(2);
});

it('gives up after one re-issue rather than looping', async () => {
  const { api, net } = clientWith({ [STATES]: [UNAUTHORIZED] }, { token: 'stale' });

  const failure = failureOf(await api.states('IN'));

  expect(failure).toMatchObject({ kind: 'api', code: 'UNAUTHORIZED' });
  expect(net.callsTo(STATES)).toHaveLength(2);
});

it('fetches one new token when several requests are rejected at once', async () => {
  const { api, net } = clientWith(
    {
      [STATES]: [UNAUTHORIZED, OK_STATES],
      [SEARCH]: [UNAUTHORIZED, { status: 200, body: searchFixture.body }],
      [PANCHANGA]: [UNAUTHORIZED, { status: 200, body: panchangaFixture.body }],
    },
    { token: 'stale' },
  );

  const results = await Promise.all([
    api.states('IN'),
    api.searchPlaces(SEARCH_BODY),
    api.panchanga(PANCHANGA_BODY),
  ]);

  expect(results.map((result) => result.ok)).toEqual([true, true, true]);
  expect(net.callsTo(INSTALL)).toHaveLength(1);
});

it.each<[string, Step]>([
  ['a server error', { status: 500, body: { error: { code: 'INTERNAL', message: 'x', details: {} } } }],
  ['a dropped connection', 'network-error'],
  ['a timeout', 'timeout'],
])('retries once after %s', async (_label, first) => {
  const { api, net } = clientWith({ [STATES]: [first, OK_STATES] }, { token: 'good' });

  const result = await api.states('IN');

  expect(result.ok).toBe(true);
  expect(net.callsTo(STATES)).toHaveLength(2);
});

it('stops after the retry also fails', async () => {
  const { api, net } = clientWith(
    { [STATES]: [{ status: 503, body: { error: { code: 'INTERNAL', message: 'x', details: {} } } }] },
    { token: 'good' },
  );

  const failure = failureOf(await api.states('IN'));

  expect(failure).toMatchObject({ kind: 'api', status: 503 });
  expect(net.callsTo(STATES)).toHaveLength(2);
});

it('does not retry a refusal, and reports how long to wait', async () => {
  const { api, net } = clientWith(
    {
      [STATES]: [
        {
          status: 429,
          body: { error: { code: 'RATE_LIMITED', message: 'x', details: {} } },
          headers: { 'Retry-After': '7' },
        },
      ],
    },
    { token: 'good' },
  );

  const failure = failureOf(await api.states('IN'));

  expect(failure).toMatchObject({ kind: 'api', status: 429, code: 'RATE_LIMITED', retryAfter: 7 });
  expect(net.callsTo(STATES)).toHaveLength(1);
});

it('does not retry a rejected request', async () => {
  const { api, net } = clientWith(
    {
      [PANCHANGA]: [
        { status: 400, body: { error: { code: 'DATE_OUT_OF_RANGE', message: 'x', details: {} } } },
      ],
    },
    { token: 'good' },
  );

  const failure = failureOf(await api.panchanga(PANCHANGA_BODY));

  expect(failure).toMatchObject({ kind: 'api', status: 400, code: 'DATE_OUT_OF_RANGE' });
  expect(net.callsTo(PANCHANGA)).toHaveLength(1);
});

it('sends one request when the same one is asked for twice at once', async () => {
  const { api, net } = clientWith({ [STATES]: [OK_STATES] }, { token: 'good' });

  const [first, second] = await Promise.all([api.states('IN'), api.states('IN')]);

  expect([first.ok, second.ok]).toEqual([true, true]);
  expect(net.callsTo(STATES)).toHaveLength(1);
});

// A captive portal answers 200 with its own sign-in page.
it('refuses a web page served as a result', async () => {
  const { api } = clientWith(
    { [STATES]: [{ status: 200, text: '<html><body>Sign in to the wifi</body></html>' }] },
    { token: 'good' },
  );

  expect(failureOf(await api.states('IN'))).toEqual({ kind: 'invalid-response' });
});

it('refuses a result that does not match the contract', async () => {
  const { api } = clientWith(
    { [STATES]: [{ status: 200, body: { result: [{ code: 'IN' }], versions: {} } }] },
    { token: 'good' },
  );

  expect(failureOf(await api.states('IN'))).toEqual({ kind: 'invalid-response' });
});

it('reports that the app is too old, once', async () => {
  const onUpdateRequired = jest.fn();
  const { api } = clientWith(
    {
      [STATES]: [
        { status: 426, body: { error: { code: 'UPDATE_REQUIRED', message: 'x', details: {} } } },
      ],
    },
    { token: 'good', onUpdateRequired },
  );

  const failure = failureOf(await api.states('IN'));

  expect(failure).toMatchObject({ kind: 'api', status: 426, code: 'UPDATE_REQUIRED' });
  expect(onUpdateRequired).toHaveBeenCalledTimes(1);
});

it('hands the version keys to the caller on every success', async () => {
  const onVersions = jest.fn();
  const { api } = clientWith({ [STATES]: [OK_STATES] }, { token: 'good', onVersions });

  const result = await api.states('IN');

  expect(result.ok && result.versions).toEqual(statesFixture.body.versions);
  expect(onVersions).toHaveBeenLastCalledWith(statesFixture.body.versions);
});

it('reports being offline when the network is down', async () => {
  const { api } = clientWith({ [STATES]: ['network-error'] }, { token: 'good' });

  expect(failureOf(await api.states('IN'))).toEqual({ kind: 'offline' });
});

it('reports a timeout when the server never answers', async () => {
  const { api } = clientWith({ [STATES]: ['timeout'] }, { token: 'good' });

  expect(failureOf(await api.states('IN'))).toEqual({ kind: 'timeout' });
});

it('posts coordinates to resolve a place', async () => {
  const { api, net } = clientWith(
    { '/v1/place/resolve': [{ status: 200, body: { result: { location: { elevation_m: 640, elevation_assumed: false, timezone: 'Asia/Kolkata' } }, versions: statesFixture.body.versions } }] },
    { token: 'good' },
  );

  const result = await api.locate(15.4298, 75.6297);

  expect(result.ok && result.data).toEqual({
    elevation_m: 640,
    elevation_assumed: false,
    timezone: 'Asia/Kolkata',
  });
  expect(JSON.parse(net.callsTo('/v1/place/resolve')[0].body as string)).toEqual({
    latitude: 15.4298,
    longitude: 75.6297,
  });
});
