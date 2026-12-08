import chartFixture from '../../api/__fixtures__/chart.json';
import type { NatalChartResult } from '../../api/client';
import type { Versions } from '../../api/failures';
import { migrate } from '../migrations';
import { createStore, type Profile, type Store } from '../store';
import { nodeDb } from './nodeDb';

const chart = chartFixture.body.result as unknown as NatalChartResult;
const versions = chartFixture.body.versions as Versions;

function profile(id: string, changes: Partial<Profile> = {}): Profile {
  return {
    id,
    name: 'Asha',
    dob: '1990-04-02',
    tob: '06:30',
    place: {
      name: 'Gadag, Karnataka, India',
      latitude: 15.4298,
      longitude: 75.6297,
      elevationM: 640,
      timezone: 'Asia/Kolkata',
    },
    utcOffsetMinutes: null,
    createdAt: '2026-12-07T10:00:00.000Z',
    ...changes,
  };
}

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

it('can be migrated twice without losing anything', async () => {
  await store.saveProfile(profile('a'), chart, versions);

  await migrate(db);

  expect(await store.listProfiles()).toEqual([profile('a')]);
});

it('lists profiles oldest first', async () => {
  await store.saveProfile(profile('b', { createdAt: '2026-12-07T11:00:00.000Z' }), chart, versions);
  await store.saveProfile(profile('a', { createdAt: '2026-12-07T10:00:00.000Z' }), chart, versions);

  expect((await store.listProfiles()).map((saved) => saved.id)).toEqual(['a', 'b']);
});

it('makes the first profile the default and leaves it there', async () => {
  await store.saveProfile(profile('a'), chart, versions);
  await store.saveProfile(profile('b', { createdAt: '2026-12-07T11:00:00.000Z' }), chart, versions);

  expect(await store.getDefaultProfileId()).toBe('a');
});

it('hands the default to the oldest profile left', async () => {
  await store.saveProfile(profile('a', { createdAt: '2026-12-07T10:00:00.000Z' }), chart, versions);
  await store.saveProfile(profile('b', { createdAt: '2026-12-07T11:00:00.000Z' }), chart, versions);
  await store.saveProfile(profile('c', { createdAt: '2026-12-07T12:00:00.000Z' }), chart, versions);

  await store.deleteProfile('a');

  expect(await store.getDefaultProfileId()).toBe('b');
});

it('leaves no default when the last profile goes', async () => {
  await store.saveProfile(profile('a'), chart, versions);

  await store.deleteProfile('a');

  expect(await store.getDefaultProfileId()).toBeNull();
  expect(await store.listProfiles()).toEqual([]);
});

it('takes the chart and the cached results away with the profile', async () => {
  await store.saveProfile(profile('a'), chart, versions);
  await store.putResult('today:a:2026-12-07', { sunrise: '06:31' }, versions, 'a');

  await store.deleteProfile('a');

  expect(await store.getProfile('a')).toBeNull();
  expect(await store.getChart('a')).toBeNull();
  expect(await store.getResult('today:a:2026-12-07')).toBeNull();
});

it('replaces the chart and drops stale results when a profile is edited', async () => {
  await store.saveProfile(profile('a'), chart, versions);
  await store.putResult('today:a:2026-12-07', { sunrise: '06:31' }, versions, 'a');
  const edited = profile('a', { tob: '07:15' });
  const recalculated = { ...chart, lagna: { ...chart.lagna, sign: 'Taurus' } } as NatalChartResult;

  await store.saveProfile(edited, recalculated, versions);

  expect(await store.getProfile('a')).toEqual(edited);
  expect((await store.getChart('a'))?.value).toEqual(recalculated);
  expect(await store.getResult('today:a:2026-12-07')).toBeNull();
});

it('saves nothing at all when the save fails part way', async () => {
  const unwritable = { ...chart, impossible: BigInt(1) } as unknown as NatalChartResult;

  await expect(store.saveProfile(profile('a'), unwritable, versions)).rejects.toThrow();

  expect(await store.listProfiles()).toEqual([]);
  expect(await store.getChart('a')).toBeNull();
});

it('keeps names in Kannada and Devanagari exactly as they were', async () => {
  const written = profile('a', {
    name: 'ಅಶ್ವಿನಿ',
    place: { ...profile('a').place, name: 'गदग, कर्नाटक' },
  });

  await store.saveProfile(written, chart, versions);

  expect(await store.getProfile('a')).toEqual(written);
});

it('returns the newest result under a prefix', async () => {
  await store.putResult('today:a:2026-12-06', { day: 'first' }, versions);
  await store.putResult('today:a:2026-12-07', { day: 'second' }, versions);
  await store.putResult('panchanga:2026-12-08', { day: 'other' }, versions);

  const latest = await store.latestResult<{ day: string }>('today:a:');

  expect(latest?.value).toEqual({ day: 'second' });
  expect(latest?.versions).toEqual(versions);
  expect(latest?.savedAt).toEqual(expect.any(String));
});

it('has nothing to return before anything is cached', async () => {
  expect(await store.getResult('today:a:2026-12-07')).toBeNull();
  expect(await store.latestResult('today:')).toBeNull();
  expect(await store.getProfile('a')).toBeNull();
});

it('remembers a meta value', async () => {
  expect(await store.getMeta('onboarded')).toBeNull();

  await store.setMeta('onboarded', 'yes');
  await store.setMeta('onboarded', 'still yes');

  expect(await store.getMeta('onboarded')).toBe('still yes');
});

it('can be pointed at another default profile', async () => {
  await store.saveProfile(profile('a'), chart, versions);
  await store.saveProfile(profile('b', { createdAt: '2026-12-07T11:00:00.000Z' }), chart, versions);

  await store.setDefaultProfile('b');

  expect(await store.getDefaultProfileId()).toBe('b');
});
