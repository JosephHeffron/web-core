// Reads the built site the way a visitor would and reports what is wrong with it.
//   node scripts/check-site.mjs            broken links, missing files, page basics
//   node scripts/check-site.mjs --launch   also anything left over from the starter
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'node-html-parser'
import { isPlaceholderHost } from './sitemap.mjs'

export function checkSite({ root, launch = false }) {
  const problems = []
  const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'))
  const origin = new URL(config.url).origin
  // Vercel's adapter writes its files somewhere else.
  const dir = [join(root, 'dist/client'), join(root, '.vercel/output/static')].find(existsSync)
  if (!dir) return ['There is no built site. Run `npm run build` first.']

  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))
  const docs = new Map(
    files.map((file) => {
      const path = `/${file.replaceAll('\\', '/')}`.replace(/\/index\.html$/, '/')
      return [path, parse(readFileSync(join(dir, file), 'utf8'))]
    }),
  )

  /** The built page or file behind a path, or null. */
  const find = (path) => {
    if (docs.has(path)) return path
    const file = join(dir, decodeURIComponent(path))
    if (existsSync(file) && statSync(file).isFile()) return path
    // The one address answered by the server.
    return path === '/form-result/' ? path : null
  }

  const titles = new Map()
  for (const [path, doc] of docs) {
    const say = (text) => problems.push(`${path}  ${text}`)
    const content = (selector) => doc.querySelector(selector)?.getAttribute('content')?.trim()

    if (doc.querySelectorAll('h1').length !== 1) say('needs exactly one <h1>')
    if (!content('meta[name=description]')) say('has no description')
    const title = doc.querySelector('title')?.text
    if (titles.has(title)) say(`has the same title as ${titles.get(title)}`)
    titles.set(title, path)

    if (content('meta[name=robots]') !== 'noindex') {
      const canonical = doc.querySelector('link[rel=canonical]')?.getAttribute('href')
      if (canonical !== origin + path) say(`has the wrong canonical address: ${canonical}`)
    }

    for (const image of doc.querySelectorAll('img'))
      if (!image.hasAttribute('alt')) say(`has an image without alt: ${image.getAttribute('src')}`)
    // An id used twice breaks labels, and links to it.
    const ids = doc.querySelectorAll('[id]').map((e) => e.id)
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i)))
      say(`uses id="${id}" twice`)
    for (const element of doc.querySelectorAll('[style], [onclick], [onload], [onerror]'))
      say(`has inline style or script the security policy blocks: <${element.tagName}>`)

    const references = [
      ...doc.querySelectorAll('[href]').map((e) => e.getAttribute('href')),
      ...doc.querySelectorAll('[src]').map((e) => e.getAttribute('src')),
      ...doc.querySelectorAll('[action]').map((e) => e.getAttribute('action')),
      ...doc
        .querySelectorAll('[srcset]')
        .flatMap((e) => e.getAttribute('srcset').split(/,\s+/))
        .map((s) => s.trim().split(' ')[0]),
      content('meta[property="og:image"]'),
    ].filter(Boolean)
    for (const reference of new Set(references)) {
      if (/^(mailto|tel|data):/.test(reference)) continue
      let url
      try {
        url = new URL(reference, origin + path)
      } catch {
        say(`has a link that is not an address: ${reference}`)
        continue
      }
      if (url.origin !== origin) {
        if (url.protocol !== 'https:') say(`links to an address without https: ${reference}`)
        continue
      }
      const target = find(url.pathname)
      if (!target) say(`links to something that does not exist: ${reference}`)
      else if (url.hash && docs.has(target)) {
        const id = decodeURIComponent(url.hash.slice(1))
        if (
          !docs
            .get(target)
            .querySelectorAll('[id]')
            .some((e) => e.id === id)
        )
          say(`links to a missing part of a page: ${reference}`)
      }
    }

    if (launch) {
      if (doc.querySelector('[data-todo]')) say('still has a "To supply" box')
      if (doc.querySelector('[data-sample]')) say('still has sample text from the starter')
    }
  }

  if (launch) problems.push(...leftovers(root, config))
  return problems
}

function leftovers(root, config) {
  const problems = []
  const { phone, email, address } = config.contact
  if (isPlaceholderHost(new URL(config.url).hostname))
    problems.push('site.config.json  url is still an example address')
  if (phone && /555\D?01\d\d/.test(phone))
    problems.push('site.config.json  the phone number is still an example')
  if (email && isPlaceholderHost(email.split('@')[1]))
    problems.push('site.config.json  the email is still an example')
  if (address?.street === '12 Mill Street')
    problems.push('site.config.json  the address is still an example')
  const content = join(root, 'src/content')
  for (const file of readdirSync(content, { recursive: true })) {
    const text = /\.(md|json)$/.test(file) && readFileSync(join(content, file), 'utf8')
    if (text && /^sample: true$|"sample": true/m.test(text))
      problems.push(
        `src/content/${file}  is still sample text (remove "sample: true" once it is yours)`,
      )
  }
  return problems
}

if (import.meta.main) {
  const launch = process.argv.includes('--launch')
  const problems = checkSite({ root: process.cwd(), launch })
  for (const problem of problems) console.error(`  ${problem}`)
  if (problems.length) {
    console.error(`\n${problems.length} thing(s) to fix${launch ? ' before launch' : ''}.`)
    process.exitCode = 1
  } else {
    console.log(launch ? 'Nothing from the starter is left.' : 'Links, files and page basics: OK')
  }
}
