import { z } from 'astro/zod'
import { list, pages } from './content/collections.ts'

const menu = list('menu', {
  title: z.string(),
  note: z.string().optional(),
  items: z.array(
    z.strictObject({
      name: z.string(),
      price: z.string().optional(),
      text: z.string().optional(),
      /** Such as "vegan" or "contains nuts". */
      tags: z.array(z.string()).optional(),
    }),
  ),
})

export const collections = { pages, menu }
