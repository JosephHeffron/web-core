# Working on this site

Astro 7, plain CSS and TypeScript on Node 22 (npm). Static pages; only `/form-result/` runs on the
server. Add no UI framework unless asked.

## Commands

```sh
npm run dev                             # http://localhost:4321, forms in demo mode
npm run check                           # format, lint, types, unit tests, build, links
npm run e2e                             # browser tests on the last build; run after check
npm run format                          # fixes formatting
npm run new-page -- "Prices" --nav Prices
npm run check:launch                    # lists starter text and example details still here
```

Agents: dev runs in the background; end it with `npx astro dev stop`. Finish a change with `npm run check`; add `npm run e2e` for layout, menu or form changes.

## Where things are

- `site.config.json`: name, address, logo, contact details, menus, main button. Pages read it
  through `src/lib/site.ts`. Never type a name, phone number or email into a page.
- `src/theme/theme.css`: every color, font, size, space, corner and breakpoint.
- `src/content/pages/*.md`: one file per text page. The file name is the address.
- `src/pages/*.astro`: pages built from components. `index.astro` is the home page.
- `src/forms.ts`: the fields of each form. Validation, server and page follow from it.
- `src/server/deliver.ts`: the one function that sends a form message.

<!-- preset -->

- `deploy/README.md`: going live. Never deploy unless asked.

## Components (`src/components/`)

Read a file's props before using it.

Layouts `BaseLayout` (title, description, noindex, image, schema) and `PageLayout`. Then `Hero`,
`PageHeader`, `ServiceList` (rows or cards), `ArticleList` (covers or index), `Faq`,
`CallToAction`, `Button`, `Form`, `Notice`, `ContactLinks`, and `Todo` for facts only the owner has.
Shared classes in `src/theme/base.css`: `wrap`, `section`, `section-head`, `prose`, `lede`, `actions`.

## Common changes

- **Look:** change `theme.css` first. Write colors as `#rrggbb`; a test checks that text stays
  readable. A new font goes in `src/theme/fonts/` with its license. `card.ttf` there draws the link
  preview.
- **Logo:** put it in `public/` and set `logo` in `site.config.json`.
- **Page:** `npm run new-page` (add `--astro` for a page of components). The sitemap follows by itself.
- **Images:** import from `src/` and use `<Image>` from `astro:assets`, always with `alt`.

## Rules

- Never invent reviews, prices, licenses or people. Use `<Todo>` and tell the owner.
- Remove `sample: true` from a content file only once its text is really the owner's.
- A form may say "sent" only when `deliver()` returns `delivered`.
- Secrets go in `.env`, read through `astro:env/server`. Nothing secret under `src/`.
- No inline `style="..."` or `onclick`: the security policy blocks them.
- Colors, sizes and media queries come from `theme.css`: `var(--space-4)`, `@media (--wide)`.

Read only what the task needs, reuse before adding, and report changed files and check results.
