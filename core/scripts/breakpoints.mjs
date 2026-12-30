import { readFileSync } from 'node:fs'

/**
 * Lets any stylesheet or component write `@media (--wide)`. The widths are the
 * `@custom-media` lines in theme.css, so they are set in one place. CSS variables
 * cannot be used in a media query.
 */
export function breakpoints(themeFile) {
  const read = () =>
    Object.fromEntries(
      [
        ...readFileSync(themeFile, 'utf8').matchAll(/@custom-media\s+(--[\w-]+)\s+(\([^;]+\));/g),
      ].map((m) => [m[1], m[2]]),
    )
  return {
    postcssPlugin: 'breakpoints',
    Once(root) {
      const sizes = read()
      root.walkAtRules('custom-media', (rule) => {
        rule.remove()
      })
      root.walkAtRules('media', (rule) => {
        rule.params = rule.params.replace(/\((--[\w-]+)\)/g, (_, name) => {
          if (!sizes[name]) throw rule.error(`${name} is not a breakpoint in ${themeFile}`)
          return sizes[name]
        })
      })
    },
  }
}
