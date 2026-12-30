# web-core

The starter for new websites. It is not a website itself. First decide which job this is.

**Making a new site:** run `./new-site <name> --preset services|publication|blank` (all options:
`./new-site --help`), then work only in the folder it made and follow the CLAUDE.md there. Do not read
the docs here, audit other repositories, or change anything in this folder.

**Changing the starter:** only when asked to. Follow `docs/UPDATING.md`. Never edit sites already made.

- `core/`: a complete site. Shared code has its only copy here.
- `presets/<name>/files/`, `hosts/<name>/files/`: laid over `core/` when a site is made.
- `tools/`: the command, `verify.mjs`, `update-locks.mjs`. `tests/`: the command's tests.
- Finish with `npm test` and `npm run verify`, and say what ran.
- Keep `core/CLAUDE.md` under 500 words and free of anything about web-core.
