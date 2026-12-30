import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { files, list, pages, person, sample } from './content/collections.ts'

const programs = defineCollection({
  loader: files('programs'),
  schema: z.strictObject({
    title: z.string(),
    /** One sentence, for lists and search results. */
    summary: z.string(),
    order: z.number(),
    when: z.string().optional(),
    sample,
  }),
})

const events = list('events', {
  title: z.string(),
  /** The day, as 2027-05-01. */
  date: z.iso.date(),
  time: z.string(),
  place: z.string(),
  text: z.string().optional(),
})

export const collections = { pages, programs, events, team: list('team', person) }
