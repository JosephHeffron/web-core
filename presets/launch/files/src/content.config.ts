import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { faq, files, list, pages, plan, review, sample } from './content/collections.ts'

const features = defineCollection({
  loader: files('features'),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      order: z.number(),
      image: image().optional(),
      imageAlt: z.string().default(''),
      sample,
    }),
})

const changes = defineCollection({
  loader: files('changes'),
  schema: z.strictObject({ title: z.string(), date: z.date(), sample }),
})

export const collections = {
  pages,
  features,
  changes,
  plans: list('plans', plan),
  faqs: list('faqs', faq),
  reviews: list('reviews', review),
}
