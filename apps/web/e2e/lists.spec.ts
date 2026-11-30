import { expect, open, test } from './fixtures.ts'

test('creates a list from the empty state', async ({ page }) => {
  await open(page, '/lists')
  await expect(page.getByRole('heading', { name: 'Your collections start here' })).toBeVisible()

  await page.getByRole('button', { name: 'Create a list' }).click()
  await page.getByLabel('List name').fill('Date night')
  await page.getByRole('button', { name: 'Create list' }).click()

  await expect(page.getByRole('status')).toHaveText('Created “Date night”')
  await expect(page.getByRole('heading', { level: 2, name: 'Date night' })).toBeVisible()
  await expect(page.getByText('This list is ready for its first pick.')).toBeVisible()
  // New lists appear in the sidebar too.
  await expect(page.getByRole('complementary').getByRole('button', { name: 'Date night' })).toBeVisible()
})

test('requires a list name', async ({ page }) => {
  await open(page, '/lists')
  await page.getByRole('button', { name: 'New list' }).click()
  await page.getByRole('button', { name: 'Create list' }).click()

  await expect(page.getByRole('alert')).toHaveText('Give your list a name.')
  await expect(page.getByLabel('List name')).toHaveAttribute('aria-invalid', 'true')
})

test('adds library items to a list', async ({ page, seed }) => {
  await seed()
  await open(page, '/lists')
  const detail = page.getByRole('main')

  await expect(detail.getByRole('heading', { level: 2, name: 'Cozy weekend' })).toBeVisible()
  await expect(detail.getByText('Outer Wilds')).toBeVisible()

  await detail.getByRole('combobox', { name: 'Add item to this list' }).click()
  // Items already in the list aren't offered again.
  await expect(page.getByRole('option', { name: 'Outer Wilds' })).toHaveCount(0)
  await page.getByRole('option', { name: 'Severance' }).click()

  await expect(page.getByRole('status')).toHaveText('Added to list')
  await expect(detail.getByText('Severance')).toBeVisible()
  await expect(detail.getByRole('button', { name: /Cozy weekend/ })).toContainText('2 items')

  await page.reload()
  await expect(page.getByRole('main').getByText('Severance')).toBeVisible()
})

test('switches between lists', async ({ page, seed }) => {
  await seed({ lists: [{ id: 'cozy', name: 'Cozy weekend', itemIds: ['outer-wilds'] }, { id: 'scifi', name: 'Sci-fi picks', itemIds: ['severance', 'dune'] }] })
  await open(page, '/lists')
  const detail = page.getByRole('main')

  await detail.getByRole('button', { name: /Sci-fi picks/ }).click()
  await expect(detail.getByRole('heading', { level: 2, name: 'Sci-fi picks' })).toBeVisible()
  await expect(detail.getByText('Severance')).toBeVisible()
  await expect(detail.getByText('Dune')).toBeVisible()
  await expect(detail.getByText('Outer Wilds')).toBeHidden()
})
