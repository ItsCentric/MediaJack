import type { MediaItem, MediaList, NewItem } from '@mediajack/core'

/**
 * Persistence boundary for the app. Each runtime (browser preview, Tauri
 * desktop, later a web build) provides one implementation; callers never
 * branch on the platform themselves.
 */
export interface StorageAdapter {
  readonly kind: 'local' | 'sqlite'
  initialize(): Promise<void>
  listItems(): Promise<MediaItem[]>
  addItem(item: NewItem): Promise<MediaItem>
  softDeleteItem(id: string): Promise<void>
  listLists(): Promise<MediaList[]>
  createList(name: string): Promise<MediaList>
  addItemToList(listId: string, itemId: string): Promise<void>
}
