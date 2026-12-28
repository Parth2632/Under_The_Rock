import { dateToMake, tooLate } from './daily'

const at = (india: string) => new Date(`${india}+05:30`)

test('makes tomorrow first', () => expect(dateToMake(at('2027-01-10T14:17'), [])).toBe('2027-01-11'))
test('then the day after', () => expect(dateToMake(at('2027-01-10T14:17'), ['2027-01-11'])).toBe('2027-01-12'))
test('then nothing', () => expect(dateToMake(at('2027-01-10T14:17'), ['2027-01-11', '2027-01-12'])).toBeNull())
test('a late run just after midnight uses the new India date', () => expect(dateToMake(at('2027-01-11T00:05'), [])).toBe('2027-01-12'))
test('goes over the end of a month and a year', () => expect(dateToMake(at('2026-12-31T14:17'), [])).toBe('2027-01-01'))

test('a day can be published until it starts in India, not after', () => {
  expect(tooLate('2027-01-11', at('2027-01-10T23:59'))).toBe(false)
  expect(tooLate('2027-01-11', at('2027-01-11T00:01'))).toBe(true)
})
