import { describe, expect, it } from 'vitest'
import type { MediaItem } from '@mediajack/core'
import { defaultOwnership, defaultStatus, initialForm, nextItemForm, toNewItem } from './add-item'
import type { AddItemForm } from './schemas'

const today = new Date('2026-11-30T09:00:00Z')

function form(overrides: Partial<AddItemForm>): AddItemForm {
  return { ...initialForm({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' }, today), ...overrides }
}

describe('defaults', () => {
  it('starts each media type on its backlog status, not the wishlist', () => {
    expect(defaultStatus('game')).toEqual({ name: 'Backlog', base: 'planned' })
    expect(defaultStatus('show')).toEqual({ name: 'Backlog', base: 'planned' })
    expect(defaultStatus('movie')).toEqual({ name: 'Backlog', base: 'planned' })
  })

  it('picks the usual way to own each media type', () => {
    expect(defaultOwnership('game')).toBe('owned')
    expect(defaultOwnership('show')).toBe('subscription')
    expect(defaultOwnership('movie')).toBe('not_owned')
  })
})

describe('initialForm', () => {
  it('fills a blank draft with defaults and today as the start date', () => {
    expect(initialForm({ mediaType: 'show', title: '', statusName: 'Backlog', statusBase: 'planned' }, today)).toEqual({
      title: '', mediaType: 'show', year: undefined, statusName: 'Backlog', statusBase: 'planned', startedOn: '2026-11-30',
      progress: 0, total: undefined, platform: '', ownership: 'subscription', store: '', location: 'home',
    })
  })

  it('keeps what the entry already knows', () => {
    const entry: MediaItem = { id: 'x', mediaType: 'movie', title: 'Dune', year: 2021, statusName: 'Watched', statusBase: 'finished', ownership: 'owned', store: 'Blu-ray', location: 'theatre' }
    expect(initialForm(entry, today)).toMatchObject({ title: 'Dune', year: 2021, statusName: 'Watched', statusBase: 'finished', ownership: 'owned', store: 'Blu-ray', location: 'theatre' })
  })
})

describe('nextItemForm', () => {
  it('clears the item but keeps the media type, ownership and where it was watched', () => {
    const filled = form({ mediaType: 'movie', title: 'Arrival', year: 2016, statusName: 'Watched', statusBase: 'finished', ownership: 'owned', store: 'Blu-ray', location: 'theatre' })
    expect(nextItemForm(filled)).toEqual({ ...filled, title: '', year: undefined, statusName: 'Backlog', statusBase: 'planned', progress: 0, total: undefined, platform: '', store: '' })
  })
})

describe('toNewItem', () => {
  it('keeps only show fields for shows', () => {
    const show = toNewItem(form({ mediaType: 'show', title: 'Severance', statusName: 'Watching', statusBase: 'active', progress: 3, total: 9 }), null)
    expect(show).toMatchObject({ progress: 3, total: 9, location: undefined })

    const game = toNewItem(form({ title: 'Hades', progress: 3, total: 9 }), null)
    expect(game).toMatchObject({ progress: undefined, total: undefined })
  })

  it('keeps where a movie was watched only for movies', () => {
    expect(toNewItem(form({ mediaType: 'movie', title: 'Dune', location: 'theatre' }), null).location).toBe('theatre')
    expect(toNewItem(form({ title: 'Hades', location: 'theatre' }), null).location).toBeUndefined()
  })

  it('drops ownership for wishlist items', () => {
    expect(toNewItem(form({ title: 'Silksong', statusName: 'Wishlist', statusBase: 'wishlist', ownership: 'owned' }), null).ownership).toBeUndefined()
    expect(toNewItem(form({ title: 'Hades', ownership: 'borrowed' }), null).ownership).toBe('borrowed')
  })

  it('keeps the start date only for items in progress', () => {
    expect(toNewItem(form({ title: 'Hades', statusName: 'Playing', statusBase: 'active' }), null).startedOn).toBe('2026-11-30')
    expect(toNewItem(form({ title: 'Hades' }), null).startedOn).toBeUndefined()
  })

  it('turns blank text and missing numbers into absent fields', () => {
    const item = toNewItem(form({ title: 'Hades', platform: '', store: '', year: null }), null)
    expect(item).toMatchObject({ platform: undefined, store: undefined, year: undefined })
  })

  it('carries over details the form does not show from an existing item', () => {
    const source: MediaItem = { id: 'x', mediaType: 'game', title: 'Hades', statusName: 'Playing', statusBase: 'active', timeHours: 41, franchise: 'Hades', summary: 'Escape the underworld.' }
    expect(toNewItem(form({ title: 'Hades' }), source)).toMatchObject({ timeHours: 41, franchise: 'Hades', summary: 'Escape the underworld.' })
  })
})
