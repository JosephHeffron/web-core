import { readFileSync } from 'node:fs'
import { defineConfig, envField } from 'astro/config'
import { adapter } from './adapter.mjs'
import { breakpoints } from './scripts/breakpoints.mjs'
import { sitemap } from './scripts/sitemap.mjs'

const config = JSON.parse(readFileSync(new URL('./site.config.json', import.meta.url), 'utf8'))
const { hostname } = new URL(config.url)
const hosts = [hostname, `www.${hostname}`, 'localhost', '127.0.0.1', ...(config.extraHosts ?? [])]

const secret = { context: 'server', access: 'secret', optional: true }

export default defineConfig({
  site: config.url,
  adapter,
  // Pages are plain files. A page that needs the server says `export const prerender = false`.
  output: 'static',
  trailingSlash: 'always',
  // Keep the spaces between inline elements that HTML would keep.
  compressHTML: true,
  integrations: [sitemap()],
  // Code coloring uses inline styles, which the security policy below refuses.
  markdown: { syntaxHighlight: false },
  image: { layout: 'constrained', responsiveStyles: true },
  env: {
    // Read when the server runs, never written into the build.
    schema: {
      FORM_DELIVERY: envField.enum({ ...secret, values: ['webhook', 'demo', ''] }),
      FORM_WEBHOOK_URL: envField.string(secret),
      FORM_WEBHOOK_SECRET: envField.string(secret),
    },
  },
  security: {
    // Refuses form posts from other sites. Behind a proxy the site's own address is known only
    // from forwarded headers, and Astro believes those for these hosts alone: without this list
    // every form answers 403 in production.
    checkOrigin: true,
    allowedDomains: hosts.map((h) => ({ hostname: h })),
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
  vite: {
    // The built server holds every package it uses, so `dist` runs with no node_modules beside
    // it. Builds only: the dev server stops working with this on.
    plugins: [
      { name: 'one-folder', apply: 'build', config: () => ({ ssr: { noExternal: true } }) },
    ],
    css: { postcss: { plugins: [breakpoints('src/theme/theme.css')] } },
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
})
