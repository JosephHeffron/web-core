import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { files, pages, sample } from './content/collections.ts'

const products = defineCollection({
  loader: files('products'),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      /** One sentence, for lists and search results. */
      summary: z.string(),
      order: z.number(),
      price: z.number().positive(),
      currency: z.string().length(3).default('USD'),
      image: image(),
      imageAlt: z.string(),
      /** A payment page for this one product. Leave out to take orders by message. */
      buyUrl: z.url({ protocol: /^https$/ }).optional(),
      soldOut: z.boolean().default(false),
      details: z.array(z.string()).default([]),
      sample,
    }),
})

export const collections = { pages, products }
