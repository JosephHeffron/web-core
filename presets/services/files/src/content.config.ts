import { defineCollection } from 'astro:content'
import { file } from 'astro/loaders'
import { z } from 'astro/zod'
import { files, pages, sample } from './content/collections.ts'

const services = defineCollection({
  loader: files('services'),
  schema: z.strictObject({
    title: z.string(),
    /** One sentence, for lists and search results. */
    summary: z.string(),
    order: z.number().default(99),
    includes: z.array(z.string()).default([]),
    sample,
  }),
})

const areas = defineCollection({
  loader: file('src/content/areas.json'),
  schema: z.strictObject({
    id: z.string(),
    name: z.string(),
    note: z.string().optional(),
    sample,
  }),
})

const faqs = defineCollection({
  loader: file('src/content/faqs.json'),
  schema: z.strictObject({
    id: z.string(),
    order: z.number(),
    question: z.string(),
    answer: z.string(),
    sample,
  }),
})

export const collections = { pages, services, areas, faqs }
