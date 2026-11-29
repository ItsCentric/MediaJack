import { builtInStatuses, newId, type MediaType } from '@mediajack/core'
import type { SqlDatabase } from './database'

const mediaTypeRows: { id: MediaType; name: string; episodes: number; sessions: number; location: number }[] = [
  { id: 'game', name: 'Games', episodes: 0, sessions: 1, location: 0 },
  { id: 'show', name: 'Shows', episodes: 1, sessions: 0, location: 0 },
  { id: 'movie', name: 'Movies', episodes: 0, sessions: 0, location: 1 },
]

/** Idempotently seeds media types, built-in statuses, platforms, stores and the device id. */
export async function ensureBaseData(db: SqlDatabase): Promise<void> {
  const timestamp = Date.now()
  for (const media of mediaTypeRows) {
    await db.execute(
      'INSERT OR IGNORE INTO media_type (id, name, has_episodes, has_sessions, has_location) VALUES ($1, $2, $3, $4, $5)',
      [media.id, media.name, media.episodes, media.sessions, media.location],
    )
  }

  await db.execute(
    "INSERT OR IGNORE INTO meta (key, value) VALUES ('device_id', $1)",
    [newId()],
  )

  for (const [mediaType, statuses] of Object.entries(builtInStatuses)) {
    for (const [sortOrder, status] of statuses.entries()) {
      const current = await db.select<{ id: string }[]>(
        'SELECT id FROM status WHERE media_type = $1 AND name = $2 AND deleted_at IS NULL LIMIT 1',
        [mediaType, status.name],
      )
      if (current[0]) continue
      await db.execute(
        'INSERT OR IGNORE INTO status (id, media_type, name, base_type, scope, sort_order, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)',
        [
          newId(),
          mediaType,
          status.name,
          status.base,
          status.base === 'wishlist' || status.base === 'planned' ? 'item' : 'run',
          sortOrder,
          1,
          timestamp,
        ],
      )
    }
  }

  const platforms = [
    ['PC', 'pc'],
    ['PS5', 'console'],
    ['Switch', 'handheld'],
  ]
  for (const [name, kind] of platforms) {
    const existing = await db.select<{ id: string }[]>(
      'SELECT id FROM platform WHERE name = $1 AND deleted_at IS NULL LIMIT 1',
      [name],
    )
    if (existing[0]) continue
    await db.execute(
      'INSERT INTO platform (id, name, kind, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, 1, $4, $4)',
      [newId(), name, kind, timestamp],
    )
  }

  const stores = [
    ['Steam', 'storefront'],
    ['PlayStation Store', 'storefront'],
    ['Nintendo eShop', 'storefront'],
    ['Apple TV+', 'streaming'],
    ['Crunchyroll', 'streaming'],
    ['Hulu', 'streaming'],
    ['Blu-ray', 'physical'],
  ]
  for (const [name, kind] of stores) {
    const existing = await db.select<{ id: string }[]>(
      'SELECT id FROM store WHERE name = $1 AND deleted_at IS NULL LIMIT 1',
      [name],
    )
    if (existing[0]) continue
    await db.execute(
      'INSERT INTO store (id, name, kind, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, 1, $4, $4)',
      [newId(), name, kind, timestamp],
    )
  }
}
