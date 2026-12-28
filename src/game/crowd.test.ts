import { crowdLines, isCounts, curveOf, layersOf, type Counts } from './crowd'

const DATE = '2026-12-26'
const counts = (totals: Record<string, number>, cracked = [0, 0, 0, 0, 0, 0, 0]): Counts =>
  ({ date: DATE, players: Object.values(totals).reduce((a, b) => a + b, 0), totals, cracked })
const TOPICS = ['Fun', 'India', 'Money and you', 'World', 'Politics and civics', 'Science and tech', 'This day in history'] as const
const mine = (...points: number[]) => TOPICS.map((topic, i) => ({ topic, points: points[i] ?? 0 }))

test('counts only players with a lower score as beaten, and leaves me out of the others', () => {
  // 100 others: 72 lower, 8 the same, 20 higher
  expect(crowdLines(counts({ 300: 72, 400: 9, 700: 20 }), mine(100, 100, 100, 100))[0]).toBe('You got out further than 72% of players today.')
})
test('a share is rounded down, never up', () => {
  expect(crowdLines(counts({ 0: 2, 400: 1, 700: 1 + 20 }), mine(100, 100, 100, 100))[0]).toMatch(/8%/) // 2 of 23 is 8.7%
})
test('fewer than 20 others gets a head count, not a share', () => {
  const lines = crowdLines(counts({ 0: 19, 700: 1 }), mine(100, 100, 100, 100, 100, 100, 100))
  expect(lines).toEqual(['20 people so far today, and you are one of them.'])
  expect(crowdLines(counts({ 0: 20, 700: 1 }), mine(100, 100, 100, 100, 100, 100, 100))[0]).toBe('You got out further than everyone else today.')
})
test('the first player is told so', () => {
  expect(crowdLines(counts({ 100: 1 }), mine(100))).toEqual(['You are the first one out today.'])
})
test('beating nobody is said kindly and truthfully', () => {
  expect(crowdLines(counts({ 0: 6, 700: 30 }), mine())[0]).toBe('5 other players landed exactly where you did.')
  expect(crowdLines(counts({ 0: 2, 700: 30 }), mine())[0]).toBe('1 other player landed exactly where you did.')
  expect(crowdLines(counts({ 0: 1, 700: 30 }), mine())[0]).toBe('The rock held on to you today.')
})
test('names the rarest question I cracked', () => {
  const c = counts({ 0: 60, 200: 40 }, [90, 80, 18, 60, 5, 70, 70])
  expect(crowdLines(c, mine(100, 0, 100))[1]).toBe('Only 18% cracked “Money and you”. You did.')
})
test('with no rare crack, names the question that beat the most people', () => {
  expect(crowdLines(counts({ 0: 60, 100: 40 }, [90, 80, 58, 60, 38, 70, 70]), mine(100))[1]).toBe('“Politics and civics” beat the most people: 62% missed it.')
  expect(crowdLines(counts({ 0: 60, 100: 40 }, [90, 80, 58, 60, 0, 70, 70]), mine(100))[1]).toBe('Nobody has cracked “Politics and civics” yet.')
  expect(crowdLines(counts({ 700: 40 }, [40, 40, 40, 40, 40, 40, 40]), mine(100, 100, 100, 100, 100, 100, 100))).toHaveLength(1)
})

test('counts the other players in each layer, without me', () => {
  expect(layersOf(counts({ 0: 2, 100: 1, 340: 4, 700: 1 }), 340)).toEqual([3, 0, 0, 3, 0, 0, 1])
})
test('the curve is highest where most players are, and shows two hills when there are two', () => {
  const one = curveOf(counts({ 200: 10, 300: 30, 400: 10 }))!
  expect(one).toHaveLength(71) // every 10 points from 0 to 700
  expect(one.indexOf(Math.max(...one))).toBe(30); expect(Math.max(...one)).toBe(1)
  const two = curveOf(counts({ 100: 40, 600: 20 }))!
  expect(two[10]).toBe(1); expect(two[35]).toBeLessThan(.05); expect(two[60]).toBeCloseTo(.5, 1)
})
test('the curve does not fall away at the ends, where a perfect score or a zero sits', () => {
  const top = curveOf(counts({ 700: 40 }))!, bottom = curveOf(counts({ 0: 40 }))!
  expect(top[70]).toBe(1); expect(bottom[0]).toBe(1)
  const flat = curveOf(counts(Object.fromEntries(Array.from({ length: 71 }, (_, i) => [i * 10, i % 70 ? 2 : 1]))))!
  expect(Math.min(...flat)).toBeGreaterThan(.9)
})
test('with fewer than 20 others there is no curve, because it would be a guess', () => {
  expect(curveOf(counts({ 300: 20 }))).toBeNull()
  expect(curveOf(counts({ 300: 21 }))).not.toBeNull()
})

test.each([
  ['another date', { ...counts({ 0: 1 }), date: '2026-12-25' }],
  ['players that do not add up', { ...counts({ 0: 1 }), players: 5 }],
  ['a half player', counts({ 0: 1.5 })],
  ['a negative count', counts({ 0: -1, 100: 3 })],
  ['a score nobody can get', counts({ 900: 1 })],
  ['a score that is not a number', counts({ '<b>': 1 })],
  ['more cracks than players', counts({ 0: 1 }, [2, 0, 0, 0, 0, 0, 0])],
  ['six questions', counts({ 0: 1 }, [0, 0, 0, 0, 0, 0])],
  ['nothing', null], ['text', 'hello'], ['a list', []],
])('refuses %s from the server', (_, answer) => expect(isCounts(answer, DATE)).toBe(false))
test('accepts a normal answer', () => expect(isCounts(counts({ 0: 1, 240: 3 }, [3, 0, 0, 0, 0, 0, 0]), DATE)).toBe(true))
test('nobody gets further than more than everyone, even when their other device was the one counted', () => {
  const mine = Array.from({ length: 7 }, () => ({ topic: 'Fun' as const, points: 100 }))
  expect(crowdLines(counts({ 0: 30 }), mine)[0]).toBe('You got out further than everyone else today.')
})
