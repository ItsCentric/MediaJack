import { newId, statusLabel, type MediaItem, type NewItem, type Ownership, type StatusBase } from '@mediajack/core'
import type { ChangeLog } from './change-log'
import type { SqlDatabase } from './database'

interface LookupRow {
  id: string
}

interface StatusRow extends LookupRow {
  name: string
  base_type: StatusBase
  scope: 'item' | 'run'
}

export interface ItemRow {
  id: string
  mediaType: MediaItem['mediaType']
  title: string
  releaseDate: string | null
  rating: number | null
  statusName: string
  statusBase: StatusBase
  finishedOn: string | null
  progress: number
  total: number | null
  platform: string | null
  ownership: Ownership | null
  store: string | null
  timeHours: number | null
  location: MediaItem['location'] | null
  franchise: string | null
  summary: string | null
}

async function statusFor(
  db: SqlDatabase,
  mediaType: MediaItem['mediaType'],
  name: string,
): Promise<StatusRow | undefined> {
  const rows = await db.select<StatusRow[]>(
    'SELECT id, name, base_type, scope FROM status WHERE media_type = $1 AND name = $2 AND deleted_at IS NULL LIMIT 1',
    [mediaType, name],
  )
  return rows[0]
}

async function ensureNamedLookup(
  db: SqlDatabase,
  table: 'platform' | 'store',
  name: string | undefined,
  kind: string,
): Promise<string | null> {
  if (!name) return null
  const existing = await db.select<LookupRow[]>(
    `SELECT id FROM ${table} WHERE name = $1 AND deleted_at IS NULL LIMIT 1`,
    [name],
  )
  if (existing[0]) return existing[0].id

  const id = newId()
  const timestamp = Date.now()
  if (table === 'platform') {
    await db.execute(
      'INSERT INTO platform (id, name, kind, created_at, updated_at) VALUES ($1, $2, $3, $4, $4)',
      [id, name, kind, timestamp],
    )
  } else {
    await db.execute(
      'INSERT INTO store (id, name, kind, created_at, updated_at) VALUES ($1, $2, $3, $4, $4)',
      [id, name, kind, timestamp],
    )
  }
  return id
}

/** Writes an item with its copy, run and episode progress. Returns the new item id. */
export async function insertItem(db: SqlDatabase, log: ChangeLog, item: NewItem): Promise<string> {
  const timestamp = Date.now()
  const itemId = newId()
  const status = await statusFor(db, item.mediaType, item.statusName)
  if (!status) throw new Error(`Unknown status "${item.statusName}" for ${item.mediaType}`)

  let franchiseId: string | null = null
  if (item.franchise) {
    const franchises = await db.select<LookupRow[]>(
      'SELECT id FROM franchise WHERE name = $1 AND deleted_at IS NULL LIMIT 1',
      [item.franchise],
    )
    franchiseId = franchises[0]?.id ?? newId()
    if (!franchises[0]) {
      await db.execute(
        'INSERT INTO franchise (id, name, created_at, updated_at) VALUES ($1, $2, $3, $3)',
        [franchiseId, item.franchise, timestamp],
      )
      await log.record('franchise', franchiseId, {
        id: franchiseId,
        name: item.franchise,
        created_at: timestamp,
        updated_at: timestamp,
      })
    }
  }

  await db.execute(
    'INSERT INTO item (id, media_type, title, release_date, summary, franchise_id, manual_status_id, rating, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)',
    [
      itemId,
      item.mediaType,
      item.title,
      item.year ? String(item.year) : null,
      item.summary ?? null,
      franchiseId,
      status.scope === 'item' ? status.id : null,
      item.rating ?? null,
      timestamp,
    ],
  )
  await log.record('item', itemId, {
    id: itemId,
    media_type: item.mediaType,
    title: item.title,
    release_date: item.year ? String(item.year) : null,
    manual_status_id: status.scope === 'item' ? status.id : null,
    rating: item.rating ?? null,
    created_at: timestamp,
    updated_at: timestamp,
  })

  let copyId: string | null = null
  if (item.ownership) {
    copyId = newId()
    const platformId = await ensureNamedLookup(db, 'platform', item.platform, 'other')
    const storeId = await ensureNamedLookup(db, 'store', item.store, 'other')
    await db.execute(
      'INSERT INTO copy (id, item_id, ownership, platform_id, store_id, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $6)',
      [copyId, itemId, item.ownership, platformId, storeId, timestamp],
    )
    await log.record('copy', copyId, {
      id: copyId,
      item_id: itemId,
      ownership: item.ownership,
      platform_id: platformId,
      store_id: storeId,
      created_at: timestamp,
      updated_at: timestamp,
    })
  }

  if (status.scope === 'run') {
    const runId = newId()
    const platformId = await ensureNamedLookup(db, 'platform', item.platform, 'other')
    const storeId = await ensureNamedLookup(db, 'store', item.store, 'other')
    await db.execute(
      'INSERT INTO run (id, item_id, copy_id, status_id, platform_id, launcher_id, started_on, finished_on, time_offset_seconds, watched_where, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)',
      [
        runId,
        itemId,
        copyId,
        status.id,
        platformId,
        storeId,
        item.startedOn ?? null,
        item.statusBase === 'finished' ? new Date().toISOString().slice(0, 10) : null,
        Math.round((item.timeHours ?? 0) * 3600),
        item.location ?? null,
        timestamp,
      ],
    )
    await log.record('run', runId, {
      id: runId,
      item_id: itemId,
      copy_id: copyId,
      status_id: status.id,
      platform_id: platformId,
      launcher_id: storeId,
      started_on: item.startedOn ?? null,
      finished_on: item.statusBase === 'finished' ? new Date().toISOString().slice(0, 10) : null,
      time_offset_seconds: Math.round((item.timeHours ?? 0) * 3600),
      watched_where: item.location ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    })

    if (item.mediaType === 'show' && item.total) {
      const seasonId = newId()
      await db.execute('INSERT INTO season (id, item_id, number, episode_count) VALUES ($1, $2, 1, $3)', [
        seasonId,
        itemId,
        item.total,
      ])
      await log.record('season', seasonId, {
        id: seasonId,
        item_id: itemId,
        number: 1,
        episode_count: item.total,
      })
      for (let episode = 1; episode <= Math.min(item.progress ?? 0, item.total); episode += 1) {
        const episodeId = newId()
        await db.execute(
          'INSERT INTO episode_watch (id, run_id, season_number, episode_number, watched_at, created_at, updated_at) VALUES ($1, $2, 1, $3, $4, $4, $4)',
          [episodeId, runId, episode, timestamp],
        )
        await log.record('episode_watch', episodeId, {
          id: episodeId,
          run_id: runId,
          season_number: 1,
          episode_number: episode,
          watched_at: timestamp,
          created_at: timestamp,
          updated_at: timestamp,
        })
      }
    }
  }
  return itemId
}

export const ITEM_SELECT = `
  SELECT
    i.id,
    i.media_type AS mediaType,
    i.title,
    i.release_date AS releaseDate,
    i.rating,
    (SELECT MAX(r.finished_on)
     FROM run r JOIN status s ON s.id = r.status_id
     WHERE r.item_id = i.id AND r.deleted_at IS NULL AND s.base_type = 'finished') AS finishedOn,
    COALESCE(
      override.name,
      (SELECT s.name
       FROM run r JOIN status s ON s.id = r.status_id
       WHERE r.item_id = i.id AND r.deleted_at IS NULL AND s.deleted_at IS NULL
       ORDER BY CASE s.base_type
         WHEN 'active' THEN 1 WHEN 'paused' THEN 2
         WHEN 'finished' THEN 3 WHEN 'stopped' THEN 4 ELSE 5 END,
         r.updated_at DESC LIMIT 1),
      manual.name
    ) AS statusName,
    COALESCE(
      override.base_type,
      (SELECT s.base_type
       FROM run r JOIN status s ON s.id = r.status_id
       WHERE r.item_id = i.id AND r.deleted_at IS NULL AND s.deleted_at IS NULL
       ORDER BY CASE s.base_type
         WHEN 'active' THEN 1 WHEN 'paused' THEN 2
         WHEN 'finished' THEN 3 WHEN 'stopped' THEN 4 ELSE 5 END,
         r.updated_at DESC LIMIT 1),
      manual.base_type,
      'planned'
    ) AS statusBase,
    COALESCE((SELECT COUNT(*)
      FROM episode_watch ew JOIN run r ON r.id = ew.run_id
      WHERE r.item_id = i.id AND r.deleted_at IS NULL AND ew.deleted_at IS NULL), 0) AS progress,
    (SELECT SUM(se.episode_count) FROM season se WHERE se.item_id = i.id) AS total,
    COALESCE(
      (SELECT p.name FROM run r LEFT JOIN platform p ON p.id = r.platform_id
       WHERE r.item_id = i.id AND r.deleted_at IS NULL AND p.deleted_at IS NULL
       ORDER BY r.updated_at DESC LIMIT 1),
      (SELECT p.name FROM copy c LEFT JOIN platform p ON p.id = c.platform_id
       WHERE c.item_id = i.id AND c.deleted_at IS NULL AND p.deleted_at IS NULL LIMIT 1)
    ) AS platform,
    (SELECT c.ownership FROM copy c
     WHERE c.item_id = i.id AND c.deleted_at IS NULL ORDER BY c.updated_at DESC LIMIT 1) AS ownership,
    COALESCE(
      (SELECT st.name FROM run r LEFT JOIN store st ON st.id = r.launcher_id
       WHERE r.item_id = i.id AND r.deleted_at IS NULL AND st.deleted_at IS NULL
       ORDER BY r.updated_at DESC LIMIT 1),
      (SELECT st.name FROM copy c LEFT JOIN store st ON st.id = c.store_id
       WHERE c.item_id = i.id AND c.deleted_at IS NULL AND st.deleted_at IS NULL LIMIT 1)
    ) AS store,
    (SELECT ROUND((COALESCE(SUM(se.duration_seconds), 0) + r.time_offset_seconds) / 3600.0)
     FROM run r LEFT JOIN session se ON se.run_id = r.id AND se.deleted_at IS NULL
     WHERE r.item_id = i.id AND r.deleted_at IS NULL
     GROUP BY r.id ORDER BY r.updated_at DESC LIMIT 1) AS timeHours,
    (SELECT r.watched_where FROM run r
     WHERE r.item_id = i.id AND r.deleted_at IS NULL
     ORDER BY r.updated_at DESC LIMIT 1) AS location,
    f.name AS franchise,
    i.summary
  FROM item i
  LEFT JOIN status manual ON manual.id = i.manual_status_id
  LEFT JOIN status override ON override.id = i.status_override_id
  LEFT JOIN franchise f ON f.id = i.franchise_id AND f.deleted_at IS NULL
  WHERE i.deleted_at IS NULL
`

export function fromItemRow(row: ItemRow): MediaItem {
  return {
    id: row.id,
    mediaType: row.mediaType,
    title: row.title,
    year: row.releaseDate ? Number(row.releaseDate.slice(0, 4)) : undefined,
    statusName: statusLabel(row.mediaType, row.statusBase, row.statusName ?? 'Backlog'),
    statusBase: row.statusBase ?? 'planned',
    rating: row.rating ?? undefined,
    finishedOn: row.finishedOn ?? undefined,
    progress: row.progress || undefined,
    total: row.total ?? undefined,
    platform: row.platform ?? undefined,
    ownership: row.ownership ?? undefined,
    store: row.store ?? undefined,
    timeHours: row.timeHours ?? undefined,
    location: row.location ?? undefined,
    franchise: row.franchise ?? undefined,
    summary: row.summary ?? undefined,
  }
}
