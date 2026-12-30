import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** True for the domains reserved for examples, which no real site can have. */
export const isPlaceholderHost = (host) => /(^|\.)example(\.(com|net|org))?$/.test(host)

/** Every index.html under `dir`, as the path a visitor asks for. */
export function pagesIn(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name === 'index.html')
    .map((f) => {
      const folder = relative(dir, f.parentPath).split(sep).join('/')
      return { file: join(f.parentPath, f.name), path: folder ? `/${folder}/` : '/' }
    })
    .sort((a, b) => (a.path < b.path ? -1 : 1))
}

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/**
 * Writes sitemap.xml and robots.txt from the pages that were really built. A new page
 * is listed by itself; a page marked `noindex` is left out.
 */
export function sitemap() {
  let site
  return {
    name: 'sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = new URL(config.site)
      },
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir)
        const urls = pagesIn(out)
          .filter(({ file }) => !/<meta name="robots" content="noindex/.test(readFileSync(file)))
          .map(({ path }) => `  <url><loc>${xml(new URL(encodeURI(path), site).href)}</loc></url>`)
        writeFileSync(
          join(out, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
        )
        // A site still on its example domain is a draft: keep it out of search engines.
        const rule = isPlaceholderHost(site.hostname) ? 'Disallow: /' : 'Allow: /'
        writeFileSync(
          join(out, 'robots.txt'),
          `User-agent: *\n${rule}\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`,
        )
      },
    },
  }
}
