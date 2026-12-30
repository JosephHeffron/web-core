import raw from '../../site.config.json'
import { parseSite, telHref } from './site-schema.ts'

/** Everything in site.config.json, checked. Import this; never write a name or number in a page. */
export const site = parseSite(raw)

export const phoneHref = site.contact.phone && telHref(site.contact.phone)
export const emailHref = site.contact.email && `mailto:${site.contact.email}`

const { address } = site.contact
/** "12 Mill Street", "Northfield, OH 45000" */
export const addressLines = address
  ? [
      address.street,
      [address.city, [address.region, address.postalCode].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', '),
    ].filter((line) => line !== undefined && line !== '')
  : []

export const absoluteUrl = (path: string) => new URL(path, site.url).href

/** Is `href` this page, or (except for Home) the section it is in? */
export const isCurrent = (href: string, pathname: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href)

export const formatDate = (date: Date) =>
  // Dates in content are days, not moments: read as UTC, or US readers see the day before.
  date.toLocaleDateString(site.lang, { dateStyle: 'long', timeZone: 'UTC' })
