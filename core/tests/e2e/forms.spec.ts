import { createServer, type Server } from 'node:http'
import { expect, test, type Page } from '@playwright/test'
import config from '../../site.config.json' with { type: 'json' }
import { connected, receiverPort, unconnected } from './ports.ts'

// The receiver the site is told to deliver to. Each test decides how it answers.
let receiver: Server
let status = 200
let received: { values: Record<string, string> }[] = []

test.describe.configure({ mode: 'serial' })
// One receiver, so these run once. What differs on a phone is in pages.spec.ts.
test.skip(({ isMobile }) => isMobile)

test.beforeAll(async ({}, info) => {
  if (info.project.name !== 'desktop') return
  receiver = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      received.push(JSON.parse(body))
      setTimeout(() => response.writeHead(status).end(), 300)
    })
  })
  await new Promise<void>((done) => receiver.listen(receiverPort, 'localhost', done))
})
test.afterAll(() => receiver?.close())
test.beforeEach(() => {
  status = 200
  received = []
})

const fallback = config.contact.phone ?? config.contact.email!

async function fill(page: Page) {
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace')
  await page.getByLabel('Email').fill('ada@example.com')
  await page.getByLabel('Message').fill('Hello there')
}

test('mistakes are explained beside each field, and nothing is sent', async ({ page }) => {
  await page.goto('/contact/')
  await page.getByLabel('Email').fill('not-an-email')
  await page.locator('form button').click()
  const name = page.getByLabel('Name', { exact: true })
  await expect(name).toBeFocused()
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription(/Enter your name/)
  await expect(page.getByLabel('Email')).toHaveAccessibleDescription(/like name@example\.com/)
  expect(received).toHaveLength(0)
})

test('a message is delivered once, and only then called sent', async ({ page }) => {
  await page.goto('/contact/')
  await fill(page)
  const button = page.locator('form button')
  await button.dblclick()
  await expect(button).toHaveText('Sending…')
  await expect(page.getByRole('status')).toContainText('Message sent')
  await expect(page.getByRole('status')).toBeFocused()
  await expect(page.getByLabel('Message')).toHaveValue('')
  expect(received).toHaveLength(1)
  expect(received[0]!.values.message).toBe('Hello there')
})

test('a failed delivery says so, keeps the text and offers another way', async ({ page }) => {
  status = 500
  await page.goto('/contact/')
  await fill(page)
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('Not sent')
  await expect(page.getByRole('status')).toContainText(fallback)
  await expect(page.getByLabel('Message')).toHaveValue('Hello there')
})

test('a site with no delivery set up does not pretend', async ({ page }) => {
  await page.goto(`${unconnected}/contact/`)
  await fill(page)
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('not connected yet')
  await expect(page.getByRole('status')).toContainText(fallback)
})

test('losing the connection is reported as not confirmed', async ({ page }) => {
  await page.goto('/contact/')
  await fill(page)
  await page.route('**/form-result/', (route) => route.abort())
  await page.locator('form button').click()
  await expect(page.getByRole('status')).toContainText('could not confirm')
})

test('without JavaScript the form still checks, sends and answers', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await page.goto('/contact/')
  await fill(page)
  // A space passes the browser's own check, so the server has to catch it.
  await page.getByLabel('Name', { exact: true }).fill(' ')
  await page.locator('form button').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Please check the form')
  await expect(page.getByLabel('Message')).toHaveValue('Hello there')
  await page.getByLabel('Name', { exact: true }).fill('Ada')
  await page.locator('form button').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Message sent')
  expect(received).toHaveLength(1)
})

test('posts from another site and oversized posts are refused', async ({ request }) => {
  const form = { form: 'contact', name: 'A', email: 'a@example.com', message: 'x' }
  const foreign = await request.post('/form-result/', {
    form,
    headers: { origin: 'https://evil.example' },
  })
  expect(foreign.status()).toBe(403)
  const huge = await request.post('/form-result/', {
    form: { ...form, message: 'x'.repeat(100_000) },
    headers: { origin: connected },
  })
  expect(huge.status()).toBeGreaterThanOrEqual(400)
  expect(received).toHaveLength(0)
})
