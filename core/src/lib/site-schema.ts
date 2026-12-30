import { z } from 'astro/zod'

// The shape of site.config.json. A mistake there stops the build with the field's name.

const text = z.string().trim().min(1)
/** A page on this site ("/about/") or a full address elsewhere. */
const href = z
  .string()
  .regex(
    /^(\/|\/[^/\s]\S*(\/|\.[a-z0-9]+)(#\S*)?|\/#\S+|https:\/\/\S+|mailto:\S+|tel:\S+)$/,
    'must be a path like /about/ or /menu.pdf, or an https:, mailto: or tel: address',
  )
const link = z.strictObject({ label: text, href })

export const siteSchema = z.strictObject({
  $schema: z.string().optional(),
  name: text,
  /** The live address, with no path. Used for canonical links, previews and the sitemap. */
  url: z
    .url({ protocol: /^https?$/ })
    .refine((u) => new URL(u).pathname === '/' && !u.endsWith('/'), 'must be only https://domain'),
  tagline: text,
  description: text.max(200),
  lang: text,
  /** An image in public/, e.g. {"src": "/logo.svg", "width": 160, "height": 40}. Null shows the name. */
  logo: z
    .strictObject({ src: z.string().startsWith('/'), width: z.number(), height: z.number() })
    .nullable(),
  contact: z
    .strictObject({
      phone: text.nullable(),
      email: z.email().nullable(),
      address: z
        .strictObject({
          street: text.optional(),
          city: text,
          region: text.optional(),
          postalCode: text.optional(),
          country: text.optional(),
        })
        .nullable(),
      hours: z.array(text),
    })
    .refine((c) => c.phone || c.email, 'needs a phone or an email: the forms fall back to it'),
  cta: link,
  nav: z.array(link),
  footerNav: z.array(link),
  social: z.array(link),
  /** A schema.org type such as "LocalBusiness" or "Plumber". Null means "Organization". */
  businessType: text.nullable(),
  areaServed: text.nullable(),
  /** Other names this site answers to, e.g. "new.example.com" while previewing it. */
  extraHosts: z.array(text).optional(),
  layout: z.strictObject({
    /** "bar": name and menu on one line. "masthead": large centered name, menu below. */
    header: z.enum(['bar', 'masthead']),
    /** A call and main-action bar fixed to the bottom of phones. */
    mobileActions: z.boolean(),
  }),
})

export type Site = z.infer<typeof siteSchema>

export function parseSite(raw: unknown): Site {
  const result = siteSchema.safeParse(raw)
  if (result.success) return result.data
  const problems = result.error.issues.map((i) => `  ${i.path.join('.') || '(top)'}: ${i.message}`)
  throw new Error(`site.config.json has a mistake:\n${problems.join('\n')}`)
}

/** "(555) 010-0100" → "tel:+15550100100". Ten digits are taken as a US or Canadian number. */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (phone.trim().startsWith('+')) return `tel:+${digits}`
  if (digits.length === 10) return `tel:+1${digits}`
  return digits.length === 11 && digits.startsWith('1') ? `tel:+${digits}` : `tel:${digits}`
}
