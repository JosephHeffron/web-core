import { getArticles } from '../lib/articles.ts'
import { absoluteUrl, site } from '../lib/site.ts'

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET() {
  const items = (await getArticles()).slice(0, 30).map(({ id, data }) => {
    const url = xml(absoluteUrl(`/articles/${id}/`))
    return `<item><title>${xml(data.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${data.date.toUTCString()}</pubDate><description>${xml(data.description)}</description></item>`
  })
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${xml(site.name)}</title>
<link>${xml(absoluteUrl('/'))}</link>
<description>${xml(site.description)}</description>
<language>${xml(site.lang)}</language>
<atom:link href="${xml(absoluteUrl('/feed.xml'))}" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel></rss>
`,
    { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } },
  )
}
