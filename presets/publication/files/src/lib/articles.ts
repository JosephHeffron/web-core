import { getCollection, getEntries, type CollectionEntry } from 'astro:content'

type Article = CollectionEntry<'articles'>

/** Every published article, newest first. Drafts show only while you work locally. */
export async function getArticles(): Promise<Article[]> {
  const articles = await getCollection('articles', (a) => import.meta.env.DEV || !a.data.draft)
  return articles.sort((a, b) => +b.data.date - +a.data.date)
}

/** What <ArticleList> needs. */
export async function toItems(articles: Article[]) {
  const topics = await getEntries(articles.map((a) => a.data.topic))
  return articles.map(({ id, data }, i) => ({
    title: data.title,
    text: data.description,
    href: `/articles/${id}/`,
    date: data.date,
    topic: topics[i]!.data.title,
    cover: data.cover,
    coverAlt: data.coverAlt,
  }))
}

/** Topics that have something in them, with their articles. */
export async function getTopics() {
  const articles = await getArticles()
  const topics = await getCollection('topics')
  return topics
    .map((topic) => ({
      topic,
      articles: articles.filter((a) => a.data.topic.id === topic.id),
    }))
    .filter((t) => t.articles.length > 0)
    .sort((a, b) => a.topic.data.title.localeCompare(b.topic.data.title))
}

export const readingMinutes = (text = '') => Math.max(1, Math.round(text.split(/\s+/).length / 220))
