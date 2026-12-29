// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import type { Day } from './types'
import { BACKUP_DATES, BACKUPS } from './loadDay'
import { validateDay } from './validateDay'

const files = readdirSync('public/days')
const read = (f: string): Day => JSON.parse(readFileSync(`public/days/${f}`, 'utf8'))

test('there is a backup and at least one real day', () => {
  for (const name of BACKUPS) expect(files).toContain(`${name}.json`)
  expect(files.length).toBeGreaterThanOrEqual(2)
})
test.each(files)('%s passes every check the game makes', (f) => expect(validateDay(read(f))).toEqual([]))
const spare = files.filter((f) => f.startsWith('backup'))
test('every backup day has its own old date, so progress in one never opens in another', () => {
  expect(spare).toHaveLength(BACKUPS.length)
  expect(BACKUPS.map((name) => read(`${name}.json`).date)).toEqual(BACKUP_DATES)
  expect(new Set(BACKUP_DATES).size).toBe(BACKUPS.length); expect(BACKUP_DATES.every((d) => d < '2001')).toBe(true)
})
test.each(files.filter((f) => !spare.includes(f)))('%s is named after its own date', (f) => expect(f).toBe(`${read(f).date}.json`))
test.each(files.filter((f) => f > '2026-12-29.json' && f < '2027' || spare.includes(f)))('in %s two neighbours are never about the same thing', (f) => {
  const what = read(f).stories.map((s) => s.domain)
  what.forEach((d, i) => { expect(d).toBeDefined(); expect(d).not.toBe(what[i + 1]) })
})
test('no story is ever used twice', () => {
  const ids = files.flatMap((f) => read(f).stories.map((s) => s.id)), pages = files.flatMap((f) => read(f).stories.filter((s) => !s.chapter).map((s) => s.sources[0].url)) // a new chapter may use the same page
  expect(new Set(ids).size).toBe(ids.length); expect(new Set(pages).size).toBe(pages.length)
})
