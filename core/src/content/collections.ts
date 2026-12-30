import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/** Lists files in a content folder. Names starting with "_" are ignored. */
export const files = (folder: string) =>
  glob({ base: `./src/content/${folder}`, pattern: '**/[^_]*.md' })

/** `sample: true` marks text that came with the starter. The launch check lists what is left. */
export const sample = z.boolean().default(false)

/** One Markdown file is one page, at its file name. */
export const pages = defineCollection({
  loader: files('pages'),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    intro: z.string().optional(),
    cta: z.string().optional(),
    noindex: z.boolean().default(false),
    sample,
  }),
})
