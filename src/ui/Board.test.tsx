import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Accepted } from '../day/types'
import { Board } from './Board'

const accepted: Accepted[] = Array.from({ length: 12 }, (_, i) => ({ name: `Snack ${i}`, match: [`s${i}`], category: i === 0 ? 'Common' : i === 1 ? 'Uncommon' : 'Rare' }))

test('each shelf starts with only three, so the news story is close', () => {
  render(<Board accepted={accepted} />)
  expect(screen.getAllByRole('listitem').map((n) => n.textContent)).toEqual(['Snack 2', 'Snack 3', 'Snack 4', 'Snack 1', 'Snack 0'])
})
test('a long shelf is cut short, but never hides what the player found', async () => {
  render(<Board accepted={accepted} found={['Snack 11']} />)
  expect(screen.getByText('Snack 11')).toBeVisible()
  expect(screen.queryByText('Snack 9')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Show all 12' }))
  expect(screen.getByText('Snack 9')).toBeVisible()
  expect(screen.queryByRole('button')).toBeNull()
})
