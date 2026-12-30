/** The `--color-*` values in theme.css, for the things CSS cannot reach (icons, previews, tests). */
export function readColors(css: string): { light: Colors; dark: Colors | null } {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const split = plain.search(/@media\s*\(prefers-color-scheme:\s*dark\)/)
  const light = colorsIn(split < 0 ? plain : plain.slice(0, split))
  return { light, dark: split < 0 ? null : { ...light, ...colorsIn(plain.slice(split)) } }
}

export type Colors = Record<string, string>

const colorsIn = (css: string): Colors =>
  Object.fromEntries(
    [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]),
  )

/** WCAG contrast between two #rrggbb colors, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
