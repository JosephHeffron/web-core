import { expect, test } from '@playwright/test'

test('a visitor can go from the home page through the projects', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('region', { name: 'Selected work' }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/work\/[^/]+\/$/)
  const first = await page.getByRole('heading', { level: 1 }).textContent()
  await page.getByRole('navigation', { name: 'More work' }).getByRole('link').click()
  await expect(page).toHaveURL(/\/work\/[^/]+\/$/)
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(first!)
})
