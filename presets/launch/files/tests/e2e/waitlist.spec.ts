import { expect, test } from '@playwright/test'
import { unconnected } from './ports.ts'

test('the main action leads to the waitlist, which does not pretend to work', async ({ page }) => {
  await page.goto(`${unconnected}/pricing/`)
  await page.locator('main .button').first().click()
  await expect(page).toHaveURL(/\/waitlist\/$/)
  await page.getByLabel('Work email').fill('ada@example.com')
  await page.getByLabel('How many people do you schedule?').selectOption({ index: 1 })
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('Not sent')
})
