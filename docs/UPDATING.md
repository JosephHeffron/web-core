# Updating the starter

Sites already made are never touched. They are yours to change, and they do not follow the starter.

1. Make the improvement in `core/`, `presets/<name>/files/` or `hosts/<name>/files/`. Shared code lives in
   `core/` only; a preset holds just the files it adds or replaces.
2. After changing a dependency in `core/package.json` or `hosts/*/host.json`, run `npm run locks`.
3. Run `npm test` (seconds), then `npm run verify` (a minute or two). Verify makes four real sites and
   puts each through every check, in a browser. Set `CADDY=/path/to/caddy` if caddy is not installed, or
   the HTTPS step is skipped.
4. Raise `version` in `package.json` and add to `CHANGELOG.md`, with a "Breaking" heading for anything a
   preset or config file must change. Every site records the version it came from in its `package.json`.

To carry a fix into an older site, copy the changed file over by hand and run that site's
`npm run check`.

**New preset:** add `presets/<name>/preset.json` and `presets/<name>/files/`, following `services`.
`config` there overrides `core/site.config.json`, and `guide` lines go into the site's CLAUDE.md. Add it to
`tools/verify.mjs`.
