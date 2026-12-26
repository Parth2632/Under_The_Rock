import { act, cleanup, render, screen } from '@testing-library/react'
import type { Counts } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { CrowdRock } from './CrowdRock'

const DATE = '2026-12-26'
const counts: Counts = { date: DATE, players: 31, totals: { 0: 24, 100: 1, 700: 6 }, cracked: [7, 6, 6, 6, 6, 6, 6] }
const mine = (['Fun', 'India', 'Money and you', 'World', 'Politics and civics', 'Science and tech', 'This day in history'] as const).map((topic, i) => ({ topic, points: i ? 0 : 100 }))
const fake = (over: Partial<Crowd> = {}): Crowd => ({ wake: vi.fn(), finish: vi.fn(async () => counts), last: () => null, climbed: () => false, climb: vi.fn(), ...over })
const show = async (crowd: Crowd) => { const view = render(<CrowdRock crowd={crowd} date={DATE} mine={mine} />); await act(async () => {}); return view }

let seen: (() => void) | undefined
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { constructor(done: (e: unknown[]) => void) { seen = () => done([{ isIntersecting: true }]) } observe() {} disconnect() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

test('shows where I came out, the rare crack, and each layer in words', async () => {
  await show(fake())
  expect(screen.getByText('You got out further than 80% of players today.')).toBeVisible()
  expect(screen.getByText('Only 23% cracked “Fun”. You did.')).toBeVisible()
  expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual([
    'Sky: 6 other players', 'Daylight: 0 other players', 'Pebble: 0 other players', 'Gravel: 0 other players', 'Rubble: 0 other players', 'Boulder: 0 other players', 'Bedrock: 24 other players, and you',
  ])
  expect(screen.getByText('Each dot is about 2 players. The torch is you.')).toBeVisible()
})
test('the rock is already there while the crowd is being counted', async () => {
  await show(fake({ finish: () => new Promise(() => {}) }))
  expect(screen.getByText(/Counting today's crowd/)).toBeVisible()
  expect(screen.getAllByRole('listitem')).toHaveLength(7)
  expect(screen.getByLabelText('Bedrock: you')).toBeVisible()
})
test('a lost server is said plainly, with no numbers', async () => {
  const { container } = await show(fake({ finish: async () => null }))
  expect(screen.getByText(/can't be counted right now/)).toBeVisible()
  expect(container.textContent).not.toMatch(/\d/)
})
test('the last counts show at once on a second look', async () => {
  await show(fake({ last: () => counts, finish: () => new Promise(() => {}) }))
  expect(screen.getByText(/80% of players/)).toBeVisible()
})
test('the torch waits until it is on screen, climbs once, and then stays', async () => {
  const crowd = fake()
  const { container } = await show(crowd)
  const rock = container.querySelector('.crowd')!
  expect(rock).toHaveClass('waiting'); expect(crowd.climb).not.toHaveBeenCalled()
  act(() => seen!())
  expect(rock).toHaveClass('climbing'); expect(crowd.climb).toHaveBeenCalledExactlyOnceWith(DATE)
  cleanup()
  const again = await show(fake({ climbed: () => true }))
  expect(again.container.querySelector('.crowd')).not.toHaveClass('waiting')
})
test('without a way to know what is on screen, the finished picture shows', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const { container } = await show(fake())
  expect(container.querySelector('.crowd')).not.toHaveClass('waiting')
})
