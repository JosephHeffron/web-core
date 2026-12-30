import type { CollectionEntry } from 'astro:content'
import { site } from './site.ts'

export type Product = CollectionEntry<'products'>

/** 28 → "$28", 28.5 → "$28.50" */
export const priceOf = ({ data }: Product) =>
  data.price.toLocaleString(site.lang === 'en' ? 'en-US' : site.lang, {
    style: 'currency',
    currency: data.currency,
    minimumFractionDigits: Number.isInteger(data.price) ? 0 : 2,
  })
