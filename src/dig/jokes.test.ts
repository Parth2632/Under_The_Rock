import { expect, test } from 'vitest'
import { findsOf } from './finds'
import { dayJoke, digJoke } from './jokes'

test('every result has its own line in each story of the day', () => {
  // Five right can't happen: when five are right, so is the sixth.
  const lines = [0, 1, 2, 3, 4, 6].flatMap((right) => [0, 1, 2, 3, 4].map((story) => digJoke(right, story)))
  expect(new Set(lines).size).toBe(30)
  expect(Math.max(...lines.map((l) => l.length))).toBeLessThan(66)
})
test('the end of the day talks about the deepest find, or about finding nothing', () => {
  for (const stories of [3, 4, 5]) {
    const finds = findsOf(stories)
    expect(dayJoke(0, stories)).toMatch(/found nothing/)
    expect(dayJoke(finds[1][0], stories)).toMatch(/TV/)
    expect(new Set(finds.map(([at]) => dayJoke(at, stories))).size).toBe(10)
    expect(finds[9][0]).toBeLessThan(stories * 100)
    expect(dayJoke(stories * 100, stories)).toMatch(/cave painting/)
  }
})
