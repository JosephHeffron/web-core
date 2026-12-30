import { expect, test } from '@playwright/test'
import { unconnected } from './ports.ts'

test('a table request needs a day still to come, and does not pretend to send', async ({
  page,
}) => {
  await page.goto(`${unconnected}/reserve/`)
  await page.getByLabel('Date').fill('2020-02-01')
  await page.getByLabel('Time').selectOption('7:00 pm')
  await page.getByLabel('How many people?').selectOption('2')
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace')
  await page.getByLabel('Phone').fill('555 555 0100')
  await page.locator('form button').click()
  await expect(page.getByLabel('Date')).toBeFocused()
  await expect(page.getByLabel('Date')).toHaveAccessibleDescription(/still to come/)

  await page.getByLabel('Date').fill(`${new Date().getFullYear() + 1}-06-01`)
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('Not sent')
})

test('directions lead to the address', async ({ page }) => {
  await page.goto('/visit/')
  const link = page.getByRole('link', { name: 'Get directions' })
  await expect(link).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\/.+/)
})
