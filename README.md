# web-core

A starter for websites you own outright. One command makes a complete, independent site: no link back
to this folder, no account, database or key needed to run it. Needs Node 22.23.4 or newer.

## Make a site

```sh
./new-site northline --preset services       # makes ../northline
cd ../northline && npm ci && npm run dev     # http://localhost:4321
```

| Preset        | For                                  | Adds to the core                                         |
| ------------- | ------------------------------------ | -------------------------------------------------------- |
| `blank`       | Anything (the default)               | Home, about, contact, privacy                            |
| `services`    | Trades and other local businesses    | Service pages, areas, questions, quote request, call bar |
| `publication` | Magazines, blogs, newsletters        | Articles, topics, RSS feed, light and dark theme         |
| `portfolio`   | Designers, photographers, makers     | Projects with large pictures and case studies            |
| `restaurant`  | Restaurants, cafés, bars             | Menu, opening hours, directions, table requests          |
| `event`       | A conference, festival, workshop     | One long page: date, schedule, speakers, tickets         |
| `nonprofit`   | Churches, charities, clubs           | What you do, what is on, giving, volunteering            |
| `launch`      | An app or product                    | What it does, pricing, changes, waitlist                 |
| `docs`        | Help centers and manuals             | Grouped pages, side menu, search                         |
| `shop`        | A few products, sold by payment link | Product pages with a payment link, or orders by message  |

Every preset has its own look (colors, type, shapes). `--look` swaps it for another: `plain`, `atelier`,
`commons`, `counter`, `journal`, `manual`, `poster`, `signal`, `table` or `workshop`. `./new-site --help`
says what each one is like.

Other options: `--look --name --url --phone --email --tagline --dest --host node|vercel --install --git`.
For no typing at all, copy [docs/example-site.json](docs/example-site.json), edit it and run
`./new-site --config my-site.json`. On Windows, write `node new-site` in place of `./new-site`.

By hand, without the command: `cp -R core ../my-site`, then delete `node_modules` and `dist` from the
copy if they are there, set `name` in `package.json` and in `deploy/compose.yml`, and edit
`site.config.json`.

## Then, inside the site

| Step      | Do                                                                                      |
| --------- | --------------------------------------------------------------------------------------- |
| Customize | `site.config.json` (name, contact, menus), `src/theme/theme.css` (look), `src/content/` |
| Add pages | `npm run new-page -- "Prices" --nav Prices`                                             |
| Test      | `npm run check`, then `npm run e2e` (first time: `npx playwright install chromium`)     |
| Build     | `npm run build && npm start`                                                            |
| Launch    | `npm run check:launch` lists leftover starter text; then follow `deploy/README.md`      |

## Hand it to Claude Code

Open the new site's folder, not this one, and paste the [project brief](docs/PROJECT_BRIEF.md). Each site
has its own short CLAUDE.md, so nothing needs explaining again.

## More

- [docs/OPTIONS.md](docs/OPTIONS.md): form delivery, Vercel, and what was left out
- [docs/DECISIONS.md](docs/DECISIONS.md): why it is built this way, and what came from where
- [docs/UPDATING.md](docs/UPDATING.md): improving the starter, adding a preset
- [CHANGELOG.md](CHANGELOG.md)
