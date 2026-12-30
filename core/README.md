# This website

```sh
npm ci
npm run dev       # http://localhost:4321
```

Needs Node 22.23.4 or newer. No account, database or key is needed.

| To change                               | Edit                     |
| --------------------------------------- | ------------------------ |
| Name, domain, phone, menus, main button | `site.config.json`       |
| Colors, fonts, spacing                  | `src/theme/theme.css`    |
| Text pages                              | `src/content/pages/*.md` |
| Home page                               | `src/pages/index.astro`  |
| Form fields                             | `src/forms.ts`           |

Add a page with `npm run new-page -- "Prices" --nav Prices`.

Test with `npm run check`, then `npm run e2e` (the first time, run `npx playwright install chromium`).
Run the built site with `npm run build && npm start`.

Forms send to the address in `.env` (see `.env.example`). Until that is set they tell visitors to
call or email instead. While you run `npm run dev` they are a demo and send nothing.

To put the site live, follow [deploy/README.md](deploy/README.md).
