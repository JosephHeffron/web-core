import { getCollection, type CollectionEntry } from 'astro:content'
import { byOrder } from './lists.ts'

export type Doc = CollectionEntry<'docs'>
export const docHref = (doc: Doc) => `/docs/${doc.id}/`

/** The groups in order, each with its pages in order. */
export async function getGroups() {
  const docs = byOrder(await getCollection('docs'))
  const groups = byOrder(await getCollection('groups'))
  const lost = docs.filter((doc) => !groups.some((g) => doc.id.startsWith(`${g.id}/`)))
  if (lost.length)
    throw new Error(
      `Add these pages' folders to src/content/groups.json: ${lost.map((d) => d.id).join(', ')}`,
    )
  return groups
    .map((group) => ({
      title: group.data.title,
      docs: docs.filter((doc) => doc.id.startsWith(`${group.id}/`)),
    }))
    .filter((group) => group.docs.length)
}
