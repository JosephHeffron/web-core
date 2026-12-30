import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { files, list, pages, sample } from './content/collections.ts'

const docs = defineCollection({
  loader: files('docs'),
  schema: z.strictObject({
    title: z.string(),
    /** One sentence: the introduction, the search result and the list text. */
    description: z.string(),
    order: z.number(),
    updated: z.date().optional(),
    sample,
  }),
})

/** `id` is the folder's name in src/content/docs/. */
const groups = list('groups', { title: z.string() })

export const collections = { pages, docs, groups }
