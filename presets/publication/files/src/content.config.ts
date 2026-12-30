import { defineCollection, reference } from 'astro:content'
import { z } from 'astro/zod'
import { files, pages, sample } from './content/collections.ts'

const topics = defineCollection({
  loader: files('topics'),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    sample,
  }),
})

const articles = defineCollection({
  loader: files('articles'),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      /** One or two sentences: the introduction, the list text and the search result. */
      description: z.string(),
      date: z.date(),
      updated: z.date().optional(),
      author: z.string().optional(),
      topic: reference('topics'),
      cover: image().optional(),
      /** What the picture shows. Leave out only if it is pure decoration. */
      coverAlt: z.string().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      sample,
    }),
})

export const collections = { pages, articles, topics }
