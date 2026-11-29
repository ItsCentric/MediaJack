import { newId, type MediaItem, type MediaList, type NewItem } from '@mediajack/core'
import type { StorageAdapter } from '../adapter'
import { ChangeLog } from './change-log'
import type { SqlDatabase } from './database'
import { ITEM_SELECT, fromItemRow, insertItem, type ItemRow } from './items'
import { ensureBaseData } from './seed'

/** Desktop storage backed by the SQLite schema in `migrations/`. */
export class SqliteAdapter implements StorageAdapter {
  readonly kind = 'sqlite'
  private readonly log: ChangeLog

  constructor(private readonly db: SqlDatabase) {
    this.log = new ChangeLog(db)
  }

  async initialize(): Promise<void> {
    await this.db.execute('PRAGMA foreign_keys = ON')
    await ensureBaseData(this.db)
  }

  async listItems(): Promise<MediaItem[]> {
    const rows = await this.db.select<ItemRow[]>(`${ITEM_SELECT} ORDER BY i.updated_at DESC, i.title COLLATE NOCASE`)
    return rows.map(fromItemRow)
  }

  async addItem(item: NewItem): Promise<MediaItem> {
    const id = await insertItem(this.db, this.log, item)
    const saved = await this.db.select<ItemRow[]>(`${ITEM_SELECT} AND i.id = $1`, [id])
    if (!saved[0]) throw new Error(`The item "${item.title}" was saved but could not be loaded`)
    return fromItemRow(saved[0])
  }

  async softDeleteItem(id: string): Promise<void> {
    const timestamp = Date.now()
    await this.db.execute('UPDATE item SET deleted_at = $1, updated_at = $1 WHERE id = $2', [timestamp, id])
    await this.log.record('item', id, { deleted_at: timestamp, updated_at: timestamp })
  }

  async listLists(): Promise<MediaList[]> {
    const rows = await this.db.select<{ id: string; name: string; itemId: string | null }[]>(
      `SELECT l.id, l.name, li.item_id AS itemId
       FROM list l
       LEFT JOIN list_item li ON li.list_id = l.id AND li.deleted_at IS NULL
       WHERE l.deleted_at IS NULL
       ORDER BY l.name COLLATE NOCASE, l.id, li.position`,
    )
    const lists = new Map<string, MediaList>()
    for (const row of rows) {
      let list = lists.get(row.id)
      if (!list) lists.set(row.id, (list = { id: row.id, name: row.name, itemIds: [] }))
      if (row.itemId) list.itemIds.push(row.itemId)
    }
    return [...lists.values()]
  }

  async createList(name: string): Promise<MediaList> {
    const list: MediaList = { id: newId(), name, itemIds: [] }
    const timestamp = Date.now()
    await this.db.execute(
      'INSERT INTO list (id, name, created_at, updated_at) VALUES ($1, $2, $3, $3)',
      [list.id, list.name, timestamp],
    )
    await this.log.record('list', list.id, { id: list.id, name, created_at: timestamp, updated_at: timestamp })
    return list
  }

  async addItemToList(listId: string, itemId: string): Promise<void> {
    const existing = await this.db.select<{ count: number }[]>(
      'SELECT COUNT(*) AS count FROM list_item WHERE list_id = $1 AND item_id = $2 AND deleted_at IS NULL',
      [listId, itemId],
    )
    if (existing[0]?.count) return
    const timestamp = Date.now()
    await this.db.execute(
      'INSERT OR IGNORE INTO list_item (list_id, item_id, position, updated_at) VALUES ($1, $2, COALESCE((SELECT MAX(position) + 1 FROM list_item WHERE list_id = $1), 0), $3)',
      [listId, itemId, timestamp],
    )
    await this.log.record('list_item', `${listId}:${itemId}`, {
      list_id: listId,
      item_id: itemId,
      updated_at: timestamp,
      deleted_at: null,
    })
  }
}
