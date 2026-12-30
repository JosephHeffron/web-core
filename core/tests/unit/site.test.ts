import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import config from '../../site.config.json' with { type: 'json' }
import { parseSite, telHref } from '../../src/lib/site-schema.ts'
import { contrast, readColors } from '../../src/lib/theme-tokens.ts'

test('site.config.json is valid', () => {
  assert.equal(parseSite(config).name, config.name)
})

test('a mistake in site.config.json names the field', () => {
  const broken = { ...config, url: 'https://site.test/path', nav: [{ label: 'A', href: 'about' }] }
  assert.throws(
    () => parseSite(broken),
    /url: must be only[\s\S]*nav\.0\.href: must be a path like/,
  )
  assert.throws(
    () => parseSite({ ...config, contact: { ...config.contact, phone: null, email: null } }),
    /contact: needs a phone or an email/,
  )
})

test('phone numbers become links that dial', () => {
  assert.equal(telHref('(555) 010-0100'), 'tel:+15550100100')
  assert.equal(telHref('1-555-010-0100'), 'tel:+15550100100')
  assert.equal(telHref('+44 20 7946 0000'), 'tel:+442079460000')
})

// Text needs 4.5 to 1 against what is behind it (WCAG AA). Control edges and focus need 3 to 1.
const TEXT = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['muted', 'bg'],
  ['muted', 'surface'],
  ['accent', 'bg'],
  ['accent', 'surface'],
  ['on-action', 'action'],
  ['on-action', 'action-hover'],
  ['on-band', 'band'],
  ['band-muted', 'band'],
  ['danger', 'bg'],
  ['danger', 'surface'],
  ['success', 'bg'],
  ['success', 'surface'],
]
const EDGES = [
  ['focus', 'bg'],
  ['focus', 'surface'],
]

const colors = readColors(
  readFileSync(new URL('../../src/theme/theme.css', import.meta.url), 'utf8'),
)
for (const scheme of ['light', 'dark'] as const) {
  const set = colors[scheme]
  if (!set) continue
  test(`every ${scheme} color pair is readable`, () => {
    const poor = [
      ...TEXT.map(([a, b]) => ({ a, b, least: 4.5 })),
      ...EDGES.map(([a, b]) => ({ a, b, least: 3 })),
    ].flatMap(({ a, b, least }) => {
      if (!set[a!] || !set[b!]) return [`--color-${a} or --color-${b} is missing, or not #rrggbb`]
      const ratio = contrast(set[a!]!, set[b!]!)
      return ratio < least ? [`${a} on ${b}: ${ratio.toFixed(2)}, needs ${least}`] : []
    })
    assert.deepEqual(poor, [])
  })
}
