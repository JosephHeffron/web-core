// Adds a page: its file, title, description and, if asked, its menu entry.
//   npm run new-page -- "Our prices"
//   npm run new-page -- "Our prices" --nav Prices --description "What each job costs."
//   npm run new-page -- "Our prices" --astro      a page built from components
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

export const slugify = (text) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * @param {{ root: string, title?: string, slug?: string, nav?: string, description?: string, astro?: boolean }} options
 */
export function newPage({ root, title, slug = slugify(title ?? ''), nav, description, astro }) {
  if (!title?.trim()) throw new Error('Give the page a title: npm run new-page -- "Our prices"')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    throw new Error(`"${slug}" cannot be an address. Use --slug with a-z, 0-9 and hyphens.`)

  const taken = readdirSync(join(root, 'src/pages')).some((f) => f.split('.')[0] === slug)
  const markdown = `src/content/pages/${slug}.md`
  if (taken || existsSync(join(root, markdown)))
    throw new Error(`There is already a page at /${slug}/. Nothing was changed.`)

  const about = description ?? `${title}.`
  const path = astro ? `src/pages/${slug}.astro` : markdown
  const text = astro
    ? `---
import PageLayout from '../layouts/PageLayout.astro'
---

<PageLayout title=${attribute(title)} description=${attribute(about)}>
  <p>Write the page here.</p>
</PageLayout>
`
    : `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(about)}
sample: true
---

Write the page here, then delete the "sample" line above.
`
  writeFileSync(join(root, path), text, { flag: 'wx' })
  const changed = [path]

  if (nav) {
    const file = join(root, 'site.config.json')
    const config = JSON.parse(readFileSync(file, 'utf8'))
    const entry = { label: nav, href: `/${slug}/` }
    // Contact stays last, where people look for it.
    const last = config.nav.at(-1)?.href === '/contact/' ? config.nav.length - 1 : config.nav.length
    config.nav.splice(last, 0, entry)
    writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`)
    changed.push('site.config.json')
  }
  return { url: `/${slug}/`, changed }
}

const attribute = (text) => (/["{}]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`)

if (import.meta.main) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        nav: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        astro: { type: 'boolean' },
      },
    })
    if (positionals.length > 1) throw new Error('Put the title in quotes.')
    const { url, changed } = newPage({ root: process.cwd(), title: positionals[0], ...values })
    console.log(`Added ${url}\n${changed.map((f) => `  ${f}`).join('\n')}`)
    if (changed.length > 1) {
      const { execFileSync } = await import('node:child_process')
      execFileSync('npx', ['prettier', '--write', '--log-level', 'warn', ...changed])
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
