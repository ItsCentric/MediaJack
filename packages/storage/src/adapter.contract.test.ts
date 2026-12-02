import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { builtInStatuses, type MediaType, type NewItem } from '@mediajack/core'
import type { StorageAdapter } from './adapter'
import { LocalStorageAdapter, type KeyValueStore } from './local'
import { SqliteAdapter } from './sqlite/adapter'
import { memorySqlite } from './testing/memory-sqlite'

/**
 * Behaviour every StorageAdapter must share. Each case gets a fresh, empty store;
 * `reopen()` gives a second adapter over the same data, as after an app restart.
 */
type Harness = { open: () => Promise<{ adapter: StorageAdapter; reopen: () => Promise<StorageAdapter> }> }

function memoryKeyValueStore(): KeyValueStore {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => void values.set(key, value) }
}

const harnesses: Record<string, Harness> = {
  local: {
    async open() {
      const store = memoryKeyValueStore()
      const make = async () => {
        const adapter = new LocalStorageAdapter(store)
        await adapter.initialize()
        return adapter
      }
      return { adapter: await make(), reopen: make }
    },
  },
  sqlite: {
    async open() {
      const db = memorySqlite()
      const make = async () => {
        const adapter = new SqliteAdapter(db)
        await adapter.initialize()
        return adapter
      }
      return { adapter: await make(), reopen: make }
    },
  },
}

const playingGame: NewItem = {
  mediaType: 'game', title: 'Outer Wilds', year: 2019, statusName: 'Playing', statusBase: 'active',
  platform: 'PC', ownership: 'owned', store: 'Steam', startedOn: '2026-11-01',
}
const watchingShow: NewItem = {
  mediaType: 'show', title: 'Severance', year: 2022, statusName: 'Watching', statusBase: 'active',
  progress: 3, total: 9, ownership: 'subscription', store: 'Apple TV+',
}
const watchedMovie: NewItem = {
  mediaType: 'movie', title: 'Arrival', year: 2016, statusName: 'Watched', statusBase: 'finished',
  ownership: 'not_owned', location: 'theatre',
}
const wishlistGame: NewItem = { mediaType: 'game', title: 'Hollow Knight: Silksong', statusName: 'Wishlist', statusBase: 'wishlist' }

describe.each(Object.entries(harnesses))('%s adapter', (_name, harness) => {
  let adapter: StorageAdapter
  let reopen: () => Promise<StorageAdapter>

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-30T12:00:00Z'))
    ;({ adapter, reopen } = await harness.open())
  })
  afterEach(() => vi.useRealTimers())

  /** Adds items one second apart, so "most recent first" is well defined. */
  async function addInOrder(...items: NewItem[]) {
    const saved = []
    for (const item of items) {
      vi.advanceTimersByTime(1000)
      saved.push(await adapter.addItem(item))
    }
    return saved
  }

  it('starts empty', async () => {
    expect(await adapter.listItems()).toEqual([])
    expect(await adapter.listLists()).toEqual([])
  })

  describe('items', () => {
    it.each([
      ['a playing game', playingGame],
      ['a show in progress', watchingShow],
      ['a watched movie', watchedMovie],
      ['a wishlisted game', wishlistGame],
    ])('round-trips %s', async (_label, item) => {
      const saved = await adapter.addItem(item)
      const { startedOn: _startedOn, ...stored } = item

      expect(saved.id).toBeTruthy()
      expect(saved).toMatchObject(stored)
      expect(await adapter.listItems()).toEqual([saved])
    })

    it.each(
      Object.entries(builtInStatuses).flatMap(([mediaType, statuses]) =>
        statuses.map((status) => ({ mediaType: mediaType as MediaType, ...status })),
      ),
    )('keeps the $mediaType status $name ($base)', async ({ mediaType, name, base }) => {
      const saved = await adapter.addItem({ mediaType, title: 'Item', statusName: name, statusBase: base })
      expect(saved).toMatchObject({ statusName: name, statusBase: base })
      expect((await (await reopen()).listItems())[0]).toMatchObject({ statusName: name, statusBase: base })
    })

    it('dates a finished item to the day it was added', async () => {
      const saved = await adapter.addItem(watchedMovie)
      expect(saved.finishedOn).toBe('2026-11-30')
      expect((await adapter.addItem(playingGame)).finishedOn).toBeUndefined()
    })

    it('gives every item its own id', async () => {
      const [first, second] = await addInOrder(playingGame, playingGame)
      expect(first!.id).not.toBe(second!.id)
      expect(await adapter.listItems()).toHaveLength(2)
    })

    it('lists the most recently added first', async () => {
      await addInOrder(playingGame, watchingShow, watchedMovie)
      expect((await adapter.listItems()).map((item) => item.title)).toEqual(['Arrival', 'Severance', 'Outer Wilds'])
    })

    it('moves an item to the trash', async () => {
      const [game, show] = await addInOrder(playingGame, watchingShow)
      await adapter.softDeleteItem(game!.id)
      expect((await adapter.listItems()).map((item) => item.id)).toEqual([show!.id])
    })

    it('ignores trashing an unknown id', async () => {
      await adapter.addItem(playingGame)
      await adapter.softDeleteItem('no-such-item')
      expect(await adapter.listItems()).toHaveLength(1)
    })

    it('keeps items after reopening', async () => {
      const saved = await adapter.addItem(watchingShow)
      expect(await (await reopen()).listItems()).toEqual([saved])
    })
  })

  describe('lists', () => {
    it('creates an empty list', async () => {
      const list = await adapter.createList('Cozy weekend')
      expect(list).toMatchObject({ name: 'Cozy weekend', itemIds: [] })
      expect(await adapter.listLists()).toEqual([list])
    })

    it('adds items in the order they were added', async () => {
      const [game, show] = await addInOrder(playingGame, watchingShow)
      const list = await adapter.createList('Picks')
      await adapter.addItemToList(list.id, show!.id)
      await adapter.addItemToList(list.id, game!.id)
      expect(await adapter.listLists()).toEqual([{ ...list, itemIds: [show!.id, game!.id] }])
    })

    it('ignores adding the same item twice', async () => {
      const game = await adapter.addItem(playingGame)
      const list = await adapter.createList('Picks')
      await adapter.addItemToList(list.id, game.id)
      await adapter.addItemToList(list.id, game.id)
      expect((await adapter.listLists())[0]!.itemIds).toEqual([game.id])
    })

    it('keeps lists after reopening', async () => {
      const game = await adapter.addItem(playingGame)
      const list = await adapter.createList('Picks')
      await adapter.addItemToList(list.id, game.id)
      expect(await (await reopen()).listLists()).toEqual([{ ...list, itemIds: [game.id] }])
    })

    it('returns every list', async () => {
      await adapter.createList('Zed')
      await adapter.createList('alpha')
      expect((await adapter.listLists()).map((list) => list.name).sort()).toEqual(['Zed', 'alpha'])
    })
  })
})
