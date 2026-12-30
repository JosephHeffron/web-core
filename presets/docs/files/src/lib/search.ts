export interface Entry {
  title: string
  about: string
  href: string
  text: string
}

/** Pages with every word typed, best first: a word in the title counts most. */
export function search(entries: Entry[], query: string): Entry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return entries
    .map((entry) => {
      const [title, about, text] = [entry.title, entry.about, entry.text].map((t) =>
        t.toLowerCase(),
      ) as [string, string, string]
      const scores = words.map((w): number =>
        title.includes(w) ? 10 : about.includes(w) ? 4 : text.includes(w) ? 1 : 0,
      )
      return { entry, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) }
    })
    .filter(({ score }) => score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ entry }) => entry)
}
