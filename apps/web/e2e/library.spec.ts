import { addDialog, addThroughDialog, expect, libraryCard, open, test } from './fixtures.ts'

test.describe('empty library', () => {
  test('shows the empty state and offers to add an item', async ({ page }) => {
    await open(page, '/library')
    await expect(page.getByRole('heading', { name: 'No matches on this shelf' })).toBeVisible()
    await expect(page.getByText('0 items', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Add an item' }).click()
    await expect(addDialog(page)).toBeVisible()
  })
})

test.describe('adding items', () => {
  test('adds a game, confirms it, and keeps it after a reload', async ({ page }) => {
    await open(page, '/library')
    await addThroughDialog(page, { title: 'Celeste', status: 'Playing' })

    await expect(addDialog(page)).toBeHidden()
    await expect(page.getByRole('status')).toHaveText('Celeste added to your library')
    await expect(libraryCard(page, 'Celeste')).toBeVisible()
    await expect(libraryCard(page, 'Celeste')).toContainText('Playing')

    await page.reload()
    await expect(libraryCard(page, 'Celeste')).toBeVisible()
  })

  test('adds a movie with its own statuses', async ({ page }) => {
    await open(page, '/library')
    await addThroughDialog(page, { title: 'Arrival', mediaType: 'Movie', status: 'Watched' })
    await expect(libraryCard(page, 'Arrival')).toContainText('Watched')
    await expect(page.getByRole('main').getByText(/^Movie/)).toBeVisible()
  })

  test('adds a show as Planned by default and keeps it Planned after a reload', async ({ page }) => {
    await open(page, '/library')
    await addThroughDialog(page, { title: 'Severance', mediaType: 'Show' })
    await expect(libraryCard(page, 'Severance')).toContainText('Planned')

    await page.reload()
    await expect(libraryCard(page, 'Severance')).toContainText('Planned')
  })

  test('shows fields that match the media type and status', async ({ page }) => {
    await open(page, '/library')
    await page.getByRole('main').getByRole('button', { name: 'Add to library' }).click()
    const dialog = addDialog(page)

    // Games default to Backlog: a platform, but no start date yet.
    await expect(dialog.getByLabel('Start date')).toBeHidden()
    await expect(dialog.getByLabel('Platform')).toBeVisible()

    await dialog.getByRole('button', { name: 'Playing', exact: true }).click()
    await expect(dialog.getByLabel('Start date')).toBeVisible()
    await expect(dialog.getByLabel('Platform')).toBeVisible()

    // Wishlist items aren't owned yet.
    await dialog.getByRole('button', { name: 'Wishlist', exact: true }).click()
    await expect(dialog.getByText('Ownership', { exact: true })).toBeHidden()
    await expect(dialog.getByLabel('Platform')).toBeHidden()
  })

  test('shows progress and where a movie was watched only when they apply', async ({ page }) => {
    await open(page, '/library')
    await page.getByRole('main').getByRole('button', { name: 'Add to library' }).click()
    const dialog = addDialog(page)
    const chooseMediaType = async (name: 'Show' | 'Movie') => {
      await dialog.getByRole('combobox', { name: 'Media type' }).click()
      await page.getByRole('option', { name }).click()
    }

    // Shows have progress once you've started them.
    await chooseMediaType('Show')
    await expect(dialog.getByText('Progress', { exact: true })).toBeHidden()
    await dialog.getByRole('button', { name: 'Watching', exact: true }).click()
    await expect(dialog.getByText('Progress', { exact: true })).toBeVisible()
    await expect(dialog.getByLabel('Platform')).toBeHidden()

    // Movies only ask where they were watched once they're Watched, not if you didn't finish them.
    await chooseMediaType('Movie')
    await expect(dialog.getByText('Progress', { exact: true })).toBeHidden()
    await expect(dialog.getByText('Watched where', { exact: true })).toBeHidden()
    await dialog.getByRole('button', { name: 'Did not finish', exact: true }).click()
    await expect(dialog.getByText('Watched where', { exact: true })).toBeHidden()
    await dialog.getByRole('button', { name: 'Watched', exact: true }).click()
    await expect(dialog.getByText('Watched where', { exact: true })).toBeVisible()
  })

  test('requires a title', async ({ page }) => {
    await open(page, '/library')
    await page.getByRole('main').getByRole('button', { name: 'Add to library' }).click()
    const dialog = addDialog(page)
    await dialog.getByRole('button', { name: 'Add to library' }).click()

    await expect(dialog.getByRole('alert')).toHaveText('Add a title to continue.')
    await expect(dialog.getByPlaceholder('Title')).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog).toBeVisible()
  })

  test('"Add and add another" saves and clears the form', async ({ page }) => {
    await open(page, '/library')
    await page.getByRole('main').getByRole('button', { name: 'Add to library' }).click()
    const dialog = addDialog(page)
    await dialog.getByPlaceholder('Title').fill('Tunic')
    await dialog.getByRole('button', { name: 'Add and add another' }).click()

    await expect(dialog).toBeVisible()
    await expect(dialog.getByPlaceholder('Title')).toHaveValue('')
    await dialog.getByRole('button', { name: 'Close dialog' }).click()
    await expect(libraryCard(page, 'Tunic')).toBeVisible()
  })
})

test.describe('browsing', () => {
  test.beforeEach(async ({ page, seed }) => {
    await seed()
    await open(page, '/library')
  })

  test('filters by status', async ({ page }) => {
    await page.getByRole('button', { name: 'Completed', exact: true }).click()
    await expect(page.getByText('1 item', { exact: true })).toBeVisible()
    await expect(libraryCard(page, 'Hades')).toBeVisible()
    await expect(libraryCard(page, 'Outer Wilds')).toBeHidden()

    await page.getByRole('button', { name: 'All', exact: true }).click()
    await expect(page.getByText('4 items', { exact: true })).toBeVisible()
  })

  test('searches by title', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Search your library' }).fill('sev')
    await expect(page.getByText('1 item', { exact: true })).toBeVisible()
    await expect(libraryCard(page, 'Severance')).toBeVisible()

    await page.getByRole('textbox', { name: 'Search your library' }).fill('nothing like this')
    await expect(page.getByRole('heading', { name: 'No matches on this shelf' })).toBeVisible()
  })

  test('sorts by title and by rating', async ({ page }) => {
    const cardOrder = () => page.getByRole('main').getByRole('button', { name: /^Open / }).evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label')))
    const sortBy = async (order: string) => {
      await page.getByRole('combobox', { name: 'Sort items' }).click()
      await page.getByRole('option', { name: order }).click()
    }

    await sortBy('Title A–Z')
    await expect.poll(cardOrder).toEqual(['Open Dune', 'Open Hades', 'Open Outer Wilds', 'Open Severance'])

    // Highest rated first; unrated items last.
    await sortBy('Rating')
    await expect.poll(cardOrder).toEqual(['Open Hades', 'Open Outer Wilds', 'Open Severance', 'Open Dune'])
  })

  test('switches between grid and list view', async ({ page }) => {
    await page.getByRole('button', { name: 'List view' }).click()
    await expect(libraryCard(page, 'Outer Wilds')).toBeVisible()
    await expect(page.getByRole('main').getByText('Game · PC · 22h')).toBeVisible()
    await page.getByRole('button', { name: 'Grid view' }).click()
    await expect(libraryCard(page, 'Outer Wilds')).toBeVisible()
  })
})

test.describe('item details', () => {
  test.beforeEach(async ({ page, seed }) => {
    await seed()
    await open(page, '/library')
  })

  test('opens quick details for an item', async ({ page }) => {
    await libraryCard(page, 'Outer Wilds').click()
    const dialog = page.getByRole('dialog', { name: 'Outer Wilds' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Game · 2019')
    await expect(dialog).toContainText('Playing')

    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()
  })

  test('adds an item to a list from its details', async ({ page }) => {
    await libraryCard(page, 'Hades').click()
    const dialog = page.getByRole('dialog', { name: 'Hades' })
    await dialog.getByRole('combobox', { name: 'Add item to a list' }).click()
    await page.getByRole('option', { name: 'Cozy weekend' }).click()
    await expect(page.getByRole('status')).toHaveText('Added to list')
  })

  test('moves an item to the trash after confirming', async ({ page }) => {
    await libraryCard(page, 'Dune').click()
    await page.getByRole('dialog', { name: 'Dune' }).getByRole('button', { name: 'Move to trash' }).click()

    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toContainText('Move “Dune” to the trash?')
    await confirm.getByRole('button', { name: 'Cancel' }).click()
    await expect(confirm).toBeHidden()
    await expect(page.getByRole('dialog', { name: 'Dune' })).toBeVisible()

    await page.getByRole('dialog', { name: 'Dune' }).getByRole('button', { name: 'Move to trash' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Move to trash' }).click()
    await expect(page.getByRole('status')).toHaveText('Dune moved to trash')
    await expect(libraryCard(page, 'Dune')).toBeHidden()
    await expect(page.getByText('3 items', { exact: true })).toBeVisible()
  })
})
