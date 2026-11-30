import { expect, libraryCard, navButton, open, test } from './fixtures.ts'

test('the root path opens the library', async ({ page }) => {
  await open(page, '/')
  await expect(page).toHaveURL(/\/library$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeVisible()
})

test('main navigation reaches every screen', async ({ page }) => {
  await open(page, '/library')
  for (const screen of ['Search', 'Lists', 'Stats', 'Settings', 'Library']) {
    await navButton(page, screen).click()
    await expect(page).toHaveURL(new RegExp(`/${screen.toLowerCase()}$`))
    await expect(page.getByRole('heading', { level: 1, name: screen })).toBeVisible()
    await expect(navButton(page, screen)).toHaveAttribute('aria-current', 'page')
  }
})

test('the media shortcuts filter the library by type and toggle off', async ({ page, seed }) => {
  await seed()
  await open(page, '/settings')
  const sidebar = page.getByRole('complementary')

  await sidebar.getByRole('button', { name: 'Games' }).click()
  await expect(page).toHaveURL(/\/library$/)
  await expect(libraryCard(page, 'Outer Wilds')).toBeVisible()
  await expect(libraryCard(page, 'Hades')).toBeVisible()
  await expect(libraryCard(page, 'Severance')).toBeHidden()
  await expect(page.getByText('2 items', { exact: true })).toBeVisible()

  // Clicking the active shortcut again shows everything.
  await sidebar.getByRole('button', { name: 'Games' }).click()
  await expect(page.getByText('4 items', { exact: true })).toBeVisible()
})

test('the sidebar lists your first lists', async ({ page, seed }) => {
  await seed()
  await open(page, '/library')
  await page.getByRole('complementary').getByRole('button', { name: 'Cozy weekend' }).click()
  await expect(page).toHaveURL(/\/lists$/)
})
