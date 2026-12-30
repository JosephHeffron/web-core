import { expect, test } from '@playwright/test'

test('giving never takes money here, and always offers a person', async ({ page }) => {
  await page.goto('/give/')
  const how = page.getByRole('region', { name: 'How to give' })
  const online = how.getByRole('link', { name: 'Give online' })
  if (await online.count()) await expect(online).toHaveAttribute('href', /^https:/)
  else await expect(how).toContainText('To supply')
  await expect(how.locator('a[href^="mailto:"], a[href^="tel:"]').first()).toBeVisible()
  await expect(page.locator('main form')).toHaveCount(0)
})
