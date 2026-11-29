import { writable } from 'svelte/store'
import { openStorage, type StorageAdapter } from '@mediajack/storage'
import type { MediaItem, MediaList, MediaType, NewItem } from '@mediajack/core'

export type Entry = MediaItem | NewItem

export const items = writable<MediaItem[]>([])
export const lists = writable<MediaList[]>([])
export const selectedMedia = writable<'all' | MediaType>('all')
export const selectedStatus = writable('All')
export const loading = writable(true)
export const notice = writable('')
export const errorMessage = writable('')
export const addDialog = writable<Entry | null>(null)

let noticeTimer: ReturnType<typeof setTimeout> | undefined
let storagePromise: Promise<StorageAdapter> | undefined

function storage(): Promise<StorageAdapter> {
  storagePromise ??= openStorage()
  return storagePromise
}

export async function initialize(): Promise<void> {
  try {
    await storage()
    await refresh()
  } catch (error) {
    errorMessage.set(error instanceof Error ? error.message : 'Unable to open the local library.')
  } finally {
    loading.set(false)
  }
}

export async function refresh(): Promise<void> {
  const store = await storage()
  const [nextItems, nextLists] = await Promise.all([store.listItems(), store.listLists()])
  items.set(nextItems)
  lists.set(nextLists)
}

export function notify(message: string): void {
  notice.set(message)
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.set(''), 2800)
}

export async function moveToTrash(item: MediaItem): Promise<void> {
  await (await storage()).softDeleteItem(item.id)
  await refresh()
  notify(`${item.title} moved to trash`)
}

export async function addItemToSelectedList(listId: string, item: MediaItem): Promise<void> {
  await (await storage()).addItemToList(listId, item.id)
  await refresh()
  notify('Added to list')
}

export async function addLibraryItem(item: NewItem): Promise<MediaItem> {
  const saved = await (await storage()).addItem(item)
  await refresh()
  return saved
}

export async function createCollection(name: string): Promise<MediaList> {
  const list = await (await storage()).createList(name)
  await refresh()
  notify(`Created “${name}”`)
  return list
}

