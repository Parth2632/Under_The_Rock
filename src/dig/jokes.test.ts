import { expect, test } from 'vitest'
import { FINDS } from './finds'
import { dayJoke, digJoke } from './jokes'

test('every result has its own line in each story of the day', () => {
  // Five right can't happen: when five are right, so is the sixth.
  const lines = [0, 1, 2, 3, 4, 6].flatMap((right) => [0, 1, 2].map((story) => digJoke(right, story)))
  expect(new Set(lines).size).toBe(18)
  expect(Math.max(...lines.map((l) => l.length))).toBeLessThan(66)
})
test('the end of the day talks about the deepest find, or about finding nothing', () => {
  expect(dayJoke(0)).toMatch(/found nothing/)
  expect(dayJoke(FINDS[1][0])).toMatch(/TV/)
  expect(new Set(FINDS.map(([at]) => dayJoke(at))).size).toBe(FINDS.length)
  expect(dayJoke(300)).toMatch(/cave painting/)
})
