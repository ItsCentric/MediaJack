import { writable } from 'svelte/store'
import {
  addItemToList,
  createList,
  initializeStorage,
  listItems,
  listLists,
  softDeleteItem,
} from './storage'
import type { MediaItem, MediaList, MediaType } from './domain'
import type { NewItem } from './domain'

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

export async function initialize(): Promise<void> {
  try {
    await initializeStorage()
    await refresh()
  } catch (error) {
    errorMessage.set(error instanceof Error ? error.message : 'Unable to open the local library.')
  } finally {
    loading.set(false)
  }
}

export async function refresh(): Promise<void> {
  const [nextItems, nextLists] = await Promise.all([listItems(), listLists()])
  items.set(nextItems)
  lists.set(nextLists)
}

export function notify(message: string): void {
  notice.set(message)
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.set(''), 2800)
}

export async function moveToTrash(item: MediaItem): Promise<void> {
  await softDeleteItem(item.id)
  await refresh()
  notify(`${item.title} moved to trash`)
}

export async function addItemToSelectedList(listId: string, item: MediaItem): Promise<void> {
  await addItemToList(listId, item.id)
  await refresh()
  notify('Added to list')
}

export async function createCollection(name: string): Promise<MediaList> {
  const list = await createList(name)
  await refresh()
  notify(`Created “${name}”`)
  return list
}

