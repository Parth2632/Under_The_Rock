// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { firstTold } from '../../maker/collection'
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
test('no page is used for two different stories, and a story that plays again is unchanged', () => {
  const all = files.map(read), first = firstTold(all).flatMap((d) => d.stories), pages = first.filter((s) => !s.chapter).map((s) => s.sources[0].url) // a new chapter may use the same page
  expect(new Set(pages).size).toBe(pages.length)
  for (const { age: _, ...s } of all.flatMap((d) => d.stories)) expect(first.find((x) => x.id === s.id)).toMatchObject(s)
})
test('no story plays twice within five days', () => {
  const on = new Map<string, number>()
  for (const d of files.map(read).filter((x) => x.date > '2001').sort((a, b) => a.date.localeCompare(b.date))) for (const s of d.stories) {
    const now = Date.parse(d.date) / 86_400_000
    expect(now - (on.get(s.id) ?? 0)).toBeGreaterThanOrEqual(5); on.set(s.id, now)
  }
})
