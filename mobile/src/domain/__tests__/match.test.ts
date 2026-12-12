import compatibilityFixture from '../../api/__fixtures__/compatibility.json';
import chartPartnerFixture from '../../api/__fixtures__/chart-partner.json';
import type { CompatibilityRequest, CompatibilityResult, NatalChartResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { migrate } from '../../store/migrations';
import { createStore, type Profile, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import { cacheKey, loadMatch, type MatchDeps } from '../match';
import { CHART, VERSIONS } from './fakeApi';

const ANSWER = compatibilityFixture.body.result as unknown as CompatibilityResult;
const PARTNER_CHART = chartPartnerFixture.body.result as unknown as NatalChartResult;

function profile(id: string, name: string): Profile {
  return {
    id,
    name,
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
    createdAt: '2026-12-07T10:00:00.000Z',
  };
}

const ASHA = profile('asha', 'Asha');
const BHARAT = profile('bharat', 'Bharat');
const UNSAVED = profile('chandra', 'Chandra');

function countingApi(answer: () => ApiResult<CompatibilityResult>) {
  const calls: CompatibilityRequest[] = [];
  return {
    calls,
    compatibility: async (request: CompatibilityRequest) => {
      calls.push(request);
      return answer();
    },
  };
}

const answering = () => countingApi(() => ({ ok: true, data: ANSWER, versions: VERSIONS }));
const offline = () => countingApi(() => ({ ok: false, failure: { kind: 'offline' } }));

let db: ReturnType<typeof nodeDb>;
let store: Store;

beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
  store = createStore(db);
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await store.saveProfile(BHARAT, PARTNER_CHART, VERSIONS);
});

afterEach(() => {
  db.close();
});

function deps(api: MatchDeps['api']): MatchDeps {
  return { api, store };
}

it('keys a match by the two profiles in role order, not as a pair', () => {
  // compatibility.py:374 - "Varna and Gana are not symmetric: swapping the two
  // charts can change the score." A sorted key would serve the wrong answer.
  expect(cacheKey('asha', 'bharat')).toBe('match:asha:bharat');
  expect(cacheKey('bharat', 'asha')).toBe('match:bharat:asha');
});

it('sends the groom as person1 and the bride as person2', async () => {
  const api = answering();
  await loadMatch(deps(api), BHARAT, ASHA);
  expect(api.calls[0].person1_chart).toEqual(PARTNER_CHART);
  expect(api.calls[0].person2_chart).toEqual(CHART);
});

it('fetches again when the roles are swapped', async () => {
  const api = answering();
  await loadMatch(deps(api), ASHA, BHARAT);
  await loadMatch(deps(api), BHARAT, ASHA);
  expect(api.calls).toHaveLength(2);
  expect(api.calls[1].person1_chart).not.toEqual(api.calls[0].person1_chart);
});

it('serves a saved answer for the same two in the same roles', async () => {
  const api = answering();
  await loadMatch(deps(api), ASHA, BHARAT);
  const again = await loadMatch(deps(api), ASHA, BHARAT);
  expect(api.calls).toHaveLength(1);
  expect(again).toEqual(ANSWER);
});

it('does not serve one role order from the other order cache', async () => {
  const api = answering();
  await loadMatch(deps(api), ASHA, BHARAT);
  await loadMatch(deps(api), BHARAT, ASHA);
  // Two keys, both kept, so neither order is ever answered from the other.
  expect(await store.listResults('match:asha:bharat')).toHaveLength(1);
  expect(await store.listResults('match:bharat:asha')).toHaveLength(1);
});

it('refuses one profile in both roles, without calling', async () => {
  const api = answering();
  expect(await loadMatch(deps(api), ASHA, ASHA)).toBeNull();
  expect(api.calls).toHaveLength(0);
});

it('returns null when either chart is not on the phone, without calling', async () => {
  const api = answering();
  expect(await loadMatch(deps(api), ASHA, UNSAVED)).toBeNull();
  expect(await loadMatch(deps(api), UNSAVED, ASHA)).toBeNull();
  expect(api.calls).toHaveLength(0);
});

it('returns null when nothing is saved and the call fails', async () => {
  expect(await loadMatch(deps(offline()), ASHA, BHARAT)).toBeNull();
});
