import { expect, test } from '@playwright/test'

test('search finds a page by its title, and says when there is none', async ({ page }) => {
  await page.goto('/docs/')
  const title = await page.locator('.groups a').last().textContent()
  const box = page.getByRole('searchbox', { name: 'Search the guides' })
  await box.fill(title!)
  const found = page.locator('doc-search li a')
  await expect(found.first()).toHaveText(title!)
  await box.fill('zzzz')
  await expect(page.getByRole('status')).toContainText('Nothing found')
  await box.fill(title!)
  await found.first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!)
})

test('search that cannot load says so, and tries again', async ({ page }) => {
  await page.goto('/docs/')
  await page.route('**/docs-index.json', (route) => route.abort())
  const box = page.getByRole('searchbox')
  await box.fill('e')
  await expect(page.getByRole('status')).toContainText('not working')
  await page.unroute('**/docs-index.json')
  await box.fill('a')
  await expect(page.locator('doc-search li').first()).toBeVisible()
})
