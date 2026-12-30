import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { pagesIn } from '../../scripts/sitemap.mjs'

// Every page that was built, so a new page is tested by itself.
const paths = [...pagesIn('dist/client').map((p) => p.path), '/no-such-page/']

for (const path of paths)
  test(`${path} loads, fits and is accessible`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('response', (r) => {
      if (r.status() >= 400 && r.request().resourceType() !== 'document')
        errors.push(`${r.status()} ${r.url()}`)
    })

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      const response = await page.goto(path)
      expect(response!.status()).toBe(path === '/no-such-page/' ? 404 : 200)
      // The whole page at once: otherwise a bar fixed to the bottom covers part of whatever
      // happens to be behind it, and that is reported.
      const { width } = page.viewportSize()!
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      await page.setViewportSize({ width, height })
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual(
        [],
      )
    }

    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: 800 })
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(over, `wider than a ${width}px screen`).toBe(0)
    }
    const ours = errors.filter((e) => !(path === '/no-such-page/' && e.includes('404')))
    expect(ours).toEqual([])
  })

test('keyboard: skip link, then the menu', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await expect(page.locator('.skip')).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()

  const nav = page.getByRole('navigation', { name: 'Main' })
  const link = nav.getByRole('link').first()
  if (!isMobile) return expect(link).toBeVisible()

  const menu = page.getByRole('button', { name: 'Menu' })
  await expect(link).toBeHidden()
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(link).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(link).toBeHidden()
})

test('the menu is there without JavaScript', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link').first(),
  ).toBeVisible()
})
