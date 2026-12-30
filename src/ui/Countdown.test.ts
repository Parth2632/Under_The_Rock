import { minutesLeft } from './Countdown'

test('the wait ends at midnight in India', () => {
  expect(minutesLeft(Date.parse('2026-12-31T23:59:30+05:30'))).toBe(1)
  expect(minutesLeft(Date.parse('2026-12-31T21:30:00+05:30'))).toBe(150)
  expect(minutesLeft(Date.parse('2027-01-01T00:00:00+05:30'))).toBe(1440)
})
