// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import type { Day, Story } from '../src/day/types'
import { validateDay } from '../src/day/validateDay'
import { collection, dayWith, firstTold } from './collection'
import { plainStory, type Draft } from './story'

const story = (id: string, more: Partial<Story> = {}): Story => ({ id, age: 'This week', question: 'How?', about: id, sources: [{ title: id, url: `https://a.in/${id}` }], steps: [], ...more })
const real = readdirSync('public/days').filter((f) => f.startsWith('backup') || f < '2027').map((f): Day => JSON.parse(readFileSync(`public/days/${f}`, 'utf8')))
const after = (n: number) => new Date(Date.parse('2027-01-01') + n * 86_400_000).toISOString().slice(0, 10)

test('the longest unplayed story comes first, and one played again goes to the back', () => {
  const days: Day[] = [{ date: '2000-01-01', stories: [story('a'), story('b')] }, { date: '2026-12-29', stories: [story('c')] }, { date: '2027-01-01', stories: [story('a')] }]
  expect(collection(days).map((s) => s.id)).toEqual(['b', 'c', 'a'])
})
test('important news and careful stories from a dated day never come back, because they go out of date', () => {
  const days: Day[] = [{ date: '2000-01-01', stories: [story('wall', { important: true })] }, { date: '2026-12-31', stories: [story('law', { important: true }), story('sad', { careful: true }), story('next', { chapter: 2 }), story('dog')] }]
  expect(collection(days).map((s) => s.id)).toEqual(['wall', 'dog'])
})
test('a story from last year is not called this week', () => {
  expect(collection([{ date: '2026-12-29', stories: [story('dog'), story('old', { age: '2011' })] }]).map((s) => s.age)).toEqual(['December 2026', '2011'])
})
test('only the first time a story was told counts as telling it', () => {
  const days: Day[] = [{ date: '2027-01-05', stories: [story('a'), story('x')] }, { date: '2000-01-01', stories: [story('a')] }]
  expect(firstTold(days).map((d) => [d.date, d.stories.map((s) => s.id)])).toEqual([['2000-01-01', ['a']], ['2027-01-05', ['x']]])
})
test('the fresh story opens the day, and its own old version is left out', () => {
  const days: Day[] = [{ date: '2000-01-01', stories: ['a', 'b', 'c', 'd', 'e'].map((id) => story(id)) }]
  const fresh = { ...story('new', { sources: [{ title: 'a', url: 'https://a.in/a' }] }), kind: 'news' } as Draft
  const got = dayWith([fresh], days, '2027-01-02').map((s) => s.id)
  expect(got[0]).toBe('new'); expect([...got].sort()).toEqual(['b', 'c', 'd', 'e', 'new'])
})
/** Plays 60 days in a row and gives the shortest time before any story came back. */
const shortest = (freshADay: number) => {
  const days = [...real], last = new Map<string, number>(); let least = Infinity
  for (let n = 0; n < 60; n++) {
    const fresh = Array.from({ length: freshADay }, (_, i) => ({ ...story(`new-${n}-${i}`, { important: true }), kind: 'big' }) as Draft), got = dayWith(fresh, days, after(n))
    expect(got).toHaveLength(5); expect(new Set(got.map((s) => s.id)).size).toBe(5)
    for (const s of got) { if (last.has(s.id)) least = Math.min(least, n - last.get(s.id)!); last.set(s.id, n) }
    days.push({ date: after(n), stories: got.map(plainStory) })
  }
  return least
}
test('with our real stories, a repeat takes a week with one fresh story a day, and five days with none', () => {
  expect(shortest(1)).toBeGreaterThanOrEqual(7); expect(shortest(0)).toBeGreaterThanOrEqual(5)
})
test('a day made only from the real collection passes every check', () => {
  const stories = dayWith([], real, '2027-01-01').map(plainStory)
  expect(validateDay({ date: '2027-01-01', stories })).toEqual([])
})

const all = readdirSync('public/days').map((f): Day => JSON.parse(readFileSync(`public/days/${f}`, 'utf8')))
test('no page is used for two different stories, and a story that plays again is unchanged', () => {
  const first = firstTold(all).flatMap((d) => d.stories), pages = first.filter((s) => !s.chapter).map((s) => s.sources[0].url) // a new chapter may use the same page
  expect(new Set(pages).size).toBe(pages.length)
  for (const { age: _, ...s } of all.flatMap((d) => d.stories)) expect(first.find((x) => x.id === s.id)).toMatchObject(s)
})
test('no story plays twice within five days', () => {
  const on = new Map<string, number>()
  for (const d of all.filter((x) => x.date > '2001').sort((a, b) => a.date.localeCompare(b.date))) for (const s of d.stories) {
    const now = Date.parse(d.date) / 86_400_000
    expect(now - (on.get(s.id) ?? 0)).toBeGreaterThanOrEqual(5); on.set(s.id, now)
  }
})
test('the game never needs the maker, because the host that builds it only gets the game', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f))
  expect(files.filter((f) => /from '[^']*maker\//.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([])
})
