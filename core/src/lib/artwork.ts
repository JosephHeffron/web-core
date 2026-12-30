import { join } from 'node:path'
import sharp from 'sharp'
import theme from '../theme/theme.css?raw'
import { site } from './site.ts'
import { readColors } from './theme-tokens.ts'

// The icon and the link preview are drawn from the site's name and colors at build time,
// so a new site has its own without any design work. To use real artwork instead, delete the
// file of the same name in src/pages/ and put yours in public/.

const { light: color } = readColors(theme)
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

// Read by path, because the text drawing in sharp takes a file. It must be a .ttf or .otf:
// with a .woff2 it falls back to a system font without a word.
const font = join(process.cwd(), 'src/theme/fonts/card.ttf')

const words = (text: string, size: number, ink: string, width: number) =>
  sharp({
    text: {
      text: `<span foreground="${ink}">${escape(text)}</span>`,
      font: `Card ${size}`,
      fontfile: font,
      width,
      rgba: true,
      dpi: 72,
    },
  })
    .png()
    .toBuffer()

/** 1200 by 630, the size link previews ask for. */
export async function previewCard(): Promise<Buffer> {
  const pad = 80
  const name = await words(site.name, site.name.length > 24 ? 80 : 108, color['on-band']!, 1040)
  const tagline = await words(site.tagline, 38, color['band-muted']!, 960)
  const { height = 0 } = await sharp(tagline).metadata()
  return sharp({ create: { width: 1200, height: 630, channels: 3, background: color.band! } })
    .composite([
      { input: name, left: pad, top: pad },
      { input: tagline, left: pad, top: 630 - pad - height },
      {
        input: { create: { width: 1200, height: 16, channels: 3, background: color.action! } },
        left: 0,
        top: 614,
      },
    ])
    .png()
    .toBuffer()
}

/** The first letter of the name, on the main button's color. */
export async function icon(size: number): Promise<Buffer> {
  const letter = await words(
    [...site.name][0]!.toUpperCase(),
    Math.round(size * 0.68),
    color['on-action']!,
    size,
  )
  return sharp({
    create: { width: size, height: size, channels: 3, background: color.action! },
  })
    .composite([{ input: await sharp(letter).trim().toBuffer(), gravity: 'centre' }])
    .png()
    .toBuffer()
}

export const png = (data: Buffer) =>
  new Response(new Uint8Array(data), { headers: { 'content-type': 'image/png' } })
