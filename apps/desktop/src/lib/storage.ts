import Database from '@tauri-apps/plugin-sql'
import { isTauri } from '@tauri-apps/api/core'
import { makeInitialItems, sampleLibrary } from './catalog'
import {
  newId,
  type CustomStatus,
  type MediaItem,
  type MediaList,
  type MediaType,
  type NewItem,
  type Ownership,
  type StatusBase,
} from './domain'

const DB_URL = 'sqlite:mediajack.db'
const ITEM_KEY = 'mediajack.items.v1'
const LIST_KEY = 'mediajack.lists.v1'
const TRASH_KEY = 'mediajack.trash.v1'
const CUSTOM_STATUS_KEY = 'mediajack.custom-statuses.v1'
const mediaTypes: { id: MediaType; name: string; episodes: number; sessions: number; location: number }[] = [
  { id: 'game', name: 'Games', episodes: 0, sessions: 1, location: 0 },
  { id: 'show', name: 'Shows', episodes: 1, sessions: 0, location: 0 },
  { id: 'movie', name: 'Movies', episodes: 0, sessions: 0, location: 1 },
]

interface ItemRow {
  id: string
  mediaType: MediaItem['mediaType']
  title: string
  releaseDate: string | null
  rating: number | null
  statusName: string
  statusBase: StatusBase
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

interface LookupRow {
  id: string
}

interface StatusRow extends LookupRow {
  name: string
  base_type: StatusBase
  scope: 'item' | 'run'
}

interface ListRow {
  id: string
  name: string
}

let database: Promise<Database> | undefined
let localItems: MediaItem[] | undefined
let localLists: MediaList[] | undefined
let localStatuses: CustomStatus[] | undefined
let changeCounter = 0

function getDatabase(): Promise<Database> {
  database ??= Database.load(DB_URL)
  return database
}

function readLocalItems(): MediaItem[] {
  if (localItems) return localItems
  const stored = localStorage.getItem(ITEM_KEY)
  if (stored) {
    localItems = JSON.parse(stored) as MediaItem[]
  } else {
    localItems = makeInitialItems()
    writeLocalItems()
  }
  return localItems
}

function writeLocalItems(): void {
  localStorage.setItem(ITEM_KEY, JSON.stringify(localItems ?? []))
}

function readLocalLists(): MediaList[] {
  if (localLists) return localLists
  const stored = localStorage.getItem(LIST_KEY)
  localLists = stored
    ? (JSON.parse(stored) as MediaList[])
    : [{ id: 'comfort-picks', name: 'Comfort picks', itemIds: [] }]
  if (!stored) writeLocalLists()
  return localLists
}

function writeLocalLists(): void {
  localStorage.setItem(LIST_KEY, JSON.stringify(localLists ?? []))
}

function readLocalStatuses(): CustomStatus[] {
  if (localStatuses) return localStatuses
  const stored = localStorage.getItem(CUSTOM_STATUS_KEY)
  localStatuses = stored
    ? (JSON.parse(stored) as CustomStatus[])
    : [
        { id: 'sample-rewatch-show', name: 'Rewatching', mediaType: 'show', baseType: 'active' },
        { id: 'sample-rewatch-movie', name: 'Rewatching', mediaType: 'movie', baseType: 'active' },
        { id: 'sample-replay-game', name: 'Replaying', mediaType: 'game', baseType: 'active' },
      ]
  if (!stored) writeLocalStatuses()
  return localStatuses
}

function writeLocalStatuses(): void {
  localStorage.setItem(CUSTOM_STATUS_KEY, JSON.stringify(localStatuses ?? []))
}

function writeLocalTrash(items: MediaItem[]): void {
  localStorage.setItem(TRASH_KEY, JSON.stringify(items))
}

function now(): number {
  return Date.now()
}

async function logFields(
  db: Database,
  table: string,
  rowId: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const device = await db.select<{ value: string }[]>(
    "SELECT value FROM meta WHERE key = 'device_id' LIMIT 1",
  )
  const deviceId = device[0]?.value
  if (!deviceId) return

  for (const [field, value] of Object.entries(fields)) {
    const hlc = `${String(now()).padStart(13, '0')}-${String(changeCounter++).padStart(4, '0')}-${deviceId}`
    await db.execute(
      'INSERT INTO change_log (id, device_id, hlc, table_name, row_id, field, value_json) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [newId(), deviceId, hlc, table, rowId, field, JSON.stringify(value ?? null)],
    )
  }
}

async function ensureBaseData(db: Database): Promise<void> {
  const timestamp = now()
  for (const media of mediaTypes) {
    await db.execute(
      'INSERT OR IGNORE INTO media_type (id, name, has_episodes, has_sessions, has_location) VALUES ($1, $2, $3, $4, $5)',
      [media.id, media.name, media.episodes, media.sessions, media.location],
    )
  }

  await db.execute(
    "INSERT OR IGNORE INTO meta (key, value) VALUES ('device_id', $1)",
    [newId()],
  )

  const statusNames: Record<string, { name: string; base: StatusBase; scope: 'item' | 'run' }[]> = {
    game: [
      { name: 'Wishlist', base: 'wishlist', scope: 'item' },
      { name: 'Backlog', base: 'planned', scope: 'item' },
      { name: 'Playing', base: 'active', scope: 'run' },
      { name: 'On hold', base: 'paused', scope: 'run' },
      { name: 'Stopped', base: 'stopped', scope: 'run' },
      { name: 'Completed', base: 'finished', scope: 'run' },
      { name: 'Replaying', base: 'active', scope: 'run' },
    ],
    show: [
      { name: 'Wishlist', base: 'wishlist', scope: 'item' },
      { name: 'Backlog', base: 'planned', scope: 'item' },
      { name: 'Watching', base: 'active', scope: 'run' },
      { name: 'On hold', base: 'paused', scope: 'run' },
      { name: 'Stopped', base: 'stopped', scope: 'run' },
      { name: 'Watched', base: 'finished', scope: 'run' },
      { name: 'Rewatching', base: 'active', scope: 'run' },
    ],
    movie: [
      { name: 'Wishlist', base: 'wishlist', scope: 'item' },
      { name: 'Backlog', base: 'planned', scope: 'item' },
      { name: 'Watching', base: 'active', scope: 'run' },
      { name: 'On hold', base: 'paused', scope: 'run' },
      { name: 'Stopped', base: 'stopped', scope: 'run' },
      { name: 'Watched', base: 'finished', scope: 'run' },
      { name: 'Rewatching', base: 'active', scope: 'run' },
    ],
  }

  for (const [mediaType, statuses] of Object.entries(statusNames)) {
    for (const [sortOrder, status] of statuses.entries()) {
      const current = await db.select<{ id: string }[]>(
        'SELECT id FROM status WHERE media_type = $1 AND name = $2 LIMIT 1',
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
          status.scope,
          sortOrder,
          status.name !== 'Rewatching' && status.name !== 'Replaying' ? 1 : 0,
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
    await db.execute(
      'INSERT OR IGNORE INTO platform (id, name, kind, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, 1, $4, $4)',
      [name.toLowerCase(), name, kind, timestamp],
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
    await db.execute(
      'INSERT OR IGNORE INTO store (id, name, kind, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, 1, $4, $4)',
      [name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-'), name, kind, timestamp],
    )
  }

  await db.execute(
    'INSERT OR IGNORE INTO list (id, name, created_at, updated_at) VALUES ($1, $2, $3, $3)',
    ['c0ffee00-0000-4000-8000-000000000001', 'Comfort picks', timestamp],
  )
}

async function statusFor(
  db: Database,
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
  db: Database,
  table: 'platform' | 'store',
  name: string | undefined,
  kind: string,
): Promise<string | null> {
  if (!name) return null
  const existing = await db.select<LookupRow[]>(`SELECT id FROM ${table} WHERE name = $1 LIMIT 1`, [name])
  if (existing[0]) return existing[0].id

  const id = newId()
  const timestamp = now()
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

async function insertDatabaseItem(db: Database, item: NewItem, trackChanges = true): Promise<void> {
  const timestamp = now()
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
      if (trackChanges) {
        await logFields(db, 'franchise', franchiseId, {
          id: franchiseId,
          name: item.franchise,
          created_at: timestamp,
          updated_at: timestamp,
        })
      }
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
  if (trackChanges) {
    await logFields(db, 'item', itemId, {
      id: itemId,
      media_type: item.mediaType,
      title: item.title,
      release_date: item.year ? String(item.year) : null,
      manual_status_id: status.scope === 'item' ? status.id : null,
      rating: item.rating ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    })
  }

  let copyId: string | null = null
  if (item.ownership) {
    copyId = newId()
    const platformId = await ensureNamedLookup(db, 'platform', item.platform, 'other')
    const storeId = await ensureNamedLookup(db, 'store', item.store, 'other')
    await db.execute(
      'INSERT INTO copy (id, item_id, ownership, platform_id, store_id, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $6)',
      [copyId, itemId, item.ownership, platformId, storeId, timestamp],
    )
    if (trackChanges) {
      await logFields(db, 'copy', copyId, {
        id: copyId,
        item_id: itemId,
        ownership: item.ownership,
        platform_id: platformId,
        store_id: storeId,
        created_at: timestamp,
        updated_at: timestamp,
      })
    }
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
    if (trackChanges) {
      await logFields(db, 'run', runId, {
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
    }

    if (item.mediaType === 'show' && item.total) {
      const seasonId = newId()
      await db.execute('INSERT INTO season (id, item_id, number, episode_count) VALUES ($1, $2, 1, $3)', [
        seasonId,
        itemId,
        item.total,
      ])
      if (trackChanges) {
        await logFields(db, 'season', seasonId, {
          id: seasonId,
          item_id: itemId,
          number: 1,
          episode_count: item.total,
        })
      }
      for (let episode = 1; episode <= Math.min(item.progress ?? 0, item.total); episode += 1) {
        const episodeId = newId()
        await db.execute(
          'INSERT INTO episode_watch (id, run_id, season_number, episode_number, watched_at, created_at, updated_at) VALUES ($1, $2, 1, $3, $4, $4, $4)',
          [episodeId, runId, episode, timestamp],
        )
        if (trackChanges) {
          await logFields(db, 'episode_watch', episodeId, {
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
  }
}

const ITEM_SELECT = `
  SELECT
    i.id,
    i.media_type AS mediaType,
    i.title,
    i.release_date AS releaseDate,
    i.rating,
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

function fromItemRow(row: ItemRow): MediaItem {
  return {
    id: row.id,
    mediaType: row.mediaType,
    title: row.title,
    year: row.releaseDate ? Number(row.releaseDate.slice(0, 4)) : undefined,
    statusName: row.statusName ?? 'Backlog',
    statusBase: row.statusBase ?? 'planned',
    rating: row.rating ?? undefined,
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

export async function initializeStorage(): Promise<void> {
  if (!isTauri()) {
    readLocalItems()
    readLocalLists()
    return
  }

  const db = await getDatabase()
  await db.execute('PRAGMA foreign_keys = ON')
  await ensureBaseData(db)
  const existing = await db.select<{ count: number }[]>('SELECT COUNT(*) AS count FROM item')
  if (existing[0]?.count === 0) {
    for (const item of [...sampleLibrary].reverse()) await insertDatabaseItem(db, item, false)
  }
}

export async function listItems(): Promise<MediaItem[]> {
  if (!isTauri()) return [...readLocalItems()]
  const db = await getDatabase()
  const rows = await db.select<ItemRow[]>(`${ITEM_SELECT} ORDER BY i.updated_at DESC, i.title COLLATE NOCASE`)
  return rows.map(fromItemRow)
}

export async function addItem(item: NewItem): Promise<MediaItem> {
  if (!isTauri()) {
    const saved: MediaItem = { ...item, id: newId() }
    localItems = [saved, ...readLocalItems()]
    writeLocalItems()
    return saved
  }
  const db = await getDatabase()
  await insertDatabaseItem(db, item)
  const saved = await db.select<ItemRow[]>(`${ITEM_SELECT} AND i.title = $1 ORDER BY i.created_at DESC LIMIT 1`, [item.title])
  if (!saved[0]) throw new Error(`The item "${item.title}" was saved but could not be loaded`)
  return fromItemRow(saved[0])
}

export async function softDeleteItem(id: string): Promise<void> {
  if (!isTauri()) {
    const allItems = readLocalItems()
    const removed = allItems.find((item) => item.id === id)
    localItems = allItems.filter((item) => item.id !== id)
    if (removed) {
      const previousTrash = JSON.parse(localStorage.getItem(TRASH_KEY) ?? '[]') as MediaItem[]
      writeLocalTrash([...previousTrash, removed])
    }
    writeLocalItems()
    return
  }
  const db = await getDatabase()
  const timestamp = now()
  await db.execute('UPDATE item SET deleted_at = $1, updated_at = $1 WHERE id = $2', [timestamp, id])
  await logFields(db, 'item', id, { deleted_at: timestamp, updated_at: timestamp })
}

export async function listLists(): Promise<MediaList[]> {
  if (!isTauri()) return [...readLocalLists()]
  const db = await getDatabase()
  const rows = await db.select<ListRow[]>(
    'SELECT id, name FROM list WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE',
  )
  const lists: MediaList[] = []
  for (const row of rows) {
    const items = await db.select<{ item_id: string }[]>(
      'SELECT item_id FROM list_item WHERE list_id = $1 AND deleted_at IS NULL ORDER BY position',
      [row.id],
    )
    lists.push({ id: row.id, name: row.name, itemIds: items.map((item) => item.item_id) })
  }
  return lists
}

export async function listCustomStatuses(): Promise<CustomStatus[]> {
  if (!isTauri()) return [...readLocalStatuses()]
  const db = await getDatabase()
  return db.select<CustomStatus[]>(
    'SELECT id, name, media_type AS mediaType, base_type AS baseType FROM status WHERE is_builtin = 0 AND deleted_at IS NULL ORDER BY sort_order, name COLLATE NOCASE',
  )
}

export async function createCustomStatus(
  name: string,
  baseType: StatusBase,
  mediaType: MediaType | 'all',
): Promise<CustomStatus[]> {
  const types = mediaType === 'all' ? mediaTypes.map((media) => media.id) : [mediaType]
  if (!isTauri()) {
    const statuses = readLocalStatuses()
    const duplicate = statuses.find(
      (status) =>
        types.includes(status.mediaType) && status.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )
    if (duplicate) throw new Error(`“${name}” already exists for ${mediaTypes.find((media) => media.id === duplicate.mediaType)?.name.toLowerCase()}.`)
    const created = types.map((type) => ({ id: newId(), name, mediaType: type, baseType }))
    localStatuses = [...statuses, ...created]
    writeLocalStatuses()
    return created
  }

  const db = await getDatabase()
  const created: CustomStatus[] = []
  for (const type of types) {
    const existing = await db.select<{ name: string }[]>(
      'SELECT name FROM status WHERE media_type = $1 AND LOWER(name) = LOWER($2) AND deleted_at IS NULL LIMIT 1',
      [type, name],
    )
    if (existing[0]) {
      throw new Error(`“${name}” already exists for ${mediaTypes.find((media) => media.id === type)?.name.toLowerCase()}.`)
    }
  }

  const scope = baseType === 'wishlist' || baseType === 'planned' ? 'item' : 'run'
  for (const type of types) {
    const id = newId()
    const timestamp = now()
    const order = await db.select<{ next_order: number }[]>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM status WHERE media_type = $1',
      [type],
    )
    await db.execute(
      'INSERT INTO status (id, media_type, name, base_type, scope, sort_order, is_builtin, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $7)',
      [id, type, name, baseType, scope, order[0]?.next_order ?? 1, timestamp],
    )
    await logFields(db, 'status', id, {
      id,
      media_type: type,
      name,
      base_type: baseType,
      scope,
      sort_order: order[0]?.next_order ?? 1,
      is_builtin: 0,
      created_at: timestamp,
      updated_at: timestamp,
    })
    created.push({ id, name, mediaType: type, baseType })
  }
  return created
}

export async function createList(name: string): Promise<MediaList> {
  const list: MediaList = { id: newId(), name, itemIds: [] }
  if (!isTauri()) {
    localLists = [...readLocalLists(), list]
    writeLocalLists()
    return list
  }
  const db = await getDatabase()
  const timestamp = now()
  await db.execute(
    'INSERT INTO list (id, name, created_at, updated_at) VALUES ($1, $2, $3, $3)',
    [list.id, list.name, timestamp],
  )
  await logFields(db, 'list', list.id, { id: list.id, name, created_at: timestamp, updated_at: timestamp })
  return list
}

export async function addItemToList(listId: string, itemId: string): Promise<void> {
  if (!isTauri()) {
    localLists = readLocalLists().map((list) =>
      list.id === listId && !list.itemIds.includes(itemId)
        ? { ...list, itemIds: [...list.itemIds, itemId] }
        : list,
    )
    writeLocalLists()
    return
  }
  const db = await getDatabase()
  const existing = await db.select<{ count: number }[]>(
    'SELECT COUNT(*) AS count FROM list_item WHERE list_id = $1 AND item_id = $2 AND deleted_at IS NULL',
    [listId, itemId],
  )
  if (existing[0]?.count) return
  const timestamp = now()
  await db.execute(
    'INSERT OR IGNORE INTO list_item (list_id, item_id, position, updated_at) VALUES ($1, $2, COALESCE((SELECT MAX(position) + 1 FROM list_item WHERE list_id = $1), 0), $3)',
    [listId, itemId, timestamp],
  )
  await logFields(db, 'list_item', `${listId}:${itemId}`, {
    list_id: listId,
    item_id: itemId,
    updated_at: timestamp,
    deleted_at: null,
  })
}
