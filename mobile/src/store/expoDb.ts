import * as SQLite from 'expo-sqlite';
import type { Db } from './db';
import { migrate } from './migrations';

/**
 * The file lives in the default SQLite directory under the app's documents
 * folder, so the phone's own backup takes it with everything else (D25).
 */
export const DATABASE_NAME = 'grahaganita.db';

type Connection = Pick<
  SQLite.SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'withExclusiveTransactionAsync'
>;

/** Opens the database on the phone and brings its schema up to date. */
export async function openStoreDb(): Promise<Db> {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const db = wrap(database);
  await migrate(db);
  return db;
}

function wrap(connection: Connection): Db {
  return {
    async exec(sql) {
      await connection.execAsync(sql);
    },
    async run(sql, params = []) {
      await connection.runAsync(sql, params as SQLite.SQLiteBindValue[]);
    },
    async all<T>(sql: string, params: unknown[] = []) {
      return connection.getAllAsync<T>(sql, params as SQLite.SQLiteBindValue[]);
    },
    async transaction(work) {
      // Exclusive, so a half-written profile is never visible or left behind.
      await connection.withExclusiveTransactionAsync(async (txn) => {
        await work(wrap(txn));
      });
    },
  };
}
