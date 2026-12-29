import { crowdLines, curveOf, isCounts, type Counts } from './crowd'

const DATE = '2026-12-29'
const counts = (totals: Record<string, number>, perfect = [0, 0, 0]): Counts => ({ date: DATE, players: Object.values(totals).reduce((a, b) => a + b, 0), totals, perfect })
const mine = (...points: number[]) => ['The bridge', 'The ghee', 'The catch'].map((about, i) => ({ about, points: points[i] ?? 0, perfect: points[i] >= 80 }))

test('counts only players who stopped higher up as beaten, and leaves me out of the others', () => {
  expect(crowdLines(counts({ 100: 72, 200: 9, 300: 20 }), mine(100, 100))[0]).toBe('You dug deeper than 72% of players today.')
})
test('a share is rounded down, never up', () => {
  expect(crowdLines(counts({ 0: 2, 200: 1, 300: 21 }), mine(100, 100))[0]).toMatch(/8%/) // 2 of 23 is 8.7%
})
test('fewer than 20 others gets a head count, not a share', () => {
  expect(crowdLines(counts({ 0: 19, 300: 1 }), mine(100, 100, 100))).toEqual(['20 people have dug so far today, and you are one of them.'])
  expect(crowdLines(counts({ 0: 20, 300: 1 }), mine(100, 100, 100))[0]).toBe('You dug deeper than everyone else today.')
})
test('the first player is told so', () => expect(crowdLines(counts({ 100: 1 }), mine(100))).toEqual(['You are the first one down today.']))
test('beating nobody is said kindly and truthfully', () => {
  expect(crowdLines(counts({ 0: 6, 300: 30 }), mine())[0]).toBe('5 other players stopped exactly where you did.')
  expect(crowdLines(counts({ 0: 2, 300: 30 }), mine())[0]).toBe('1 other player stopped exactly where you did.')
  expect(crowdLines(counts({ 0: 1, 300: 30 }), mine())[0]).toBe('The rock won today.')
})
test('names the rarest story I got fully right', () => {
  expect(crowdLines(counts({ 0: 60, 200: 40 }, [90, 18, 5]), mine(100, 80, 20))[1]).toBe('Only 18% got all 6 in “The ghee”. You did.')
})
test('without one, names the story that beat the most people', () => {
  expect(crowdLines(counts({ 0: 60, 100: 40 }, [90, 38, 60]), mine(100))[1]).toBe('“The ghee” beat the most people: 62% missed at least one.')
  expect(crowdLines(counts({ 0: 60, 100: 40 }, [90, 0, 60]), mine(100))[1]).toBe('Nobody has got all 6 in “The ghee” yet.')
  expect(crowdLines(counts({ 300: 40 }, [40, 40, 40]), mine(100, 100, 100))).toHaveLength(1)
})
test('the curve is highest where most players are, and shows two hills when there are two', () => {
  const one = curveOf(counts({ 100: 10, 150: 30, 200: 10 }), 3)!
  expect(one).toHaveLength(31); expect(one.indexOf(Math.max(...one))).toBe(15); expect(Math.max(...one)).toBe(1)
  const two = curveOf(counts({ 50: 40, 250: 20 }), 3)!
  expect(two[5]).toBe(1); expect(two[15]).toBeLessThan(.05); expect(two[25]).toBeCloseTo(.5, 1)
})
test('the curve does not fall away at the ends, where a perfect day or a zero sits', () => {
  expect(curveOf(counts({ 300: 40 }), 3)![30]).toBe(1); expect(curveOf(counts({ 0: 40 }), 3)![0]).toBe(1)
})
test('with fewer than 20 others there is no curve, because it would be a guess', () => {
  expect(curveOf(counts({ 150: 20 }), 3)).toBeNull(); expect(curveOf(counts({ 150: 21 }), 3)).not.toBeNull()
})
test.each([
  ['another date', { ...counts({ 0: 1 }), date: '2026-12-25' }], ['players that do not add up', { ...counts({ 0: 1 }), players: 5 }],
  ['a half player', counts({ 0: 1.5 })], ['a negative count', counts({ 0: -1, 100: 3 })], ['a depth nobody can reach', counts({ 510: 1 })],
  ['a depth that is not a number', counts({ '<b>': 1 })], ['more perfect stories than players', counts({ 0: 1 }, [2, 0, 0])],
  ['counts of the old game', { date: DATE, players: 1, totals: { 100: 1 }, cracked: [1, 0, 0, 0, 0, 0, 0] }], ['nothing', null], ['text', 'hello'], ['a list', []],
])('refuses %s from the server', (_, answer) => expect(isCounts(answer, DATE)).toBe(false))
test('a day of five stories has a longer curve, and a made-up depth stays inside a short one', () => {
  expect(curveOf(counts({ 500: 40 }), 5)).toHaveLength(51); expect(curveOf(counts({ 500: 40 }), 5)![50]).toBe(1)
  expect(curveOf(counts({ 500: 40 }), 3)).toHaveLength(31)
  expect(isCounts(counts({ 500: 1 }, [1, 1, 1, 1, 1]), DATE)).toBe(true); expect(isCounts(counts({ 500: 1 }, [1, 1, 1, 1, 1, 1]), DATE)).toBe(false)
})
test('a story nobody finished may be missing from the counts', () =>
  expect(crowdLines(counts({ 0: 40 }, [9, 9, 9]), [...mine(0, 0, 0), { about: 'The otter', points: 0, perfect: false }])[1]).toBe('Nobody has got all 6 in “The otter” yet.'))
test('accepts a normal answer', () => expect(isCounts(counts({ 0: 1, 240: 3 }, [3, 0, 0]), DATE)).toBe(true))
