import { getGroups, docHref } from '../lib/docs.ts'

// What the search box reads, once somebody uses it.
export async function GET() {
  const groups = await getGroups()
  return Response.json(
    groups.flatMap((group) =>
      group.docs.map((doc) => ({
        title: doc.data.title,
        about: doc.data.description,
        href: docHref(doc),
        // The page's own words, without the Markdown signs.
        text: (doc.body ?? '').replace(/\]\([^)]*\)/g, ' ').replace(/[#>*|`[\]-]+/g, ' '),
      })),
    ),
  )
}
