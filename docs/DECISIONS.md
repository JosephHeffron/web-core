# Decisions

Made 2026-12-30 after reading the source repositories, which were not changed.

## Stack: Astro, plain CSS, TypeScript, Node 22

- The existing sites are mostly content, but two were built on React. Next.js is right for
  `catholic_daily_hub`, which has accounts and daily data. For a business or publishing site it ships a
  framework to every visitor for nothing. Astro builds plain HTML pages.
- `django-crm/website` is lean, but repeats the name, phone and head tags in every page. Astro keeps the
  result as light, with each fact in one place.
- Node 22, npm, TypeScript, Playwright and the formatting style already match the hub.
- Hosting is split between a Caddy and Podman server and Vercel, so both are supported. Only
  `adapter.mjs` and the deploy files differ.
- No Tailwind and no UI kit. One token file gives each site its own look with less to read and update.

## What came from where

Ideas and conventions were reused and written fresh. No code, text, image or brand was copied, so no source
license applies.

| Source                                                  | Here                                                              |
| ------------------------------------------------------- | ----------------------------------------------------------------- |
| `django-crm/website/` pages and partials                | Name, phone and menus moved to `site.config.json`                 |
| `django-crm/website/assets/css/site.css`                | All tokens in one file: `theme.css`                               |
| `django-crm/website` `data-placeholder`                 | `<Todo>`, `sample: true` and `npm run check:launch`               |
| `django-crm/apps/core/tests/test_website.py`            | `scripts/check-site.mjs`: links, canonicals, sitemap, inline code |
| `django-crm/apps/crm/booking.py`                        | Spam trap, per-address limit, a "not sure" choice                 |
| `django-crm/Caddyfile`, `compose.prod.yml`              | Loopback-only port, security headers, locked-down container       |
| `catholic_daily_hub/lib/theme.ts` and its contrast test | `src/lib/theme-tokens.ts` and a unit test                         |
| `catholic_daily_hub/lib/config/`                        | One checked config; environment read only on the server           |
| `catholic_daily_hub/components/SiteNav.tsx`             | Menu that closes on Escape and returns focus                      |
| `catholic_daily_hub/tests/e2e/a11y.spec.ts`             | Accessibility scan of every page                                  |
| `JS-Reporting` templates and CSP                        | No inline style or script attributes                              |
| `gto_app_v2`, `substack_clone`                          | Nothing: a deprecated Create React App setup, and an empty repo   |

## Done differently on purpose

- **Spam trap.** Many forms show success when the hidden spam field is filled. Autofill can do that to a real
  customer, so here a caught post is told that nothing was sent.
- **Generated lists.** The sitemap comes from the built pages, and the tests find the pages themselves, so
  there is no list to keep by hand.
- **Security policy.** No `unsafe-inline`: each inline script is allowed by its hash.
- **Visitor addresses.** Astro takes the visitor's address from the first `X-Forwarded-For` entry, so the
  limit on posts is safe only behind a proxy that throws away what the visitor sent. Caddy does by default,
  and `npm run verify` tests it. Never open the site's own port to the internet.

## Worth knowing

- `dist/` holds the whole site, server included. The container has no `node_modules`.
- Astro is told the site's own hostnames (`security.allowedDomains`). Without that, every form answers
  403 behind an HTTPS proxy.
- Lockfiles are made in an empty folder. Made beside `node_modules`, npm drops the packages other
  systems need.
- Fonts are under the SIL Open Font License, with the license beside each one.
