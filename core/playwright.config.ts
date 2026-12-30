import { defineConfig, devices } from '@playwright/test'

// Tests the built site (`npm run build` first), served twice: once with the forms connected
// to a receiver inside the tests, once with nothing connected.
const serve = (port: number, env: Record<string, string>) => ({
  command: 'node dist/server/entry.mjs',
  url: `http://localhost:${port}/`,
  env: { HOST: 'localhost', PORT: String(port), ...env },
  reuseExistingServer: false,
})

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4380', reducedMotion: 'reduce' },
  webServer: [
    serve(4380, { FORM_WEBHOOK_URL: 'http://localhost:4382/', FORM_DELIVERY: '' }),
    serve(4381, { FORM_WEBHOOK_URL: '', FORM_DELIVERY: '' }),
  ],
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
})
