import { newId, statusLabel, type MediaItem, type MediaList, type NewItem } from '@mediajack/core'
import type { StorageAdapter } from './adapter'

const ITEM_KEY = 'mediajack.items.v1'
const LIST_KEY = 'mediajack.lists.v1'
const TRASH_KEY = 'mediajack.trash.v1'

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

/** Browser-preview storage backed by versioned `localStorage` keys. */
export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local'
  private items: MediaItem[] = []
  private lists: MediaList[] = []

  constructor(private readonly store: KeyValueStore = localStorage) {}

  async initialize(): Promise<void> {
    this.items = this.read<MediaItem[]>(ITEM_KEY) ?? []
    this.lists = this.read<MediaList[]>(LIST_KEY) ?? []
    this.write(ITEM_KEY, this.items)
    this.write(LIST_KEY, this.lists)
  }

  async listItems(): Promise<MediaItem[]> {
    return this.items.map((item) => ({
      ...item,
      statusName: statusLabel(item.mediaType, item.statusBase, item.statusName),
    }))
  }

  async addItem(item: NewItem): Promise<MediaItem> {
    const saved: MediaItem = {
      ...item,
      id: newId(),
      finishedOn: item.statusBase === 'finished' ? new Date().toISOString().slice(0, 10) : undefined,
    }
    this.items = [saved, ...this.items]
    this.write(ITEM_KEY, this.items)
    return saved
  }

  async softDeleteItem(id: string): Promise<void> {
    const removed = this.items.find((item) => item.id === id)
    this.items = this.items.filter((item) => item.id !== id)
    if (removed) this.write(TRASH_KEY, [...(this.read<MediaItem[]>(TRASH_KEY) ?? []), removed])
    this.write(ITEM_KEY, this.items)
  }

  async listLists(): Promise<MediaList[]> {
    return [...this.lists]
  }

  async createList(name: string): Promise<MediaList> {
    const list: MediaList = { id: newId(), name, itemIds: [] }
    this.lists = [...this.lists, list]
    this.write(LIST_KEY, this.lists)
    return list
  }

  async addItemToList(listId: string, itemId: string): Promise<void> {
    this.lists = this.lists.map((list) =>
      list.id === listId && !list.itemIds.includes(itemId)
        ? { ...list, itemIds: [...list.itemIds, itemId] }
        : list,
    )
    this.write(LIST_KEY, this.lists)
  }

  private read<T>(key: string): T | undefined {
    const stored = this.store.getItem(key)
    return stored ? (JSON.parse(stored) as T) : undefined
  }

  private write(key: string, value: unknown): void {
    this.store.setItem(key, JSON.stringify(value))
  }
}
