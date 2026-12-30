import { expect, test } from '@playwright/test'
import config from '../../site.config.json' with { type: 'json' }

// A visitor on a phone, from any page to a quote request.
test('the main action is in reach on a phone and leads to the quote form', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile)
  await page.goto('/about/')
  const bar = page.getByRole('region', { name: 'Quick actions' })
  await expect(bar).toBeInViewport()
  if (config.contact.phone)
    await expect(bar.getByRole('link', { name: 'Call us' })).toHaveAttribute('href', /^tel:\+?\d+$/)
  await bar.getByRole('link', { name: config.cta.label }).click()
  await expect(page).toHaveURL(/\/quote\/$/)
  await expect(bar).toBeHidden()
})

test('a quote request asks for what is missing, and does not pretend to send', async ({ page }) => {
  // Port 4381 is the site with no delivery set up.
  await page.goto('http://localhost:4381/quote/')
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace')
  await page.getByLabel('Phone').fill('555 0100')
  await page.locator('form button').click()
  await expect(page.getByLabel('Phone')).toBeFocused()
  await expect(page.getByLabel('Phone')).toHaveAccessibleDescription(/area code/)
  await expect(page.getByLabel('What needs doing?')).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Phone').fill('555 555 0100')
  await page.getByLabel('What needs doing?').selectOption({ index: 1 })
  await page.getByLabel('ZIP code').fill('45000')
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('Not sent')
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lovelace')
})
