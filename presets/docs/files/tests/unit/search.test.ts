import assert from 'node:assert/strict'
import { test } from 'node:test'
import { search } from '../../src/lib/search.ts'

const page = (title: string, about = '', text = '') => ({ title, about, text, href: '/' })

test('search needs every word, and puts titles first', () => {
  const entries = [page('Other', '', 'red filter'), page('Red light'), page('Cleaning', 'a filter')]
  const titles = (query: string) => search(entries, query).map((e) => e.title)
  assert.deepEqual(titles('red'), ['Red light', 'Other'])
  assert.deepEqual(titles('RED  filter'), ['Other'])
  assert.deepEqual(titles('red kettle'), [])
  assert.deepEqual(titles(' '), [])
})
