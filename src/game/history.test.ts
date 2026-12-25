import { bandOf, BANDS, countBands, topicAverages } from './history'
import { makeStore } from './storage'
import { newGame } from './game'

test.each([[0, 'Bedrock'], [100, 'Bedrock'], [140, 'Boulder'], [200, 'Boulder'], [370, 'Gravel'], [640, 'Sky'], [700, 'Sky']])('%i points lands on %s', (score, name) => {
  expect(BANDS[bandOf(score)]).toBe(name)
})
test('days are counted in the layer they landed on', () => {
  expect(countBands({ a: { Fun: 100 }, b: { Fun: 100, India: 100, World: 100 }, c: {} })).toEqual([2, 0, 1, 0, 0, 0, 0])
})
test('topic averages count only the days that topic was played, best first', () => {
  expect(topicAverages({ a: { Fun: 100, India: 0 }, b: { Fun: 40 } })).toEqual([{ topic: 'Fun', average: 70 }, { topic: 'India', average: 0 }])
})

beforeEach(() => localStorage.clear())
test('only the first go at a day file counts, so a repeated backup cannot fill the graph', () => {
  const s = makeStore(localStorage)
  s.record('2000-01-01', { Fun: 40 }); s.record('2000-01-01', { Fun: 100 })
  expect(makeStore(localStorage).history()).toEqual({ '2000-01-01': { Fun: 40 } })
})
test('scores stay when a new day starts', () => {
  const s = makeStore(localStorage)
  s.record('2026-12-26', { Fun: 70 }); s.save('2026-12-27|2026-12-27', newGame()); s.finish('2026-12-27')
  expect(makeStore(localStorage).history()).toEqual({ '2026-12-26': { Fun: 70 } })
})
test('old saves without scores still work, and damaged scores are dropped', () => {
  localStorage.setItem('utr:v1', '{"games":{},"days":["2026-12-26"]}')
  expect(makeStore(localStorage).daysPlayed()).toBe(1)
  localStorage.setItem('utr:v1', '{"games":{},"days":[],"scores":{"a":{"Fun":"lots"},"b":{"Fun":9000},"c":{"Magic":100},"d":{"Fun":70},"e":5}}')
  expect(makeStore(localStorage).history()).toEqual({ d: { Fun: 70 } })
})
