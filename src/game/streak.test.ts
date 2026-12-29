import { streakOn } from './streak'

const dec = (...days: number[]) => days.map((d) => `2026-12-${String(d).padStart(2, '0')}`)
const length = (today: number, ...days: number[]) => streakOn(dec(today)[0], dec(...days)).length

test('days in a row add up, in any order, and a repeat counts once', () => {
  expect(length(26, 26)).toBe(1)
  expect(length(26, 25, 26, 24, 26)).toBe(3)
})
test('one missed day is forgiven, but is not counted as played', () => {
  expect(length(26, 23, 24, 26)).toBe(3)
})
test('two missed days in a row end the streak', () => {
  expect(length(26, 22, 23, 26)).toBe(1)
})
test('a second miss inside seven days ends it at that miss, not at zero', () => {
  // Missed 19 and 25: six days apart.
  expect(length(26, 17, 18, 20, 21, 22, 23, 24, 26)).toBe(6)
})
test('misses seven days apart are both forgiven', () => {
  // Missed 18 and 25.
  expect(length(26, 16, 17, 19, 20, 21, 22, 23, 24, 26)).toBe(9)
})
test('before today is played, yesterday still holds the streak and today is no miss', () => {
  expect(length(26, 23, 25)).toBe(2)
  expect(length(26, 24, 25)).toBe(2)
})
test('it works across months, years and leap days', () => {
  expect(streakOn('2027-01-01', ['2026-12-31', '2027-01-01']).length).toBe(2)
  expect(streakOn('2028-03-01', ['2028-02-28', '2028-02-29', '2028-03-01']).length).toBe(3)
})
test('damaged and future dates are ignored', () => {
  expect(streakOn('2026-12-26', ['x', '', '2026-13-45', '2026-12-27', '2026-12-26']).length).toBe(1)
  expect(streakOn('2026-12-26', [])).toMatchObject({ length: 0 })
})
test('the last seven days say what happened, oldest first', () => {
  const week = streakOn('2026-12-26', dec(20, 23, 24, 26)).week
  expect(week.map((d) => d.date)).toEqual(dec(20, 21, 22, 23, 24, 25, 26))
  expect(week.map((d) => d.state)).toEqual(['played', 'away', 'away', 'played', 'played', 'forgiven', 'played'])
})
test('a miss before the first day ever played was not forgiven, it was just before', () => {
  expect(streakOn('2026-12-26', dec(25, 26)).week.filter((d) => d.state === 'forgiven')).toEqual([])
})

const paused = (today: number, off: number[], ...days: number[]) => streakOn(dec(today)[0], dec(...days), dec(...off))
test('a paused day neither breaks a streak nor adds to it, and uses up no forgiven day', () => {
  expect(paused(26, [25], 23, 24, 26).length).toBe(3)
  expect(paused(26, [24, 25], 22, 23, 26).length).toBe(3) // two in a row
  expect(paused(26, [25], 21, 22, 24, 26).length).toBe(4) // 23 is still forgiven
  expect(paused(26, [24], 22, 23, 26).length).toBe(3) // a miss right after a pause is forgiven too
  expect(paused(26, [26], 24, 25).length).toBe(2) // on the paused day itself
})
test('someone who played before the pause was set keeps that day', () => expect(paused(26, [25], 24, 25, 26).length).toBe(3))
test('a pause does not join two streaks that a real gap ended', () => expect(paused(26, [24], 21, 22, 26).length).toBe(1))
test('a paused day is shown as a day without a game', () => {
  expect(paused(26, [25], 24, 26).week.map((d) => d.state).slice(-3)).toEqual(['played', 'paused', 'played'])
})
