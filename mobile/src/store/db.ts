/**
 * The little of SQLite the app needs. Two things implement it: `expoDb` on the
 * phone and `nodeDb` in the tests, so the tests run the real SQL.
 */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: unknown[]): Promise<void>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs `work` in one transaction; anything thrown rolls the whole lot back. */
  transaction(work: (tx: Db) => Promise<void>): Promise<void>;
}
