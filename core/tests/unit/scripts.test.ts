import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { checkSite } from '../../scripts/check-site.mjs'
import { newPage, slugify } from '../../scripts/new-page.mjs'

const root = join(import.meta.dirname, '../..')

function copy(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'site-'))
  t.after(() => rmSync(dir, { recursive: true }))
  for (const path of ['site.config.json', 'src/pages', 'src/content'])
    cpSync(join(root, path), join(dir, path), { recursive: true })
  return dir
}

test('new-page writes the page and its menu entry', (t) => {
  const dir = copy(t)
  const before = JSON.parse(readFileSync(join(dir, 'site.config.json'), 'utf8')).nav.length
  const page = newPage({ root: dir, title: "Zoë's “big” test: page", nav: 'Test' })
  assert.equal(page.url, '/zoes-big-test-page/')
  assert.match(
    readFileSync(join(dir, 'src/content/pages/zoes-big-test-page.md'), 'utf8'),
    /^---\ntitle: "Zoë's “big” test: page"\n/,
  )
  const { nav } = JSON.parse(readFileSync(join(dir, 'site.config.json'), 'utf8'))
  assert.equal(nav.length, before + 1)
  assert.ok(nav.some((n: { href: string }) => n.href === page.url))
})

test('new-page never replaces a page, whichever kind it is', (t) => {
  const dir = copy(t)
  assert.throws(() => newPage({ root: dir, title: 'About' }), /already a page/)
  assert.throws(() => newPage({ root: dir, title: 'Contact' }), /already a page/)
  assert.throws(() => newPage({ root: dir, title: 'x', slug: '../x' }), /cannot be an address/)
  assert.throws(() => newPage({ root: dir, title: '' }), /Give the page a title/)
  newPage({ root: dir, title: 'Unusual page', astro: true })
  assert.throws(() => newPage({ root: dir, title: 'Unusual page' }), /already a page/)
})

test('slugify', () => {
  assert.equal(slugify('  Crème & Co. — Prices! '), 'creme-co-prices')
})

test('the site check finds what is broken, and only that', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'site-'))
  t.after(() => rmSync(dir, { recursive: true }))
  mkdirSync(join(dir, 'dist/client/good'), { recursive: true })
  mkdirSync(join(dir, 'src/content'), { recursive: true })
  const config = { url: 'https://site.example.com', contact: { phone: '(555) 555-0100' } }
  writeFileSync(join(dir, 'site.config.json'), JSON.stringify(config))
  const page = (path: string, body: string) => `<html><head><title>${path}</title>
    <meta name="description" content="d"><link rel="canonical" href="https://site.example.com${path}">
    </head><body><h1>t</h1>${body}</body></html>`
  writeFileSync(join(dir, 'dist/client/good/index.html'), page('/good/', '<p id="here"></p>'))
  const home = join(dir, 'dist/client/index.html')

  writeFileSync(home, page('/', '<a href="/good/#here">a</a><a href="https://other.test">b</a>'))
  assert.deepEqual(checkSite({ root: dir }), [])
  assert.equal(checkSite({ root: dir, launch: true }).length, 2)

  const broken: [string, RegExp][] = [
    ['<a href="/gone/">a</a>', /does not exist: \/gone\//],
    ['<a href="/good/#gone">a</a>', /missing part of a page/],
    ['<img src="/gone.png" alt="">', /does not exist: \/gone\.png/],
    ['<img src="data:," >', /without alt/],
    ['<h1>again</h1>', /exactly one <h1>/],
    ['<p style="color:red">x</p>', /security policy/],
    ['<a href="http://other.test">a</a>', /without https/],
    ['<i id="a"></i><b id="a"></b>', /id="a" twice/],
  ]
  for (const [body, expected] of broken) {
    writeFileSync(home, page('/', body))
    const problems = checkSite({ root: dir })
    assert.equal(problems.length, 1, body)
    assert.match(problems[0]!, expected)
  }
})
