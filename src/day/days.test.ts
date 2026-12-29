// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import type { Day } from './types'
import { validateDay } from './validateDay'

const files = readdirSync('public/days')
const read = (f: string): Day => JSON.parse(readFileSync(`public/days/${f}`, 'utf8'))

test('there is a backup and at least one real day', () => {
  expect(files).toContain('backup.json')
  expect(files.length).toBeGreaterThanOrEqual(2)
})
test.each(files)('%s passes every check the game makes', (f) => expect(validateDay(read(f))).toEqual([]))
test.each(files.filter((f) => f !== 'backup.json'))('%s is named after its own date', (f) => expect(f).toBe(`${read(f).date}.json`))
test.each(files.filter((f) => f > '2026-12-29.json' && f < '2027'  || f === 'backup.json'))('in %s two neighbours are never about the same thing', (f) => {
  const what = read(f).stories.map((s) => s.domain)
  what.forEach((d, i) => { expect(d).toBeDefined(); expect(d).not.toBe(what[i + 1]) })
})
test('no story is ever used twice', () => {
  const ids = files.flatMap((f) => read(f).stories.map((s) => s.id)), pages = files.flatMap((f) => read(f).stories.filter((s) => !s.chapter).map((s) => s.sources[0].url)) // a new chapter may use the same page
  expect(new Set(ids).size).toBe(ids.length); expect(new Set(pages).size).toBe(pages.length)
})
