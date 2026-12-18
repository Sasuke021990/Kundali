import type { NatalChartResult } from '../api/client';
import type { Versions } from '../api/failures';
import type { Db } from './db';

/** A place the reader picked and confirmed, with everything a chart needs. */
export interface ConfirmedPlace {
  name: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  timezone: string;
}

/** Male or female; null only for a profile saved before the app asked. */
export type Sex = 'male' | 'female';

export interface Profile {
  id: string;
  name: string;
  /** Kept on the phone only, for the pictures: never sent to the server. */
  sex: Sex | null;
  /** Birth date, `YYYY-MM-DD`. */
  dob: string;
  /** Birth time, `HH:MM`. */
  tob: string;
  place: ConfirmedPlace;
  /** Set only when the reader overrode the zone's own offset. */
  utcOffsetMinutes: number | null;
  createdAt: string;
}

/** Something the server worked out, with the versions it was worked out under. */
export interface Saved<T> {
  value: T;
  versions: Versions;
  savedAt: string;
}

export interface Store {
  listProfiles(): Promise<Profile[]>;
  getProfile(id: string): Promise<Profile | null>;
  /** Insert or replace, with the chart, in one transaction. */
  saveProfile(profile: Profile, chart: NatalChartResult, versions: Versions): Promise<void>;
  /** Sets the sex alone, leaving the chart and what was worked out from it. */
  setProfileSex(id: string, sex: Sex): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  getDefaultProfileId(): Promise<string | null>;
  setDefaultProfile(id: string): Promise<void>;
  getChart(profileId: string): Promise<Saved<NatalChartResult> | null>;
  putResult<T>(key: string, value: T, versions: Versions, profileId?: string): Promise<void>;
  getResult<T>(key: string): Promise<Saved<T> | null>;
  /** The most recently saved result whose key starts with `prefix`. */
  latestResult<T>(prefix: string): Promise<Saved<T> | null>;
  /** Every result whose key starts with `prefix`, most recently saved first. */
  listResults<T>(prefix: string): Promise<Saved<T>[]>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
}

const DEFAULT_PROFILE = 'default_profile_id';

/** The chart is just the result cached under this key. */
export function chartKey(profileId: string): string {
  return `chart:${profileId}`;
}

interface ProfileRow {
  id: string;
  name: string;
  dob: string;
  tob: string;
  place_name: string;
  latitude: number;
  longitude: number;
  elevation_m: number | null;
  timezone: string;
  utc_offset_minutes: number | null;
  created_at: string;
  sex: string | null;
}

interface ResultRow {
  json: string;
  versions: string;
  saved_at: string;
}

const PROFILE_COLUMNS =
  'id, name, dob, tob, place_name, latitude, longitude, elevation_m, timezone, utc_offset_minutes, created_at, sex';
const RESULT_COLUMNS = 'json, versions, saved_at';

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    sex: row.sex === 'male' || row.sex === 'female' ? row.sex : null,
    dob: row.dob,
    tob: row.tob,
    place: {
      name: row.place_name,
      latitude: row.latitude,
      longitude: row.longitude,
      elevationM: row.elevation_m,
      timezone: row.timezone,
    },
    utcOffsetMinutes: row.utc_offset_minutes,
    createdAt: row.created_at,
  };
}

function toSaved<T>(row: ResultRow | undefined): Saved<T> | null {
  if (!row) return null;
  return {
    value: JSON.parse(row.json) as T,
    versions: JSON.parse(row.versions) as Versions,
    savedAt: row.saved_at,
  };
}

/** Escapes the characters LIKE treats as wildcards. */
function literalPrefix(prefix: string): string {
  return `${prefix.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

export function createStore(db: Db): Store {
  async function writeResult(
    tx: Db,
    key: string,
    value: unknown,
    versions: Versions,
    profileId: string | null,
  ): Promise<void> {
    await tx.run(
      `INSERT OR REPLACE INTO results (key, profile_id, ${RESULT_COLUMNS}) VALUES (?, ?, ?, ?, ?)`,
      [key, profileId, JSON.stringify(value), JSON.stringify(versions), new Date().toISOString()],
    );
  }

  return {
    async listProfiles() {
      const rows = await db.all<ProfileRow>(
        `SELECT ${PROFILE_COLUMNS} FROM profiles ORDER BY created_at, id`,
      );
      return rows.map(toProfile);
    },

    async getProfile(id) {
      const [row] = await db.all<ProfileRow>(
        `SELECT ${PROFILE_COLUMNS} FROM profiles WHERE id = ?`,
        [id],
      );
      return row ? toProfile(row) : null;
    },

    async saveProfile(profile, chart, versions) {
      await db.transaction(async (tx) => {
        await tx.run(
          `INSERT OR REPLACE INTO profiles (${PROFILE_COLUMNS})
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            profile.id,
            profile.name,
            profile.dob,
            profile.tob,
            profile.place.name,
            profile.place.latitude,
            profile.place.longitude,
            profile.place.elevationM,
            profile.place.timezone,
            profile.utcOffsetMinutes,
            profile.createdAt,
            profile.sex,
          ],
        );
        // Birth details changed, so everything worked out from them is stale.
        await tx.run('DELETE FROM results WHERE profile_id = ?', [profile.id]);
        await writeResult(tx, chartKey(profile.id), chart, versions, profile.id);
        const [current] = await tx.all<{ value: string }>(
          'SELECT value FROM meta WHERE key = ?',
          [DEFAULT_PROFILE],
        );
        if (!current) {
          await tx.run('INSERT INTO meta (key, value) VALUES (?, ?)', [
            DEFAULT_PROFILE,
            profile.id,
          ]);
        }
      });
    },

    async setProfileSex(id, sex) {
      await db.run('UPDATE profiles SET sex = ? WHERE id = ?', [sex, id]);
    },

    async deleteProfile(id) {
      await db.transaction(async (tx) => {
        await tx.run('DELETE FROM results WHERE profile_id = ?', [id]);
        await tx.run('DELETE FROM profiles WHERE id = ?', [id]);
        const [current] = await tx.all<{ value: string }>(
          'SELECT value FROM meta WHERE key = ?',
          [DEFAULT_PROFILE],
        );
        if (current?.value !== id) return;
        const [next] = await tx.all<{ id: string }>(
          'SELECT id FROM profiles ORDER BY created_at, id LIMIT 1',
        );
        if (next) {
          await tx.run('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [
            DEFAULT_PROFILE,
            next.id,
          ]);
        } else {
          await tx.run('DELETE FROM meta WHERE key = ?', [DEFAULT_PROFILE]);
        }
      });
    },

    async getDefaultProfileId() {
      return this.getMeta(DEFAULT_PROFILE);
    },

    async setDefaultProfile(id) {
      await this.setMeta(DEFAULT_PROFILE, id);
    },

    async getChart(profileId) {
      return this.getResult<NatalChartResult>(chartKey(profileId));
    },

    async putResult(key, value, versions, profileId) {
      await writeResult(db, key, value, versions, profileId ?? null);
    },

    async getResult<T>(key: string) {
      const [row] = await db.all<ResultRow>(
        `SELECT ${RESULT_COLUMNS} FROM results WHERE key = ?`,
        [key],
      );
      return toSaved<T>(row);
    },

    async latestResult<T>(prefix: string) {
      const [first] = await this.listResults<T>(prefix);
      return first ?? null;
    },

    async listResults<T>(prefix: string) {
      const rows = await db.all<ResultRow>(
        `SELECT ${RESULT_COLUMNS} FROM results
         WHERE key LIKE ? ESCAPE '\\'
         ORDER BY saved_at DESC, rowid DESC`,
        [literalPrefix(prefix)],
      );
      // Every row came back from the query, so none of these can be null.
      return rows.map((row) => toSaved<T>(row) as Saved<T>);
    },

    async getMeta(key) {
      const [row] = await db.all<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
      return row ? row.value : null;
    },

    async setMeta(key, value) {
      await db.run('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
    },
  };
}
