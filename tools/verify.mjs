// Proves the starter works: makes real sites in a temporary folder and puts each through every
// check it ships with, in a browser. Takes two to three minutes. Run it before changing a version.
//   npm run verify
//   npm run verify -- --only shop,docs     only these presets, while working on them
//   npm run verify -- --keep               leaves the sites there to look at
import { execFile, execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { promisify } from 'node:util'
import { create, presets, starter } from './create.mjs'

const temp = mkdtempSync(join(tmpdir(), 'web-core-verify-'))
const at = (...path) => join(temp, ...path)
const run = promisify(execFile)
const BUILT = /(^|\/)(node_modules|dist|\.astro|\.git|test-results)(\/|$)/
const results = []

async function step(name, work) {
  const start = Date.now()
  try {
    const note = await work()
    results.push(true)
    console.log(
      `  ok    ${name}${note ? ` (${note})` : ''}  ${((Date.now() - start) / 1000).toFixed(1)}s`,
    )
  } catch (error) {
    results.push(false)
    const detail = [error.message, error.stdout, error.stderr].filter(Boolean).join('\n')
    console.log(`  FAIL  ${name}\n${detail.split('\n').slice(-60).join('\n')}`)
  }
}
const expect = (condition, message) => {
  if (!condition) throw new Error(message)
}
const npm = (cwd, args, env = {}) =>
  run('npm', args, { cwd, env: { ...process.env, ...env }, maxBuffer: 1e8 })

/** Starts at most four at a time, so a small machine is not swamped. Settles like `Promise.all`. */
async function inTurn(list, work) {
  const running = new Set()
  const all = []
  for (const item of list) {
    if (running.size >= 4) await Promise.race(running)
    const task = Promise.resolve(work(item))
    const slot = task.then(
      () => running.delete(slot),
      () => running.delete(slot),
    )
    running.add(slot)
    all.push(task)
  }
  await Promise.allSettled(all)
  return all
}

/** Does the same on all sites at once, and lets every one finish so none is left running. */
async function onEvery(work) {
  const done = await Promise.allSettled(await inTurn(sites, work))
  const bad = done.flatMap((d, i) =>
    d.status === 'rejected' ? [`${sites[i]}: ${d.reason.message}\n${d.reason.stdout ?? ''}`] : [],
  )
  if (bad.length) throw new Error(bad.join('\n'))
}

const sources = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((f) => !BUILT.test(f) && lstatSync(join(dir, f)).isFile())
    .sort()
const fingerprint = (dir) => {
  const hash = createHash('sha256')
  for (const file of sources(dir)) hash.update(file).update(readFileSync(join(dir, file)))
  return hash.digest('hex')
}
const htmlOf = (site) => {
  const dir = at(site, 'dist/client')
  return readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith('.html'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n')
}

const starterBefore = fingerprint(starter)
const only = process.argv[process.argv.indexOf('--only') + 1]?.split(',')
const wanted = process.argv.includes('--only') ? only : presets()
// Two presets carry the checks further down, under names of their own.
const others = presets().filter((p) => !['blank', 'services', 'publication'].includes(p))
const sites = [
  ...['copied', 'northline', 'fieldnotes', 'onvercel'],
  ...others.filter((p) => wanted.includes(p)),
]

await step(`make ${sites.length} sites: a plain copy, the presets, one for Vercel`, () => {
  cpSync(join(starter, 'core'), at('copied'), {
    recursive: true,
    filter: (f) => !['node_modules', 'dist', '.astro', 'test-results'].includes(basename(f)),
  })
  create({ slug: 'northline', preset: 'services', dest: at('northline') })
  create({ slug: 'fieldnotes', preset: 'publication', dest: at('fieldnotes') })
  create({ slug: 'onvercel', preset: 'services', host: 'vercel', dest: at('onvercel') })
  for (const preset of others)
    if (sites.includes(preset)) create({ slug: preset, preset, dest: at(preset) })
})
await step('install each from its lockfile', () =>
  onEvery((site) => npm(at(site), ['ci', '--no-audit', '--no-fund', '--prefer-offline'])),
)

const otherBefore = fingerprint(at('fieldnotes'))
await step('rebrand the services site and add a page', async () => {
  const file = at('northline/site.config.json')
  const config = JSON.parse(readFileSync(file, 'utf8'))
  config.name = 'Harbor Joinery'
  config.contact = { ...config.contact, phone: '(555) 555-0177', email: 'desk@harbor.example.org' }
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`)
  const theme = at('northline/src/theme/theme.css')
  const css = readFileSync(theme, 'utf8')
  writeFileSync(theme, css.replace('--color-band: #0e3b40', '--color-band: #4a1730'))
  await npm(at('northline'), ['run', 'new-page', '--', 'Our prices', '--nav', 'Prices'])
})

await step('format, lint, types, unit tests, build and links, on every site', () =>
  onEvery((site) => npm(at(site), ['run', 'check'])),
)
// Everything below reads what was just built.
if (results.includes(false)) finish()

await step('the new name, phone and page are everywhere, the old ones nowhere', () => {
  const html = htmlOf('northline')
  const pages = html.split('<!DOCTYPE html>').length - 1
  expect(html.split('tel:+15555550177').length > pages, 'the new phone is missing from a page')
  for (const old of ['555-0100', 'hello@northline', 'Northline<', '#0e3b40', 'My Site'])
    expect(!html.includes(old), `"${old}" is still on a page`)
  expect(html.includes('href="/our-prices/"'), 'the new page is not in the menu')
  const map = readFileSync(at('northline/dist/client/sitemap.xml'), 'utf8')
  expect(map.includes('/our-prices/') && !map.includes('/404'), 'the sitemap is wrong')
  return `${pages} pages`
})
await step('the other site and the starter did not change', () => {
  expect(fingerprint(at('fieldnotes')) === otherBefore, 'fieldnotes changed')
  expect(fingerprint(starter) === starterBefore, 'web-core changed')
})
await step('sites stand alone: no links, and no path back to the starter', () => {
  for (const site of sites)
    for (const file of sources(at(site))) {
      expect(!lstatSync(at(site, file)).isSymbolicLink(), `${site}/${file} is a link`)
      expect(!readFileSync(at(site, file)).includes(starter), `${site}/${file} names the starter`)
    }
})
await step('a second site with the same name is refused', () => {
  try {
    create({ slug: 'fieldnotes', dest: at('fieldnotes') })
  } catch (error) {
    expect(/already exists/.test(error.message), error.message)
    expect(fingerprint(at('fieldnotes')) === otherBefore, 'the first one changed')
    return
  }
  throw new Error('it was not refused')
})

const tested = sites.filter((site) => site !== 'onvercel')
await inTurn(tested, (site) =>
  step(`browser tests: ${site}`, async () => {
    const { stdout } = await run(
      'npx',
      ['playwright', 'test', '--trace', 'off', '--workers', '2'],
      {
        cwd: at(site),
        env: { ...process.env, E2E_PORT: String(4500 + 10 * sites.indexOf(site)) },
        maxBuffer: 1e8,
      },
    )
    return stdout.match(/\d+ passed/)?.[0]
  }),
)

await step('Vercel build: pages, sitemap and the form function', async () => {
  await npm(at('onvercel'), ['run', 'build'], { VERCEL: '1' })
  const out = at('onvercel/.vercel/output')
  for (const file of ['static/index.html', 'static/sitemap.xml', 'static/robots.txt'])
    expect(existsSync(join(out, file)), `${file} is missing`)
  const functions = readdirSync(join(out, 'functions'))
  expect(
    functions.some((f) => f.endsWith('.func')),
    'there is no function for the form',
  )
  expect(
    JSON.stringify(readFileSync(join(out, 'config.json'), 'utf8')).includes('form-result'),
    'no route',
  )
})

await step('dev mode: pages load and the forms are a demo', async () => {
  const cwd = at('fieldnotes')
  const origin = 'http://localhost:4392'
  // Under a coding agent `astro dev` moves to the background, so it is stopped by its own command.
  const dev = spawn('npx', ['astro', 'dev', '--port', '4392'], { cwd, stdio: 'ignore' })
  const get = (path, init) => fetch(origin + path, { ...init, signal: AbortSignal.timeout(10_000) })
  try {
    let home
    for (let i = 0; i < 30 && !home; i++)
      home = await get('/').catch(() => new Promise((next) => setTimeout(next, 500)))
    expect(home?.ok, `the home page answered ${home?.status ?? 'nothing'}`)
    const sent = await get('/form-result/', {
      method: 'POST',
      headers: { origin, accept: 'application/json' },
      body: new URLSearchParams({
        form: 'contact',
        name: 'A',
        email: 'a@example.com',
        message: 'x',
      }),
    })
    const text = await sent.text()
    expect(text.includes('"state":"demo"'), `the form answered:\n${text.slice(0, 500)}`)
  } finally {
    await run('npx', ['astro', 'dev', 'stop'], { cwd }).catch(() => {})
    dev.kill()
  }
})

let caddy = process.env.CADDY ?? 'caddy'
try {
  execFileSync(caddy, ['version'], { stdio: 'ignore' })
} catch {
  caddy = null
  console.log('  skip  behind Caddy with HTTPS: no caddy here (set CADDY=/path/to/caddy)')
}
if (caddy)
  await step('the build alone, behind Caddy with HTTPS: headers, forms, foreign posts, limit', () =>
    proxied(caddy),
  )

/** The site's own Caddy block, with a private certificate and a spare port. */
async function proxied(caddy) {
  const { stdout } = await run('node', ['scripts/caddy.mjs', '4391'], { cwd: at('northline') })
  const host = 'northline.example.com'
  const block = stdout.replace(/^(\S+) \{/gm, '$1:4390 {\n\ttls internal')
  writeFileSync(
    at('Caddyfile'),
    `{\n\tadmin off\n\tauto_https disable_redirects\n\tskip_install_trust\n\tstorage file_system ${at('caddy')}\n}\n${block}`,
  )
  // The build alone, away from node_modules, as in the container.
  cpSync(at('northline/dist'), at('deployed/dist'), { recursive: true })
  const server = spawn('node', ['dist/server/entry.mjs'], {
    cwd: at('deployed'),
    env: { ...process.env, HOST: '127.0.0.1', PORT: '4391', FORM_DELIVERY: 'demo' },
  })
  const proxy = spawn(caddy, ['run', '--config', at('Caddyfile'), '--adapter', 'caddyfile'])
  const curl = async (path, ...args) =>
    (
      await run('curl', [
        ...['-sk', '-i', '--max-time', '10', '--retry', '10', '--retry-connrefused'],
        ...['--retry-delay', '1', '--noproxy', host, '--resolve', `${host}:4390:127.0.0.1`],
        ...args,
        `https://${host}:4390${path}`,
      ])
    ).stdout
  try {
    const home = await curl('/')
    expect(home.startsWith('HTTP/2 200'), home.slice(0, 300))
    for (const header of [
      'strict-transport-security',
      'x-frame-options: DENY',
      'x-content-type-options: nosniff',
      'content-security-policy',
    ])
      expect(home.toLowerCase().includes(header.toLowerCase()), `no ${header}`)
    const post = (origin, ...more) =>
      curl(
        '/form-result/',
        ...['-H', `origin: ${origin}`, '-H', 'accept: application/json', ...more],
        ...['--data-raw', 'form=contact&name=A&email=a@example.com&message=x'],
      )
    const own = await post(`https://${host}:4390`)
    expect(own.includes('"state":"demo"'), `the site refused its own form:\n${own}`)
    // A made-up address must not get anyone past the limit on repeated posts.
    let last = ''
    for (let i = 1; i <= 12 && !last.startsWith('HTTP/2 429'); i++)
      last = await post(`https://${host}:4390`, '-H', `x-forwarded-for: 203.0.113.${i}`)
    expect(last.startsWith('HTTP/2 429'), `a faked address got past the limit:\n${last}`)
    const foreign = await post('https://elsewhere.example')
    expect(foreign.startsWith('HTTP/2 403'), `a foreign post got in:\n${foreign}`)
  } finally {
    server.kill()
    proxy.kill()
  }
}

finish()

function finish() {
  if (process.argv.includes('--keep')) console.log(`\nThe sites are in ${temp}`)
  else rmSync(temp, { recursive: true })
  const failed = results.filter((ok) => !ok).length
  console.log(
    failed ? `\n${failed} of ${results.length} failed.` : `\nAll ${results.length} passed.`,
  )
  process.exit(failed ? 1 : 0)
}
