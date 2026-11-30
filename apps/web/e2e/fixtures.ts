import { test as base, expect, type Page } from '@playwright/test'
import type { MediaItem, MediaList } from '@mediajack/core'

// localStorage keys used by the browser-preview storage adapter (packages/storage/src/local.ts).
const ITEM_KEY = 'mediajack.items.v1'
const LIST_KEY = 'mediajack.lists.v1'
const SEEDED_KEY = 'mediajack.e2e.seeded'

/** A small library covering each media type and several base statuses. */
export const sampleItems: MediaItem[] = [
  { id: 'outer-wilds', mediaType: 'game', title: 'Outer Wilds', year: 2019, statusName: 'Playing', statusBase: 'active', rating: 90, progress: 3, total: 10, platform: 'PC', timeHours: 22 },
  { id: 'hades', mediaType: 'game', title: 'Hades', year: 2020, statusName: 'Completed', statusBase: 'finished', rating: 95, platform: 'Switch', timeHours: 41, finishedOn: '2026-02-11' },
  { id: 'severance', mediaType: 'show', title: 'Severance', year: 2022, statusName: 'Watched', statusBase: 'finished', rating: 85, finishedOn: '2026-03-02' },
  { id: 'dune', mediaType: 'movie', title: 'Dune', year: 2021, statusName: 'Backlog', statusBase: 'planned' },
]

export const sampleLists: MediaList[] = [{ id: 'cozy', name: 'Cozy weekend', itemIds: ['outer-wilds'] }]

type Fixtures = {
  /** Loads items and lists into storage before the app starts. Call before the first `page.goto`. */
  seed: (data?: { items?: MediaItem[]; lists?: MediaList[] }) => Promise<void>
}

export const test = base.extend<Fixtures>({
  seed: async ({ page }, use) => {
    await use(async ({ items = sampleItems, lists = sampleLists } = {}) => {
      // Init scripts run on every navigation; the marker keeps a reload from re-seeding,
      // so tests can check that changes persist.
      await page.addInitScript(
        ({ keys, items, lists }) => {
          if (localStorage.getItem(keys.seeded)) return
          localStorage.setItem(keys.items, JSON.stringify(items))
          localStorage.setItem(keys.lists, JSON.stringify(lists))
          localStorage.setItem(keys.seeded, '1')
        },
        { keys: { items: ITEM_KEY, lists: LIST_KEY, seeded: SEEDED_KEY }, items, lists },
      )
    })
  },
})

export { expect }

/** Opens a route and waits for the library to finish loading. */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await expect(page.getByText('Opening your library…')).toBeHidden()
}

/** The main navigation buttons in the sidebar. */
export function navButton(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name })
}

export function addDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Add to library' })
}

/** Library cards are buttons labelled "Open <title>". */
export function libraryCard(page: Page, title: string) {
  return page.getByRole('button', { name: `Open ${title}`, exact: true })
}

/**
 * Adds an item through the add dialog, starting from the library header button.
 * `status` is the status chip to pick (defaults to the dialog's default).
 */
export async function addThroughDialog(page: Page, { title, mediaType, status }: { title: string; mediaType?: 'Game' | 'Show' | 'Movie'; status?: string }): Promise<void> {
  await page.getByRole('main').getByRole('button', { name: 'Add to library' }).click()
  const dialog = addDialog(page)
  await expect(dialog).toBeVisible()
  await dialog.getByPlaceholder('Title').fill(title)
  if (mediaType) {
    await dialog.getByRole('combobox', { name: 'Media type' }).click()
    await page.getByRole('option', { name: mediaType }).click()
  }
  if (status) await dialog.getByRole('button', { name: status, exact: true }).click()
  await dialog.getByRole('button', { name: 'Add to library' }).click()
}
