import { z } from 'astro/zod'
import { faq, list, pages, person, plan } from './content/collections.ts'

const schedule = list('schedule', {
  time: z.string(),
  title: z.string(),
  who: z.string().optional(),
  text: z.string().optional(),
})

export const collections = {
  pages,
  schedule,
  speakers: list('speakers', person),
  tickets: list('tickets', plan),
  faqs: list('faqs', faq),
}
