import dashaFixture from '../../api/__fixtures__/dasha.json';
import type { DashaRequest, DashaResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { migrate } from '../../store/migrations';
import { createStore, type Profile, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import {
  cacheKey,
  currentPeriod,
  dayOf,
  loadDashas,
  startedAt,
  type DashaDeps,
  type DashaPeriod,
} from '../dasha';
import { CHART, VERSIONS } from './fakeApi';

const ANSWER = dashaFixture.body.result as unknown as DashaResult;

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

const NOW = new Date('2026-12-12T06:00:00Z');

function countingApi(answer: () => ApiResult<DashaResult>) {
  const calls: DashaRequest[] = [];
  return {
    calls,
    dasha: async (request: DashaRequest) => {
      calls.push(request);
      return answer();
    },
  };
}

const offline = () => countingApi(() => ({ ok: false, failure: { kind: 'offline' } }));
const answering = () => countingApi(() => ({ ok: true, data: ANSWER, versions: VERSIONS }));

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

function deps(api: DashaDeps['api']): DashaDeps {
  return { api, store };
}

it('keys the cycle by profile, with no date: a birth has one cycle for life', () => {
  expect(cacheKey('p1')).toBe('dasha:p1:');
});

it('cuts a period boundary to its calendar date in the birth place', () => {
  // The server dates these as full timestamps carrying the place's own offset,
  // so the first ten characters are already the local day.
  expect(dayOf('1981-04-07T19:47:13+05:30')).toBe('1981-04-07');
  expect(dayOf('2034-04-07')).toBe('2034-04-07');
});

it('serves the nine chapters of this life', async () => {
  const kept = await loadDashas(deps(answering()), PROFILE, NOW);
  expect(kept).toHaveLength(9);
  expect(kept?.map((m) => m.lord)).toContain('Saturn');
});

it('drops a chapter that ended before this life began', async () => {
  // No mahadasha in the real answer carries this, but the contract allows it,
  // so a chapter that closed before the birth must not be listed as a past one.
  const withPast = {
    ...ANSWER,
    mahadashas: [
      { ...ANSWER.mahadashas[0], lord: 'Venus', ended_before_birth: true },
      ...ANSWER.mahadashas,
    ],
  } as unknown as DashaResult;
  const kept = await loadDashas(deps(countingApi(() => ({ ok: true, data: withPast, versions: VERSIONS }))), PROFILE, NOW);
  expect(kept).toHaveLength(9);
  expect(kept?.every((m) => !m.ended_before_birth)).toBe(true);
});

it('decides the chapter running now from today, not from what was true when saved', () => {
  const periods = [
    { lord: 'Saturn', start: '2015-04-08', end: '2034-04-07', is_current: true },
    { lord: 'Mercury', start: '2034-04-07', end: '2051-04-07', is_current: false },
  ] as DashaPeriod[];
  expect(currentPeriod(periods, '2040-01-01')?.lord).toBe('Mercury');
  expect(currentPeriod(periods, '2020-01-01')?.lord).toBe('Saturn');
});

it('names no chapter for a day outside every span', () => {
  const periods = [{ lord: 'Saturn', start: '2015-04-08', end: '2034-04-07' }] as DashaPeriod[];
  expect(currentPeriod(periods, '2099-01-01')).toBeNull();
});

it('dates the first chapter from the birth, not from before it', () => {
  const first = {
    lord: 'Rahu',
    start: '1981-04-07T19:47:13+05:30',
    end: '1999-04-08T04:32:49+05:30',
    started_before_birth: true,
  } as DashaPeriod;
  expect(startedAt(first, '1990-04-02')).toBe('1990-04-02');
});

it('dates every other chapter from its own start', () => {
  const later = {
    lord: 'Jupiter',
    start: '1999-04-08T04:32:49+05:30',
    end: '2015-04-08T01:40:01+05:30',
    started_before_birth: false,
  } as DashaPeriod;
  expect(startedAt(later, '1990-04-02')).toBe('1999-04-08');
});

it('serves a saved cycle rather than calling again', async () => {
  const api = answering();
  await loadDashas(deps(api), PROFILE, NOW);
  await loadDashas(deps(api), PROFILE, NOW);
  expect(api.calls).toHaveLength(1);
});

it('returns null when nothing is saved and the call fails', async () => {
  expect(await loadDashas(deps(offline()), PROFILE, NOW)).toBeNull();
});

it('serves the saved cycle years later, because a cycle does not go stale', async () => {
  await loadDashas(deps(answering()), PROFILE, NOW);
  const later = await loadDashas(deps(offline()), PROFILE, new Date('2031-01-01T00:00:00Z'));
  expect(later).toHaveLength(9);
});

it('drops the sub-periods that ended before this life began', async () => {
  // Three of Rahu's nine closed before the 1990 birth. Each also started
  // before it, so startedAt gives the birth date and the end stays 1983 -
  // a chapter that ends seven years before it starts.
  const kept = await loadDashas(deps(answering()), PROFILE, NOW);
  const first = kept?.[0];
  expect(first?.lord).toBe('Rahu');
  expect(first?.antardashas.every((sub) => !sub.ended_before_birth)).toBe(true);
  expect(first?.antardashas).toHaveLength(6);
});

it('leaves every rendered span ending no earlier than it starts', async () => {
  const kept = await loadDashas(deps(answering()), PROFILE, NOW);
  for (const chapter of kept ?? []) {
    expect(startedAt(chapter, PROFILE.dob) <= dayOf(chapter.end)).toBe(true);
    for (const sub of chapter.antardashas) {
      expect(startedAt(sub, PROFILE.dob) <= dayOf(sub.end)).toBe(true);
    }
  }
});
