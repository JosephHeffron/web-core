import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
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

/** A list kept in one file, src/content/<name>.json. Read it with `items()` in src/lib/lists.ts. */
export const list = <Shape extends z.ZodRawShape>(name: string, shape: Shape) =>
  defineCollection({
    loader: file(`src/content/${name}.json`),
    schema: z.strictObject({ id: z.string(), order: z.number(), ...shape, sample }),
  })

// What the shared sections show. Use the ones a site needs in src/content.config.ts, such as
// `faqs: list('faqs', faq)`.
export const faq = { question: z.string(), answer: z.string() }
export const review = { quote: z.string(), name: z.string(), detail: z.string().optional() }
export const person = { name: z.string(), role: z.string(), text: z.string().optional() }
export const plan = {
  name: z.string(),
  price: z.string(),
  /** After the price: "a month", "per seat". */
  period: z.string().optional(),
  text: z.string().optional(),
  includes: z.array(z.string()),
  featured: z.boolean().default(false),
}
