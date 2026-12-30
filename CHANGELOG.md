# Changelog

## 1.1.0 (2026-12-30)

- Seven presets: `portfolio`, `restaurant`, `event`, `nonprofit`, `launch`, `docs` and `shop`.
- Looks: ten themes chosen by name with `--look`. Each preset names its own.
- Sections for any site: `Section`, `Gallery`, `Reviews`, `Plans`, `PriceList`, `People` and `Visit`.
- Forms can ask for a date, and refuse one that has passed.
- `check:launch` also finds the example street address.
- `npm run verify` tests every preset, four at a time; `--only a,b` tests some.

Breaking, for your own presets only: a theme now lives in `looks/<name>/`, and `preset.json` names it with
`"look"`. Sites already made are not affected.

## 1.0.0 (2026-12-30)

First version: the core site, `services` and `publication` presets, Node and Vercel hosts, the `new-site`
command, and `npm run verify`.
