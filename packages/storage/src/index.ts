import Database from '@tauri-apps/plugin-sql'
import { isTauri } from '@tauri-apps/api/core'
import type { StorageAdapter } from './adapter'
import { LocalStorageAdapter } from './local'
import { SqliteAdapter } from './sqlite/adapter'

export type { StorageAdapter } from './adapter'
export { LocalStorageAdapter, type KeyValueStore } from './local'
export { SqliteAdapter } from './sqlite/adapter'
export type { SqlDatabase } from './sqlite/database'

const DB_URL = 'sqlite:mediajack.db'

/** Opens and initializes the storage adapter for the current runtime. */
export async function openStorage(): Promise<StorageAdapter> {
  const adapter = isTauri() ? new SqliteAdapter(await Database.load(DB_URL)) : new LocalStorageAdapter()
  await adapter.initialize()
  return adapter
}
