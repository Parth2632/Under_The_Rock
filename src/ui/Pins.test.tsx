import { render, screen } from '@testing-library/react'
import type { Accepted } from '../day/types'
import { Pins } from './Pins'

const accepted: Accepted[] = Array.from({ length: 9 }, (_, i) => ({ name: `Snack ${i}`, match: [`s${i}`], category: i % 2 ? 'Common' : 'Uncommon' }))
const names = (n: number) => accepted.slice(0, n).map((a) => a.name)

test('nothing is on the wall before the first right answer', () => {
  const { container } = render(<Pins accepted={accepted} found={[]} />)
  expect(container).toBeEmptyDOMElement()
})
test('every found answer gets a note in the colour of its category, newest first', () => {
  render(<Pins accepted={accepted} found={names(3)} />)
  const notes = screen.getAllByRole('listitem')
  expect(notes.map((n) => n.textContent)).toEqual(['Snack 2', 'Snack 1', 'Snack 0'])
  expect(notes.map((n) => n.className)).toEqual(['uncommon', 'common', 'uncommon'])
})
test('a long list is cut short, so it never covers the question', () => {
  render(<Pins accepted={accepted} found={names(9)} />)
  expect(screen.getAllByRole('listitem').map((n) => n.textContent)).toEqual(['Snack 8', 'Snack 7', 'Snack 6', 'Snack 5', 'Snack 4', '+4 more'])
})
