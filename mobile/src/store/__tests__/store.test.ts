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
    sex: 'female',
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

describe('a profile’s sex', () => {
  it('keeps a sex, and reads it back', async () => {
    await store.saveProfile(profile('a', { sex: 'male' }), chart, versions);
    expect((await store.getProfile('a'))?.sex).toBe('male');
    expect((await store.listProfiles())[0].sex).toBe('male');
  });

  it('moves a version 1 database up, keeping its profiles with no sex', async () => {
    const old = nodeDb();
    await old.exec(`CREATE TABLE profiles (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, dob TEXT NOT NULL, tob TEXT NOT NULL,
      place_name TEXT NOT NULL, latitude REAL NOT NULL, longitude REAL NOT NULL,
      elevation_m REAL, timezone TEXT NOT NULL, utc_offset_minutes INTEGER, created_at TEXT NOT NULL
    )`);
    await old.exec(`CREATE TABLE results (
      key TEXT PRIMARY KEY, profile_id TEXT, json TEXT NOT NULL, versions TEXT NOT NULL, saved_at TEXT NOT NULL
    )`);
    await old.exec('CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    await old.exec('PRAGMA user_version = 1');
    await old.run(
      `INSERT INTO profiles VALUES ('old', 'Shashi', '1990-01-01', '07:00', 'Hubli', 15.36, 75.12, NULL, 'Asia/Kolkata', NULL, '2026-01-01T00:00:00.000Z')`,
    );

    await migrate(old);
    const moved = await createStore(old).getProfile('old');
    expect(moved).toMatchObject({ id: 'old', name: 'Shashi', dob: '1990-01-01', sex: null });
    old.close();
  });

  it('saves the sex alone, and keeps the chart and what was worked out from it', async () => {
    await store.saveProfile(profile('a', { sex: null }), chart, versions);
    await store.putResult('timing:a:2026-12-07', { day: 1 }, versions, 'a');

    await store.setProfileSex('a', 'male');

    expect((await store.getProfile('a'))?.sex).toBe('male');
    expect(await store.getChart('a')).not.toBeNull();
    expect(await store.getResult('timing:a:2026-12-07')).not.toBeNull();
  });
});
