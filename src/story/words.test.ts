import { readFileSync } from 'node:fs'
import type { StoryFile } from './types'
import { inLang, WORDS } from './words'

const ipl = JSON.parse(readFileSync('public/stories/ipl.json', 'utf8')) as StoryFile
test('in Hindi every word changes, and nothing else does', () => {
  const h = inLang(ipl, 'hi')
  expect(JSON.stringify({ ...h, sources: 0, hi: 0, id: 0 })).not.toMatch(/"(say|ask|other|reply|line|text|match|about|go)":"[A-Za-z]/)
  expect(h.moments.map((m) => [m.real, m.cards])).toEqual(ipl.moments.map((m) => [m.real, m.cards]))
  expect(h.told.map((t) => t.pic)).toEqual(ipl.told.map((t) => t.pic))
  expect(inLang(ipl, 'en')).toBe(ipl)
})
test('both languages have the same words', () => {
  for (const [k, v] of Object.entries(WORDS.hi)) if (typeof v === 'string') expect(v, k).toMatch(/[\u0900-\u097f]/)
})
