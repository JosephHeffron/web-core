import { getCollection } from 'astro:content'

/** Events from today on, soonest first. "Today" is the day the site was built. */
export async function upcoming() {
  const today = new Date().toISOString().slice(0, 10)
  const events = await getCollection('events', ({ data }) => data.date >= today)
  return events.toSorted((a, b) => a.data.date.localeCompare(b.data.date))
}
