import { POINTS } from './history'
import { fromScore, toScore } from './score'

test('a day’s result travels in the points the server already knows, and comes back the same', () => {
  for (const rights of [[0, 5], [1, 4], [2, 3], [5, 5, 0]]) {
    expect(Object.values(toScore(rights)).every((p) => POINTS.includes(p))).toBe(true)
    expect(fromScore('2026-12-31', toScore(rights), rights.length)).toEqual(rights)
  }
})
test('points of the older games are never read as a result', () => {
  expect(fromScore('2026-12-28', toScore([1, 2]), 2)).toBeNull() // before the picture stories
  expect(fromScore('2026-12-31', { 'Story 1': 80, 'Story 2': 10 }, 2)).toBeNull()
  expect(fromScore('2026-12-31', { 'Story 1': 10 }, 2)).toBeNull(); expect(fromScore('2026-12-31', undefined, 2)).toBeNull()
})
