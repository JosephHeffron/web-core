import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { files, pages, sample } from './content/collections.ts'

const projects = defineCollection({
  loader: files('projects'),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      /** One sentence, for lists and search results. */
      summary: z.string(),
      order: z.number(),
      year: z.number(),
      client: z.string().optional(),
      /** What you did, such as "Packaging". */
      role: z.string(),
      cover: image(),
      coverAlt: z.string(),
      gallery: z
        .array(z.strictObject({ image: image(), alt: z.string(), caption: z.string().optional() }))
        .default([]),
      sample,
    }),
})

export const collections = { pages, projects }
