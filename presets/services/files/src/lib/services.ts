import type { CollectionEntry } from 'astro:content'

type Service = CollectionEntry<'services'>

export const byOrder = (a: Service, b: Service) =>
  a.data.order - b.data.order || a.data.title.localeCompare(b.data.title)

export const toItem = (service: Service) => ({
  title: service.data.title,
  text: service.data.summary,
  href: `/services/${service.id}/`,
})
