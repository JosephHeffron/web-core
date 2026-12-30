// Makes a site from core/ and, if asked, a preset and a host. Has no dependencies, so it
// works in a fresh clone.
import { randomUUID } from 'node:crypto'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'

export const starter = resolve(import.meta.dirname, '..')

/** Never copied: made by tools, or private to the machine. */
const SKIP = new Set([
  'node_modules',
  'dist',
  '.astro',
  '.vercel',
  '.git',
  '.env',
  '.DS_Store',
  'playwright-report',
  'test-results',
  'settings.local.json',
  'look.json',
])

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const save = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
const folders = (dir) => readdirSync(join(starter, dir)).sort()

export const presets = () => ['blank', ...folders('presets')]
export const looks = () => ['plain', ...folders('looks')]
/** What a preset or look is for, in one line. */
export const describe = (dir, name) =>
  json(join(starter, dir, name, `${dir.slice(0, -1)}.json`)).description
export const hosts = () => ['node', ...folders('hosts')]

const fail = (message) => {
  throw new Error(message)
}
const oneOf = (what, value, choices) =>
  choices.includes(value) || fail(`There is no ${what} "${value}". Choose: ${choices.join(', ')}.`)
const onlyKeys = (what, object, allowed) => {
  if (typeof object !== 'object' || !object || Array.isArray(object)) fail(`${what} must be {...}.`)
  for (const key of Object.keys(object))
    allowed.includes(key) ||
      fail(`${what} has an unknown setting "${key}". Known: ${allowed.join(', ')}.`)
}

/** "north-line" → "North Line" */
const titleCase = (slug) =>
  slug.replace(/(^|-)([a-z0-9])/g, (_, dash, c) => (dash && ' ') + c.toUpperCase())

/** Checks everything before a single file is written. */
export function plan(options) {
  const { slug, preset = 'blank', host = 'node', site = {}, theme = {} } = options
  if (!slug) fail('Give the site a folder name: ./new-site northline --preset services')
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug) || slug.length > 60)
    fail(
      `"${slug}" cannot be a folder name. Use a-z, 0-9 and single hyphens, starting with a letter.`,
    )
  oneOf('preset', preset, presets())
  oneOf('host', host, hosts())
  if (options.look) oneOf('look', options.look, looks())

  const base = json(join(starter, 'core/site.config.json'))
  onlyKeys('site', site, [...Object.keys(base), 'extraHosts'])
  if (site.contact) onlyKeys('site.contact', site.contact, Object.keys(base.contact))
  if (site.layout) onlyKeys('site.layout', site.layout, Object.keys(base.layout))
  for (const key of ['name', 'tagline', 'description'])
    if (key in site && (typeof site[key] !== 'string' || !site[key].trim()))
      fail(`site.${key} is empty.`)

  const url = site.url ?? `https://${slug}.example.com`
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    fail(`"${url}" is not an address. Use https://yourdomain.com`)
  }
  if (!/^https?:$/.test(parsed.protocol) || parsed.origin !== url)
    fail(`"${url}" should be only https:// and the domain, such as ${parsed.origin}`)
  const { email, phone } = site.contact ?? {}
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fail(`"${email}" is not an email address.`)
  if (phone && phone.replace(/\D/g, '').length < 7) fail(`"${phone}" is not a phone number.`)

  const presetDir = preset === 'blank' ? null : join(starter, 'presets', preset)
  const hostDir = host === 'node' ? null : join(starter, 'hosts', host)
  const presetConfig = presetDir ? json(join(presetDir, 'preset.json')) : null
  const look = options.look ?? presetConfig?.look ?? 'plain'
  const lookDir = look === 'plain' ? null : join(starter, 'looks', look)
  const themeFile = join(lookDir ?? join(starter, 'core/src/theme'), 'theme.css')
  const css = readFileSync(themeFile, 'utf8')
  for (const [name, value] of Object.entries(theme)) {
    if (!new RegExp(`--color-${name.replace(/[^\w-]/g, '')}:`).test(css) || /[^\w-]/.test(name)) {
      const known = [...new Set([...css.matchAll(/--color-([\w-]+):/g)].map((m) => m[1]))]
      fail(`theme has no color "${name}". Known: ${known.join(', ')}.`)
    }
    if (!/^#[0-9a-f]{6}$/i.test(value)) fail(`theme.${name} must be a color like #1d4fd7.`)
  }

  const dest = resolve(options.dest ?? join(starter, '..', slug))
  const inside = relative(starter, dest)
  if (
    inside === '' ||
    (!inside.startsWith(`..${sep}`) && inside !== '..' && resolve(inside) !== inside)
  )
    fail(`${dest} is inside web-core. Sites live outside it.`)
  // lstat, so a dangling link counts as something being there.
  if (lstatSync(dest, { throwIfNoEntry: false }))
    fail(`${dest} already exists. Nothing was changed. Choose another name or --dest.`)

  const config = {
    ...base,
    ...presetConfig?.config,
    name: titleCase(slug),
    ...site,
    url,
    contact: {
      ...base.contact,
      ...presetConfig?.config.contact,
      email: `hello@${slug}.example.com`,
      ...site.contact,
    },
    layout: { ...base.layout, ...presetConfig?.config.layout, ...site.layout },
  }
  const guide = presetConfig?.guide
  return { slug, preset, look, host, dest, config, theme, presetDir, lookDir, hostDir, guide }
}

export function create(options) {
  const site = plan(options)
  const { slug, preset, look, host, dest, config, theme, presetDir, lookDir, hostDir, guide } = site
  mkdirSync(dirname(dest), { recursive: true })
  // Built beside its final place, then moved there in one step: a failure leaves nothing behind.
  const work = join(dirname(dest), `.${slug}-${randomUUID()}`)
  const copy = (from, to = work) =>
    cpSync(from, to, {
      recursive: true,
      filter: (path) => {
        if (from !== path && SKIP.has(basename(path))) return false
        if (lstatSync(path).isSymbolicLink()) fail(`${path} is a link. Sites hold only real files.`)
        return true
      },
    })
  try {
    copy(join(starter, 'core'))
    if (presetDir) copy(join(presetDir, 'files'))
    if (lookDir) copy(lookDir, join(work, 'src/theme'))
    if (hostDir) copy(join(hostDir, 'files'))

    save(join(work, 'site.config.json'), config)
    writePackage(work, { slug, preset, look, hostDir })
    if (Object.keys(theme).length) recolor(work, theme)
    const compose = join(work, 'deploy/compose.yml')
    if (existsSync(compose)) {
      const text = readFileSync(compose, 'utf8')
      if (!/^name: my-site$/m.test(text)) fail('core/deploy/compose.yml has lost its name line.')
      writeFileSync(compose, text.replace(/^name: my-site$/m, `name: ${slug}`))
    }
    {
      const file = join(work, 'CLAUDE.md')
      const marker = '<!-- preset -->'
      const text = readFileSync(file, 'utf8')
      if (!text.includes(marker)) fail(`core/CLAUDE.md has lost its ${marker} line.`)
      writeFileSync(file, text.replace(marker, (guide ?? []).map((line) => `- ${line}`).join('\n')))
    }
    // Checked again: a rename onto an empty folder would succeed without a word.
    if (lstatSync(dest, { throwIfNoEntry: false })) fail(`${dest} appeared meanwhile.`)
    renameSync(work, dest)
  } catch (error) {
    rmSync(work, { recursive: true, force: true })
    throw error
  }
  return { dest, preset, look, host, name: config.name }
}

function writePackage(work, { slug, preset, look, hostDir }) {
  const file = join(work, 'package.json')
  const pkg = json(file)
  pkg.name = slug
  pkg.webCore = { version: json(join(starter, 'package.json')).version, preset, look }
  const lockFile = join(work, 'package-lock.json')
  if (hostDir) {
    const host = json(join(hostDir, 'host.json'))
    Object.assign(pkg.dependencies, host.dependencies)
    for (const path of host.remove) rmSync(join(work, path))
    for (const script of host.removeScripts) delete pkg.scripts[script]
    cpSync(join(hostDir, 'package-lock.json'), lockFile)
  }
  pkg.dependencies = Object.fromEntries(Object.entries(pkg.dependencies).sort())
  save(file, pkg)
  const lock = json(lockFile)
  lock.name = lock.packages[''].name = slug
  save(lockFile, lock)
}

/** Sets light colors. A dark block keeps its own. */
function recolor(work, theme) {
  const file = join(work, 'src/theme/theme.css')
  let css = readFileSync(file, 'utf8')
  for (const [name, value] of Object.entries(theme))
    css = css.replace(
      new RegExp(`(--color-${name}:\\s*)#[0-9a-fA-F]{6}`),
      `$1${value.toLowerCase()}`,
    )
  writeFileSync(file, css)
}
