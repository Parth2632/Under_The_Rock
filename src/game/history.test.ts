import { isDayScore, POINTS } from './history'

const deep = (...points: number[]) => Object.fromEntries(points.map((p, i) => [`Story ${i + 1}`, p]))
test('points from both older games are accepted, and nothing else', () => {
  for (const good of [deep(100, 80, 40), { Fun: 70, 'Money and you': 40 }, {}]) expect(isDayScore(good)).toBe(true)
  for (const bad of [{ Magic: 100 }, { 'Story 6': 10 }, { 'Story 1': 101 }, { 'Story 1': '10' }, [], null, 5]) expect(isDayScore(bad)).toBe(false)
  expect(POINTS).toEqual([0, 10, 20, 30, 40, 70, 80, 100])
})
