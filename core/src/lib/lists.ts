/** Any list with an `order`, sorted: `byOrder(await getCollection('faqs'))` */
export const byOrder = <Entry extends { id: string; data: { order: number } }>(entries: Entry[]) =>
  entries.toSorted((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id))

/** The same, with only what the sections need. */
export const items = <Data extends { order: number }>(entries: { id: string; data: Data }[]) =>
  byOrder(entries).map((entry) => entry.data)
