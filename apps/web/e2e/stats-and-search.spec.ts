import { addDialog, addThroughDialog, expect, open, test } from './fixtures.ts'

/** A stat card's value, found by its label. */
function statValue(page: import('@playwright/test').Page, label: string) {
  return page.getByRole('main').getByText(label, { exact: true }).locator('xpath=following-sibling::strong[1]')
}

test('stats summarise the library', async ({ page, seed }) => {
  await seed()
  await open(page, '/stats')
  await expect(statValue(page, 'In your library')).toHaveText('4')
  await expect(statValue(page, 'In progress')).toHaveText('1')
  await expect(statValue(page, 'Completed')).toHaveText('2')
  await expect(statValue(page, 'Hours played')).toHaveText('63')
})

test('stats update after adding an item', async ({ page }) => {
  await open(page, '/library')
  await addThroughDialog(page, { title: 'Celeste', status: 'Completed' })
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Stats' }).click()
  await expect(statValue(page, 'In your library')).toHaveText('1')
  await expect(statValue(page, 'Completed')).toHaveText('1')
})

test('search explains lookups are unavailable and offers manual add', async ({ page }) => {
  await open(page, '/search')
  await expect(page.getByText('Want to track something now? Add it manually.')).toBeVisible()
  await page.getByRole('button', { name: 'Add manually' }).click()
  await expect(addDialog(page)).toBeVisible()
})
