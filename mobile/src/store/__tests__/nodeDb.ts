import type { Db } from '../db';

type Statement = { run(...params: unknown[]): unknown; all(...params: unknown[]): unknown[] };
type Database = { exec(sql: string): void; prepare(sql: string): Statement; close(): void };

/**
 * A `Db` over an in-memory SQLite database, for the tests. `getBuiltinModule`
 * reaches node:sqlite directly, past Jest's module resolver.
 */
export function nodeDb(): Db & { close(): void } {
  const sqlite = (
    process as unknown as {
      getBuiltinModule(name: string): { DatabaseSync: new (path: string) => Database };
    }
  ).getBuiltinModule('node:sqlite');
  const database = new sqlite.DatabaseSync(':memory:');
  return { ...facade(database), close: () => database.close() };
}

function facade(database: Database): Db {
  const self: Db = {
    async exec(sql) {
      database.exec(sql);
    },
    async run(sql, params = []) {
      database.prepare(sql).run(...params);
    },
    async all<T>(sql: string, params: unknown[] = []) {
      // node:sqlite hands back null-prototype rows; copy them to plain objects.
      return database.prepare(sql).all(...params).map((row) => ({ ...(row as object) })) as T[];
    },
    async transaction(work) {
      database.exec('BEGIN');
      try {
        await work(self);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return self;
}
