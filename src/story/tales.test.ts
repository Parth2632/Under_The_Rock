import { dayFrom, keepShare, lastWeek, loadPicks, loadTale, readTale, savePicks, yesterday } from './tales'

const DAY = '2026-12-31'
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }

test('reads a day of picture stories, and turns away anything odd', () => {
  expect(readTale({ date: DAY, stories: ['lake', 'monkey-selfie'], old: 'ipl' }, DAY)).toEqual({ date: DAY, stories: ['lake', 'monkey-selfie'], old: 'ipl' })
  for (const bad of [null, 'lake', {}, { date: '2026-12-30', stories: ['lake'] }, { date: DAY, stories: [] }, { date: DAY, stories: ['lake', 'lake'] }, { date: DAY, stories: ['../days/x'] }, { date: DAY, stories: ['a', 'b', 'c', 'd'] }]) expect(readTale(bad, DAY)).toBeNull()
  expect(readTale({ date: DAY, stories: ['lake'], old: '../x' }, DAY)).toEqual({ date: DAY, stories: ['lake'] })
})
test('in the first days, or without internet, there is nothing to repeat', async () => {
  expect(await loadTale(DAY, async () => new Response('', { status: 404 }))).toBeNull()
  expect(await loadTale(DAY, async () => new Response('<html>'))).toBeNull()
  expect(await loadTale(DAY, async () => { throw new Error('offline') })).toBeNull()
})
test('later, a missing or broken day plays an earlier one, and a server in trouble can be asked again', async () => {
  const site = (first: Response) => (async (url: string) => (url.endsWith('2027-01-20.json') ? first : /2026-12-31/.test(url) ? new Response(JSON.stringify({ date: DAY, stories: ['ipl'] })) : new Response('', { status: 404 }))) as unknown as typeof fetch
  const again = { date: '2027-01-20', stories: ['ipl'], again: true }
  expect(await loadTale('2027-01-20', site(new Response('', { status: 404 })))).toEqual(again)
  expect(await loadTale('2027-01-20', site(new Response('<html>')))).toEqual(again)
  expect(await loadTale('2027-01-20', site(new Response('', { status: 503 })))).toBeNull()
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
test('a week of results is kept, the first of each day, and nothing older', () => {
  const b = box()
  for (let n = -9; n <= 0; n++) keepShare(dayFrom(DAY, n), 0.5, b)
  keepShare(DAY, 1, b)
  expect(lastWeek(DAY, b)).toEqual(Array(7).fill(0.5)); expect(Object.keys(JSON.parse(b.getItem('utr:tale-last')!).days)).toHaveLength(7)
  expect(lastWeek(dayFrom(DAY, 2), b)).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, null, null])
})
