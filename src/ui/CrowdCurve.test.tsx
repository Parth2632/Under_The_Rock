import { act, cleanup, render, screen } from '@testing-library/react'
import type { Counts } from '../game/crowd'
import type { Crowd } from '../game/crowdLink'
import { CrowdCurve } from './CrowdCurve'

const DATE = '2026-12-26'
const counts: Counts = { date: DATE, players: 31, totals: { 0: 24, 10: 1, 300: 6 }, perfect: [7, 6, 6] }
const mine = ['the dropped catch', 'the ghee question', 'the stolen bridge'].map((about, i) => ({ about, points: i ? 0 : 100, perfect: !i }))
const fake = (over: Partial<Crowd> = {}): Crowd => ({ wake: vi.fn(), finish: vi.fn(async () => counts), last: () => null, climbed: () => false, climb: vi.fn(), ...over })
const show = async (crowd: Crowd) => { const view = render(<CrowdCurve crowd={crowd} date={DATE} mine={mine} />); await act(async () => {}); return view }

let seen: (() => void) | undefined
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { constructor(done: (e: unknown[]) => void) { seen = () => done([{ isIntersecting: true }]) } observe() {} disconnect() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

test('shows how deep I got, the rare perfect story, and a hill with my part lit', async () => {
  const { container } = await show(fake())
  expect(container.querySelectorAll('.plot > i')).toHaveLength(31)
  expect(container.querySelectorAll('.plot > i.lit')).toHaveLength(11) // 0 to 100 m
  expect(screen.getByText('You dug deeper than 83% of players today.')).toBeVisible()
  expect(screen.getByText('Only 23% got all 6 in “the dropped catch”. You did.')).toBeVisible()
  expect(screen.getByText('Taller means more players stopped there.')).toBeVisible()
})
test('says that it is still counting', async () => {
  const { container } = await show(fake({ finish: () => new Promise(() => {}) }))
  expect(screen.getByText(/Counting today's crowd/)).toBeVisible()
  expect(container.querySelectorAll('.plot > i')).toHaveLength(0)
  expect(screen.getByText('You, 100 m')).toBeInTheDocument()
})
test('a lost server is said plainly, with no made-up crowd', async () => {
  const { container } = await show(fake({ finish: async () => null }))
  expect(screen.getByText(/can't be counted right now/)).toBeVisible()
  expect(container.querySelectorAll('.plot > i, .plot > b')).toHaveLength(0)
})
test('the last counts show at once on a second look', async () => {
  await show(fake({ last: () => counts, finish: () => new Promise(() => {}) }))
  expect(screen.getByText(/83% of players/)).toBeVisible()
})
test('with few players each one is a block, and there is no hill', async () => {
  const few: Counts = { date: DATE, players: 4, totals: { 100: 2, 200: 2 }, perfect: [1, 1, 1] }
  const { container } = await show(fake({ finish: async () => few }))
  expect(container.querySelectorAll('.plot > b')).toHaveLength(3)
  expect(container.querySelectorAll('.plot > i')).toHaveLength(0)
  expect(screen.getByText('Each block is a player. The hill starts at 20 others.')).toBeVisible()
})
test('the hill waits for the crowd and for someone to look, rises once, and then stays', async () => {
  let arrive: (c: Counts) => void = () => {}
  const crowd = fake({ finish: () => new Promise((done) => { arrive = done }) })
  const { container } = await show(crowd)
  const box = () => container.querySelector('.crowd')
  expect(box()).toHaveClass('waiting')
  await act(async () => arrive(counts))
  expect(box()).toHaveClass('waiting'); expect(crowd.climb).not.toHaveBeenCalled()
  act(() => seen!())
  expect(box()).toHaveClass('rising'); expect(crowd.climb).toHaveBeenCalledExactlyOnceWith(DATE)
  cleanup()
  const again = await show(fake({ climbed: () => true }))
  expect(again.container.querySelector('.crowd')).not.toHaveClass('waiting')
})
test('without a way to know what is on screen, the finished picture shows', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const { container } = await show(fake())
  expect(container.querySelector('.crowd')).not.toHaveClass('waiting')
})
