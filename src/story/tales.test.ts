import { dayFrom, keepShare, loadPicks, loadTale, readTale, savePicks, yesterday } from './tales'

const DAY = '2026-12-31'
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }

test('reads a day of picture stories, and turns away anything odd', () => {
  expect(readTale({ date: DAY, stories: ['lake', 'monkey-selfie'], old: 'ipl' }, DAY)).toEqual({ date: DAY, stories: ['lake', 'monkey-selfie'], old: 'ipl' })
  for (const bad of [null, 'lake', {}, { date: '2026-12-30', stories: ['lake'] }, { date: DAY, stories: [] }, { date: DAY, stories: ['lake', 'lake'] }, { date: DAY, stories: ['../days/x'] }, { date: DAY, stories: ['a', 'b', 'c', 'd'] }]) expect(readTale(bad, DAY)).toBeNull()
  expect(readTale({ date: DAY, stories: ['lake'], old: '../x' }, DAY)).toEqual({ date: DAY, stories: ['lake'] })
})
test('a missing file, a broken file or no internet means an ordering day', async () => {
  expect(await loadTale(DAY, async () => new Response('', { status: 404 }))).toBeNull()
  expect(await loadTale(DAY, async () => new Response('<html>'))).toBeNull()
  expect(await loadTale(DAY, async () => { throw new Error('offline') })).toBeNull()
})
test('picks belong to one day only', () => {
  const b = box()
  savePicks(DAY, { lake: [1, 0, -1] }, b)
  expect(loadPicks(DAY, b)).toEqual({ lake: [1, 0, -1] })
  expect(loadPicks('2027-01-01', b)).toEqual({})
})
test('the narrator remembers yesterday, and nothing older', () => {
  const b = box()
  keepShare(DAY, 0.4, b)
  expect(yesterday(DAY, b)).toBeNull()
  expect(yesterday('2027-01-01', b)).toBe(0.4)
  keepShare('2027-01-01', 1, b)
  expect(yesterday('2027-01-01', b)).toBe(0.4) // the same greeting when today is opened again
  expect(yesterday('2027-01-02', b)).toBe(1)
  expect(yesterday('2027-01-03', b)).toBeNull()
  expect(dayFrom('2026-12-31', 1)).toBe('2027-01-01')
})
test('a damaged save is ignored, not trusted', () => {
  const kept = (v: string) => ({ getItem: () => v, setItem: () => {} })
  expect(loadPicks(DAY, kept('{oops'))).toEqual({})
  expect(loadPicks(DAY, kept(JSON.stringify({ date: DAY, picks: { lake: [1, 7], ipl: [0], apple: 'x' } })))).toEqual({ ipl: [0] })
})
