import type { Db } from './db';

export const SCHEMA_VERSION = 2;

/**
 * Version 1. Place fields are flattened into `profiles`; everything the server
 * worked out lives in `results`, keyed by a string the caller builds, with the
 * version keys it was calculated under.
 */
const VERSION_1 = [
  `CREATE TABLE IF NOT EXISTS profiles (
     id                 TEXT PRIMARY KEY,
     name               TEXT NOT NULL,
     dob                TEXT NOT NULL,
     tob                TEXT NOT NULL,
     place_name         TEXT NOT NULL,
     latitude           REAL NOT NULL,
     longitude          REAL NOT NULL,
     elevation_m        REAL,
     timezone           TEXT NOT NULL,
     utc_offset_minutes INTEGER,
     created_at         TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS results (
     key        TEXT PRIMARY KEY,
     profile_id TEXT,
     json       TEXT NOT NULL,
     versions   TEXT NOT NULL,
     saved_at   TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS results_by_profile ON results (profile_id)`,
  `CREATE TABLE IF NOT EXISTS meta (
     key   TEXT PRIMARY KEY,
     value TEXT NOT NULL
   )`,
];

/** Brings the database up to `SCHEMA_VERSION`. Running it again does nothing. */
/** Version 2: a profile's sex, for the pictures. Old profiles keep a null. */
const VERSION_2 = [`ALTER TABLE profiles ADD COLUMN sex TEXT`];

export async function migrate(db: Db): Promise<void> {
  const [row] = await db.all<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;
  if (version < 1) for (const statement of VERSION_1) await db.exec(statement);
  if (version < 2) for (const statement of VERSION_2) await db.exec(statement);
  await db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}
