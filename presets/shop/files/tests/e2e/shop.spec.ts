import { expect, test } from '@playwright/test'
import { pagesIn } from '../../scripts/sitemap.mjs'
import { unconnected } from './ports.ts'

const products = pagesIn('dist/client')
  .map((page) => page.path)
  .filter((path) => /^\/shop\/.+/.test(path))

test('every product can be bought, ordered or is marked sold out', async ({ page }) => {
  for (const path of products) {
    await page.goto(`${unconnected}${path}`)
    const title = await page.getByRole('heading', { level: 1 }).textContent()
    const buy = page.getByRole('link', { name: 'Buy now' })
    if (await buy.count()) await expect(buy).toHaveAttribute('href', /^https:/)
    else if (await page.getByLabel('What would you like?').count()) {
      await expect(page.getByLabel('What would you like?')).toHaveValue(title!)
      await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace')
      await page.getByLabel('Email').fill('ada@example.com')
      await page.locator('form button').click()
      await expect(page.getByRole('status')).toContainText('Not sent')
      return
    } else await expect(page.getByText('Sold out.')).toBeVisible()
  }
})
