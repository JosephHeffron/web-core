import { absoluteUrl, site } from './site.ts'

/** A schema.org script tag. "<" is escaped, so no text in it can close the tag. */
export const jsonLd = (data: Record<string, unknown>) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`

export function businessJsonLd() {
  const { phone, email, address } = site.contact
  return {
    '@type': site.businessType ?? 'Organization',
    name: site.name,
    url: absoluteUrl('/'),
    description: site.description,
    image: absoluteUrl('/preview.png'),
    ...(site.logo && { logo: absoluteUrl(site.logo.src) }),
    ...(phone && { telephone: phone }),
    ...(email && { email }),
    ...(address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: address.street,
        addressLocality: address.city,
        addressRegion: address.region,
        postalCode: address.postalCode,
        addressCountry: address.country,
      },
    }),
    ...(site.areaServed && site.businessType && { areaServed: site.areaServed }),
    ...(site.social.length && { sameAs: site.social.map((s) => s.href) }),
  }
}
