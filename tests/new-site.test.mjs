import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { hosts, looks, presets, starter } from '../tools/create.mjs'

const temp = mkdtempSync(join(tmpdir(), 'web-core-'))
after(() => rmSync(temp, { recursive: true }))

const run = (...args) => {
  const { status, stdout, stderr } = spawnSync(join(starter, 'new-site'), args, {
    encoding: 'utf8',
    cwd: temp,
  })
  return { status, stdout, stderr }
}
const read = (...path) => readFileSync(join(temp, ...path), 'utf8')
const json = (...path) => JSON.parse(read(...path))
const every = (dir) => readdirSync(join(temp, dir), { recursive: true })

for (const preset of presets())
  for (const host of hosts())
    test(`makes a ${preset} site for ${host}`, () => {
      const slug = `${preset}-${host}`
      const { status, stdout, stderr } = run(
        slug,
        '--preset',
        preset,
        '--host',
        host,
        '--dest',
        slug,
      )
      assert.equal(status, 0, stderr)
      assert.ok(stdout.includes(`cd ${slug} && npm ci && npm run dev`), stdout)

      const pkg = json(slug, 'package.json')
      const lock = json(slug, 'package-lock.json')
      assert.equal(pkg.name, slug)
      assert.equal(pkg.webCore.preset, preset)
      assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies, 'lockfile matches')
      assert.deepEqual(lock.packages[''].devDependencies, pkg.devDependencies)
      assert.equal(json(slug, 'site.config.json').url, `https://${slug}.example.com`)

      const files = every(slug)
      assert.ok(!files.some((f) => lstatSync(join(temp, slug, f)).isSymbolicLink()), 'no links')
      assert.ok(!files.some((f) => /(^|\/)(node_modules|dist|\.astro|\.env)$/.test(f)))
      const guide = read(slug, 'CLAUDE.md')
      assert.ok(guide.split(/\s+/).length < 500, 'CLAUDE.md stays under 500 words')
      assert.ok(!guide.includes('<!--'))
      const text = files
        .filter((f) => /\.(md|mjs|ts|astro|json|css|yml)$/.test(f) && !f.endsWith('lock.json'))
        .map((f) => read(slug, f))
        .join('\n')
      assert.ok(!text.includes(starter), 'nothing points back to the starter')
      assert.doesNotMatch(text, /heffron|catholic|blueeyes/i)
    })

test('a config file sets everything, and flags win over it', () => {
  writeFileSync(
    join(temp, 'site.json'),
    JSON.stringify({
      slug: 'configured',
      preset: 'services',
      dest: 'configured',
      site: {
        name: "Bo & Sons' “Best”",
        url: 'https://bo.test',
        contact: { phone: '(555) 555-0123' },
        layout: { mobileActions: false },
      },
      theme: { action: '#112233' },
    }),
  )
  const { status, stderr } = run('--config', 'site.json', '--phone', '(555) 555-0199')
  assert.equal(status, 0, stderr)
  const config = json('configured', 'site.config.json')
  assert.equal(config.name, "Bo & Sons' “Best”")
  assert.equal(config.contact.phone, '(555) 555-0199')
  assert.equal(config.layout.header, 'bar', 'what is not given keeps its default')
  assert.equal(config.layout.mobileActions, false)
  assert.match(read('configured', 'src/theme/theme.css'), /--color-action: #112233;/)
  assert.match(read('configured', 'src/theme/theme.css'), /--color-action-hover: #ffd763;/)
})

test('never touches anything that is already there', () => {
  mkdirSync(join(temp, 'mine'))
  writeFileSync(join(temp, 'mine/keep.txt'), 'keep')
  mkdirSync(join(temp, 'empty'))
  symlinkSync(join(temp, 'nowhere'), join(temp, 'dangling'))
  for (const dest of ['mine', 'empty', 'dangling']) {
    const { status, stderr } = run('site', '--dest', dest)
    assert.equal(status, 1)
    assert.match(stderr, /already exists\. Nothing was changed/)
  }
  assert.deepEqual(readdirSync(join(temp, 'mine')), ['keep.txt'])
  assert.deepEqual(readdirSync(join(temp, 'empty')), [])
})

test('refuses bad input and leaves nothing behind', () => {
  const before = readdirSync(temp).sort()
  const cases = [
    [['../escape'], /cannot be a folder name/],
    [['Upper'], /cannot be a folder name/],
    [['a--b'], /cannot be a folder name/],
    [['a', 'b'], /Only one site/],
    [['x', '--preset', 'bakery'], /no preset "bakery"\. Choose: blank, docs, event/],
    [['x', '--host', '../presets'], /no host/],
    [['x', '--url', 'example.com'], /not an address/],
    [['x', '--url', 'https://a.test/path'], /only https:\/\/ and the domain/],
    [['x', '--email', 'nobody'], /not an email/],
    [['x', '--phone', '12'], /not a phone/],
    [['x', '--name', ' '], /site\.name is empty/],
    [['x', '--dest', join(starter, 'sites/x')], /inside web-core/],
    [['x', '--wat'], /Unknown option '--wat'/],
    [['--config', 'missing.json'], /Could not read/],
  ]
  for (const [args, expected] of cases) {
    const { status, stderr } = run(...args)
    assert.equal(status, 1, args.join(' '))
    assert.match(stderr, expected)
  }
  const config = (data) => {
    writeFileSync(join(temp, 'bad.json'), JSON.stringify(data))
    const { status, stderr } = run('--config', 'bad.json')
    rmSync(join(temp, 'bad.json'))
    assert.equal(status, 1)
    return stderr
  }
  assert.match(config({ slug: 'x', presets: 'services' }), /unknown setting "presets"/)
  assert.match(config({ slug: 'x', site: { phone: '1' } }), /site has an unknown setting "phone"/)
  assert.match(config({ slug: 'x', theme: { brand: '#112233' } }), /no color "brand"/)
  assert.match(config({ slug: 'x', theme: { action: 'red' } }), /like #1d4fd7/)
  assert.deepEqual(readdirSync(temp).sort(), before)
})

test('accepts the long dash that phones type', () => {
  const { status, stderr } = run('dashed', '–preset', 'services', '—dest', 'dashed')
  assert.equal(status, 0, stderr)
  assert.equal(json('dashed', 'package.json').webCore.preset, 'services')
})

test('--git makes a first commit', () => {
  const env = ['GIT_AUTHOR', 'GIT_COMMITTER'].flatMap((w) => [
    [`${w}_NAME`, 'Test'],
    [`${w}_EMAIL`, 'test@example.com'],
  ])
  Object.assign(process.env, Object.fromEntries(env))
  const { status, stderr } = run('tracked', '--git', '--dest', 'tracked')
  assert.equal(status, 0, stderr)
  const log = spawnSync('git', ['log', '--format=%s'], {
    cwd: join(temp, 'tracked'),
    encoding: 'utf8',
  })
  assert.equal(log.stdout.trim(), 'Start Tracked from web-core')
})

test('the example config in the docs works', () => {
  const { status, stderr } = run(
    '--config',
    join(starter, 'docs/example-site.json'),
    '--dest',
    'ex',
  )
  assert.equal(status, 0, stderr)
  assert.ok(existsSync(join(temp, 'ex/src/pages/quote.astro')))
})

test('the lockfiles install on every system, not just the one that wrote them', () => {
  for (const file of ['core/package-lock.json', 'hosts/vercel/package-lock.json']) {
    const { packages } = JSON.parse(readFileSync(join(starter, file), 'utf8'))
    const names = Object.keys(packages)
    for (const [path, { optionalDependencies = {} }] of Object.entries(packages)) {
      const native = Object.keys(optionalDependencies).filter((name) =>
        /(linux-x64-(gnu|musl)|linux-arm64-gnu|darwin-arm64|win32-x64)/.test(name),
      )
      for (const name of native) {
        assert.ok(
          names.some((n) => n.endsWith(`node_modules/${name}`)),
          `${file}: ${path} is missing ${name}; run npm run locks`,
        )
      }
    }
  }
})

test('two sites on one server get different container names', () => {
  for (const slug of ['first-site', 'second-site']) {
    assert.equal(run(slug, '--dest', slug).status, 0)
    const compose = readFileSync(join(temp, slug, 'deploy/compose.yml'), 'utf8')
    assert.match(compose, new RegExp(`^name: ${slug}$`, 'm'))
  }
})

test('every generated CLAUDE.md stays under 500 words', () => {
  for (const preset of presets()) {
    assert.equal(run(`words-${preset}`, '--preset', preset, '--dest', `words-${preset}`).status, 0)
    const words = readFileSync(join(temp, `words-${preset}`, 'CLAUDE.md'), 'utf8').split(/\s+/)
    assert.ok(words.length < 500, `${preset}: ${words.length} words`)
  }
})

test('every look sets the same names, and can be put on any preset', () => {
  const names = (file) =>
    [
      ...new Set([...readFileSync(file, 'utf8').matchAll(/^\s+(--[\w-]+):/gm)].map((m) => m[1])),
    ].sort()
  const expected = names(join(starter, 'core/src/theme/theme.css'))
  for (const look of looks().filter((l) => l !== 'plain')) {
    assert.deepEqual(names(join(starter, 'looks', look, 'theme.css')), expected, look)
    const fonts = readdirSync(join(starter, 'looks', look, 'fonts'))
    assert.ok(fonts.includes('card.ttf') && fonts.includes('OFL-card.txt'), look)
  }
  assert.equal(
    run('dressed', '--preset', 'shop', '--look', 'journal', '--dest', 'dressed').status,
    0,
  )
  const theme = readFileSync(join(temp, 'dressed/src/theme/theme.css'), 'utf8')
  assert.equal(theme, readFileSync(join(starter, 'looks/journal/theme.css'), 'utf8'))
  assert.equal(json('dressed', 'package.json').webCore.look, 'journal')
  assert.ok(!existsSync(join(temp, 'dressed/src/theme/look.json')))
  assert.match(run('odd', '--look', 'neon').stderr, /no look "neon"/)
})

test('the launch check knows the example address', () => {
  assert.equal(run('bistro', '--preset', 'restaurant', '--dest', 'bistro').status, 0)
  const { street } = json('bistro', 'site.config.json').contact.address
  assert.ok(readFileSync(join(starter, 'core/scripts/check-site.mjs'), 'utf8').includes(street))
})
