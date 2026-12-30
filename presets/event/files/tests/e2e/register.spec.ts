import { expect, test } from '@playwright/test'

test('the menu jumps to a part of the page, and the form offers every ticket', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click()
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Tickets' })
    .click()
  const tickets = page.locator('#tickets')
  await expect(tickets).toBeInViewport()
  const names = await tickets.getByRole('heading', { level: 3 }).allTextContents()

  await tickets.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/register\/$/)
  const options = await page.getByLabel('Ticket').locator('option').allTextContents()
  for (const name of names) expect(options.some((o) => o.startsWith(name))).toBe(true)
})
