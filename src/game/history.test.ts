import { isDayScore, nearBest, POINTS, scoreOf } from './history'
import { begin, dig, newGame, next } from './rules'
import { makeStore } from './storage'

const deep = (...points: number[]) => Object.fromEntries(points.map((p, i) => [`Story ${i + 1}`, p]))
beforeEach(() => localStorage.clear())

test('a day is saved as one score for each story', () => {
  let g = newGame()
  for (const order of [[0, 1, 2, 3, 4, 5], [1, 0, 2, 3, 4, 5]]) g = next(dig({ ...begin(g, 0), order }), 5)
  expect(scoreOf(g)).toEqual({ 'Story 1': 100, 'Story 2': 40 })
})
test('says how close a day came to the best one, and only when it is true', () => {
  const past = { '2026-12-29': deep(100, 100, 20), '2026-12-30': deep(10, 0, 0), '2026-12-28': { Fun: 100, India: 100, World: 100 } }
  expect(nearBest(260, past, '2026-12-31', 3)).toBe('Your deepest day yet, by 40 m.')
  expect(nearBest(220, past, '2026-12-31', 3)).toBe('Level with your deepest day.')
  expect(nearBest(200, past, '2026-12-31', 3)).toBe('Only 20 m from your deepest day.')
  expect(nearBest(100, past, '2026-12-31', 3)).toBeNull()
  expect(nearBest(0, past, '2026-12-31', 3)).toBeNull()
})
test('days from the old game are never compared with this one', () => {
  expect(nearBest(100, { '2026-12-28': { Fun: 100, India: 100, World: 100 } }, '2026-12-31', 3)).toBeNull()
  expect(nearBest(100, { '2026-12-31': deep(100, 0, 0) }, '2026-12-31', 3)).toBeNull()
})
test('a long day is only compared with other long days', () => {
  const past = { '2026-12-29': deep(100, 100, 100), '2026-12-30': deep(100, 100, 100, 100, 100), '2027-01-01': deep(10, 0, 0, 0, 0) }
  expect(nearBest(480, past, '2027-01-02', 5)).toBe('Only 20 m from your deepest day.')
  expect(nearBest(500, past, '2027-01-02', 5)).toBe('All the way down, again.')
  expect(nearBest(300, past, '2027-01-02', 3)).toBe('All the way down, again.')
  expect(nearBest(300, past, '2027-01-02', 4)).toBeNull()
})
test('scores from both games are accepted, and nothing else', () => {
  for (const good of [deep(100, 80, 40), { Fun: 70, 'Money and you': 40 }, {}]) expect(isDayScore(good)).toBe(true)
  for (const bad of [{ Magic: 100 }, { 'Story 6': 10 }, { 'Story 1': 101 }, { 'Story 1': '10' }, [], null, 5]) expect(isDayScore(bad)).toBe(false)
  expect(POINTS).toEqual([0, 10, 20, 30, 40, 70, 80, 100])
})
test('only the first go at a day file counts', () => {
  const s = makeStore(localStorage)
  s.record('2026-12-29', deep(40, 0, 0)); s.record('2026-12-29', deep(100, 100, 100))
  expect(makeStore(localStorage).history()).toEqual({ '2026-12-29': deep(40, 0, 0) })
})
test('a streak from the old game stays, and damaged scores are dropped', () => {
  localStorage.setItem('utr:v1', '{"games":{"2026-12-28|2026-12-28":{"phase":"out","index":6,"results":[]}},"days":["2026-12-27","2026-12-28"],"scores":{"a":{"Fun":"lots"},"b":{"Fun":9000},"d":{"Fun":70}}}')
  const s = makeStore(localStorage)
  expect(s.daysPlayed()).toBe(2); expect(s.history()).toEqual({ d: { Fun: 70 } }); expect(s.load('2026-12-28|2026-12-28')).toBeNull()
})
