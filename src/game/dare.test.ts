import { dareLink, dareResult, readDare } from './dare'

test('a challenge link carries the score and the day, and nothing about the player', () => {
  const link = dareLink('https://game.example/rock/', '2026-12-28', 220)
  expect(link).toBe('https://game.example/rock/?beat=220&day=2026-12-28')
  expect(readDare(new URL(link).search, '2026-12-28')).toBe(220)
})
test.each([
  ['another day', '?beat=220&day=2026-12-27'], ['no day', '?beat=220'], ['no score', '?day=2026-12-28'], ['too many points', '?beat=510&day=2026-12-28'],
  ['a score nobody can get', '?beat=221&day=2026-12-28'], ['text', '?beat=<b>1&day=2026-12-28'], ['a minus', '?beat=-10&day=2026-12-28'], ['nothing', ''],
])('ignores a link with %s', (_, search) => expect(readDare(search, '2026-12-28')).toBeNull())
test('says who won, kindly', () => {
  expect(dareResult(290, 220)).toBe('You dug deeper than your friend, 290 m to 220 m.')
  expect(dareResult(220, 220)).toBe('You and your friend are level, at 220 m.')
  expect(dareResult(180, 220)).toBe('Your friend is still deeper, 220 m to 180 m.')
})
