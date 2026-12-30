import { defineConfig, devices } from '@playwright/test'
import { connected, receiverPort, unconnected } from './tests/e2e/ports.ts'

// Tests the built site (`npm run build` first), served twice: once with the forms connected
// to a receiver inside the tests, once with nothing connected.
const serve = (address: string, env: Record<string, string>) => ({
  command: 'node dist/server/entry.mjs',
  url: `${address}/`,
  env: { HOST: 'localhost', PORT: new URL(address).port, ...env },
  reuseExistingServer: false,
})

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: connected, reducedMotion: 'reduce' },
  webServer: [
    serve(connected, { FORM_WEBHOOK_URL: `http://localhost:${receiverPort}/`, FORM_DELIVERY: '' }),
    serve(unconnected, { FORM_WEBHOOK_URL: '', FORM_DELIVERY: '' }),
  ],
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
})
