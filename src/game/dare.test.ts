import { dareLink, dareResult, readDare } from './dare'
import { soClose } from './history'

test('a challenge link carries the score and the day, and nothing about the player', () => {
  const link = dareLink('https://game.example/rock/', '2026-12-28', 420)
  expect(link).toBe('https://game.example/rock/?beat=420&day=2026-12-28')
  expect(readDare(new URL(link).search, '2026-12-28')).toBe(420)
})
test.each([
  ['another day', '?beat=420&day=2026-12-27'], ['no day', '?beat=420'], ['no score', '?day=2026-12-28'], ['too many points', '?beat=710&day=2026-12-28'],
  ['a score nobody can get', '?beat=421&day=2026-12-28'], ['text', '?beat=<b>1&day=2026-12-28'], ['a minus', '?beat=-10&day=2026-12-28'], ['nothing', ''],
])('ignores a link with %s', (_, search) => expect(readDare(search, '2026-12-28')).toBeNull())
test('says who won, kindly', () => {
  expect(dareResult(490, 420)).toBe('You beat your friend, 490 to 420.')
  expect(dareResult(420, 420)).toBe('You and your friend are level, on 420.')
  expect(dareResult(380, 420)).toBe('Your friend is still ahead, 420 to 380.')
})

const days = { '2026-12-26': { Fun: 100, India: 100, World: 100 }, '2026-12-28': { Fun: 40 } } as const
test('a best day is said, and compared only with other days', () => {
  expect(soClose(340, days, '2026-12-28')).toBe('Your best day yet, by 40 points.')
  expect(soClose(300, days, '2026-12-28')).toBe('Level with your best day.')
  expect(soClose(270, days, '2026-12-28')).toBe('Only 30 points from your best day.')
})
test('says so close only when one better answer was really enough', () => {
  expect(soClose(280, {}, '2026-12-28')).toBe('So close: one better answer and you were on Gravel.') // Gravel starts at 310
  expect(soClose(270, {}, '2026-12-28')).toBeNull()
  expect(soClose(700, {}, '2026-12-28')).toBeNull()
  expect(soClose(0, {}, '2026-12-28')).toBeNull()
})
