import { render, screen } from '@testing-library/react'
import { StreakStrip } from './StreakStrip'

const show = (...days: number[]) => render(<StreakStrip today="2026-12-26" days={days.map((d) => `2026-12-${d}`)} />)

test('a first day starts a streak without empty marks', () => {
  show(26)
  expect(screen.getByText(/Your streak starts today/)).toBeVisible()
  expect(screen.queryByRole('list')).toBeNull()
})
test('a broken streak is not called lost', () => {
  const { container } = show(20, 21, 22, 26)
  expect(screen.getByText(/Your streak starts today/)).toBeVisible()
  expect(container.textContent).not.toMatch(/lost|broke|ended/i)
})
test('days in a row show the count and each day by name', () => {
  show(24, 25, 26)
  expect(screen.getByText('3-day streak')).toBeVisible()
  expect(screen.getByLabelText('Saturday: played')).toBeVisible()
  expect(screen.getByLabelText('Wednesday: not played')).toBeVisible()
})
test('a forgiven day is named, and does not count', () => {
  show(23, 24, 26)
  expect(screen.getByText('3-day streak')).toBeVisible()
  expect(screen.getByLabelText('Friday: missed, and forgiven')).toBeVisible()
  expect(screen.getByText(/You missed Friday/)).toBeVisible()
})
