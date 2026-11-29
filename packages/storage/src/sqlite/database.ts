/**
 * The subset of `@tauri-apps/plugin-sql`'s `Database` the SQLite adapter uses.
 * Keeping it structural lets tests or another runtime supply their own driver.
 */
export interface SqlDatabase {
  execute(query: string, bindValues?: unknown[]): Promise<unknown>
  select<T>(query: string, bindValues?: unknown[]): Promise<T>
}
