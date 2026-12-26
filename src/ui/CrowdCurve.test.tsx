import { act, cleanup, render, screen } from '@testing-library/react'
import type { Counts } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { CrowdCurve } from './CrowdCurve'

const DATE = '2026-12-26'
const counts: Counts = { date: DATE, players: 31, totals: { 0: 24, 100: 1, 700: 6 }, cracked: [7, 6, 6, 6, 6, 6, 6] }
const mine = (['Fun', 'India', 'Money and you', 'World', 'Politics and civics', 'Science and tech', 'This day in history'] as const).map((topic, i) => ({ topic, points: i ? 0 : 100 }))
const fake = (over: Partial<Crowd> = {}): Crowd => ({ wake: vi.fn(), finish: vi.fn(async () => counts), last: () => null, climbed: () => false, climb: vi.fn(), ...over })
const show = async (crowd: Crowd) => { const view = render(<CrowdCurve crowd={crowd} date={DATE} mine={mine} />); await act(async () => {}); return view }

let seen: (() => void) | undefined
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { constructor(done: (e: unknown[]) => void) { seen = () => done([{ isIntersecting: true }]) } observe() {} disconnect() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

test('shows where I came out, the rare crack, and each layer in words', async () => {
  const { container } = await show(fake())
  expect(container.querySelector('.hill path')).not.toBeNull()
  expect(screen.getByText('You got out further than 80% of players today.')).toBeVisible()
  expect(screen.getByText('Only 23% cracked “Fun”. You did.')).toBeVisible()
  expect(screen.getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual([
    'Bedrock: 24 other players, and you', 'Boulder: 0 other players', 'Rubble: 0 other players', 'Gravel: 0 other players', 'Pebble: 0 other players', 'Daylight: 0 other players', 'Sky: 6 other players',
  ])
  expect(screen.getByText('Taller rock means more players. The lit part scored below you.')).toBeVisible()
})
test('the ground is already there while the crowd is being counted', async () => {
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
test('with no points, it does not say the torch lit anything', async () => {
  const crowd = fake()
  render(<CrowdCurve crowd={crowd} date={DATE} mine={mine.map((m) => ({ ...m, points: 0 }))} />)
  await act(async () => {})
  expect(screen.getByText('Taller rock means more players. The torch is you.')).toBeVisible()
  expect(screen.queryByText(/lit up/)).toBeNull()
})
test('with few players each one is a dot, and there is no curve', async () => {
  const few: Counts = { date: DATE, players: 4, totals: { 100: 2, 300: 2 }, cracked: [1, 1, 1, 1, 1, 1, 1] }
  const { container } = await show(fake({ finish: async () => few }))
  expect(container.querySelectorAll('.one-player')).toHaveLength(3)
  expect(container.querySelector('.hill path')).toBeNull()
  expect(screen.getByText('Each dot is a player. The torch is you. The curve starts at 20 others.')).toBeVisible()
})
test('the torch waits for the crowd and for someone to look, walks once, and then stays', async () => {
  let arrive: (c: Counts) => void = () => {}
  const crowd = fake({ finish: () => new Promise((done) => { arrive = done }) })
  const { container } = await show(crowd)
  const box = () => container.querySelector('.crowd')
  expect(box()).toHaveClass('waiting')
  await act(async () => arrive(counts))
  expect(box()).toHaveClass('waiting'); expect(crowd.climb).not.toHaveBeenCalled()
  act(() => seen!())
  expect(box()).toHaveClass('walking'); expect(crowd.climb).toHaveBeenCalledExactlyOnceWith(DATE)
  cleanup()
  const again = await show(fake({ climbed: () => true }))
  expect(again.container.querySelector('.crowd')).not.toHaveClass('waiting')
})
test('without a way to know what is on screen, the finished picture shows', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const { container } = await show(fake())
  expect(container.querySelector('.crowd')).not.toHaveClass('waiting')
})
