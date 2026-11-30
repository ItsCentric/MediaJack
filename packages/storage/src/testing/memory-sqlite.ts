import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { SqlDatabase } from '../sqlite/database'

const migrationsDir = new URL('../../migrations/', import.meta.url)

/** The migration files in the order the desktop app applies them (by file name). */
export function migrationFiles(): string[] {
  return readdirSync(migrationsDir).filter((name) => name.endsWith('.sql')).sort()
}

/**
 * An in-memory SQLite database behind the `SqlDatabase` interface the adapter uses,
 * with every migration applied. Test-only: it relies on Node's built-in `node:sqlite`.
 */
export function memorySqlite({ migrate = true } = {}): SqlDatabase & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:')
  if (migrate) for (const file of migrationFiles()) raw.exec(readFileSync(new URL(file, migrationsDir), 'utf8'))

  // The Tauri SQL plugin binds an array to `$1`, `$2`, …; node:sqlite takes them as named parameters.
  const named = (values: unknown[] = []) =>
    Object.fromEntries(values.map((value, index) => [`$${index + 1}`, value === undefined ? null : value])) as Record<string, string | number | null>

  return {
    raw,
    async execute(query, bindValues) {
      return raw.prepare(query).run(named(bindValues))
    },
    async select<T>(query: string, bindValues?: unknown[]) {
      return raw.prepare(query).all(named(bindValues)) as T
    },
  }
}
