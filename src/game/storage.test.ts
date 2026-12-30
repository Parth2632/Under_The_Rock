import { makeStore } from './storage'

beforeEach(() => localStorage.clear())
const boxWith = (text: string) => { localStorage.setItem('utr:v1', text); return localStorage }
const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } } as unknown as Storage

test('a day counts once, and missed days take nothing', () => {
  const s = makeStore(localStorage)
  s.finish('2026-12-26'); s.finish('2026-12-26'); s.finish('2026-12-30')
  expect(makeStore(localStorage).daysPlayed()).toBe(2)
})
test('blocked storage still remembers this visit', () => {
  const s = makeStore(blocked)
  s.finish('2026-12-26')
  expect(s.daysPlayed()).toBe(1)
})
test.each(['{oops', 'null', '[]', '{"days":5,"scores":7}'])('damaged storage is ignored: %s', (text) => {
  expect(makeStore(boxWith(text)).daysPlayed()).toBe(0)
  expect(makeStore(boxWith(text)).history()).toEqual({})
})
test('a second tab never loses a played day', () => {
  const a = makeStore(localStorage), b = makeStore(localStorage)
  a.finish('2026-12-26'); b.finish('2026-12-27')
  expect(makeStore(localStorage).days()).toEqual(['2026-12-26', '2026-12-27'])
})
test('a streak and points from the older games stay, and damaged points are dropped', () => {
  const s = makeStore(boxWith('{"games":{"2026-12-28|2026-12-28":{"phase":"out","index":6,"results":[]}},"days":["2026-12-27","2026-12-28"],"scores":{"a":{"Fun":"lots"},"b":{"Fun":9000},"d":{"Fun":70}}}'))
  expect(s.daysPlayed()).toBe(2); expect(s.history()).toEqual({ d: { Fun: 70 } })
  s.finish('2026-12-30')
  expect(makeStore(localStorage).days()).toEqual(['2026-12-27', '2026-12-28', '2026-12-30']); expect(makeStore(localStorage).history()).toEqual({ d: { Fun: 70 } })
})
test('signing out takes everything but today', () => {
  const s = makeStore(boxWith('{"days":["2026-12-29","2026-12-30"],"scores":{"2026-12-29":{"Fun":70}}}'))
  s.forget('2026-12-30')
  expect(s.days()).toEqual(['2026-12-30']); expect(s.history()).toEqual({})
})
