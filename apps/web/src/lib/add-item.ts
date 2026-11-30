import { builtInStatuses, type MediaType, type NewItem, type Ownership } from '@mediajack/core'
import type { Entry } from '#lib/media-state'
import type { AddItemForm } from '#lib/schemas'

/** The status a new item starts in: the second built-in one (Backlog), not the wishlist. */
export function defaultStatus(mediaType: MediaType): { name: string; base: AddItemForm['statusBase'] } {
  const [, status] = builtInStatuses[mediaType]
  return status!
}

/** How people usually have each media type: games are owned, shows streamed, movies not owned. */
export function defaultOwnership(mediaType: MediaType): Ownership {
  return mediaType === 'show' ? 'subscription' : mediaType === 'movie' ? 'not_owned' : 'owned'
}

/** The add form's starting values for an entry (a blank draft, a search result, or an existing item). */
export function initialForm(entry: Entry, today: Date = new Date()): AddItemForm {
  const mediaType = entry.mediaType ?? 'game'
  const status = defaultStatus(mediaType)
  return {
    title: entry.title ?? '',
    mediaType,
    year: entry.year,
    statusName: entry.statusName ?? status.name,
    statusBase: entry.statusBase ?? status.base,
    startedOn: today.toISOString().slice(0, 10),
    progress: entry.progress ?? 0,
    total: entry.total,
    platform: entry.platform ?? '',
    ownership: entry.ownership ?? defaultOwnership(mediaType),
    store: entry.store ?? '',
    location: entry.location ?? 'home',
  }
}

/** The form after "Add and add another": same media type, ownership and location; the rest cleared. */
export function nextItemForm(data: AddItemForm): AddItemForm {
  const status = defaultStatus(data.mediaType)
  return {
    ...data,
    title: '',
    year: undefined,
    statusName: status.name,
    statusBase: status.base,
    progress: 0,
    total: undefined,
    platform: '',
    store: '',
  }
}

/** Converts submitted form data to a new item, keeping only the fields that apply to its type and status. */
export function toNewItem(data: AddItemForm, source: Entry | null): NewItem {
  return {
    mediaType: data.mediaType,
    title: data.title,
    year: data.year ?? undefined,
    statusName: data.statusName,
    statusBase: data.statusBase,
    progress: data.mediaType === 'show' ? data.progress : undefined,
    total: data.mediaType === 'show' ? (data.total ?? undefined) : undefined,
    platform: data.platform || undefined,
    ownership: data.statusBase === 'wishlist' ? undefined : data.ownership,
    store: data.store || undefined,
    timeHours: source && 'timeHours' in source ? source.timeHours : undefined,
    location: data.mediaType === 'movie' ? data.location : undefined,
    franchise: source && 'franchise' in source ? source.franchise : undefined,
    summary: source && 'summary' in source ? source.summary : undefined,
    startedOn: data.statusBase === 'active' ? data.startedOn : undefined,
  }
}
