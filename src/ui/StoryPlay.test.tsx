import { readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { StoryPlay } from './StoryPlay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
vi.mock('../story/stage', () => ({ stage: () => ({ run: async () => {}, play: async () => {}, jump: async () => {}, wait: async () => {}, hurry: () => {}, destroy: () => {} }) }))
const lake = JSON.parse(readFileSync('public/stories/lake.json', 'utf8')) as StoryFile, nothing = () => {}, play = vi.fn()
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play, mood: nothing, scene: nothing, talk: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const open = (picks: number[] = []) => render(<StoryPlay story={lake} sound={sound} picks={picks} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} />)
beforeEach(() => { vi.useFakeTimers(); play.mockClear(); localStorage.clear() })
afterEach(() => { cleanup(); vi.useRealTimers() })
const pass = (s: number) => act(async () => { await vi.advanceTimersByTimeAsync(s * 1000) }), bells = () => play.mock.calls.filter(([n]) => n === 'lock').length

test('it opens by saying the story is true, and then puts you in it', () => {
  open()
  const words = document.querySelector('.words')!.textContent!
  expect(words.indexOf('True story.')).toBeGreaterThanOrEqual(0)
  expect(words.indexOf('True story.')).toBeLessThan(words.indexOf(lake.start.say))
})
test('one warning when ten seconds are left, and no more in the same story', async () => {
  open([1])
  await pass(33)
  expect(bells()).toBe(0)
  await pass(4)
  expect(bells()).toBe(1)
  fireEvent.click(screen.getByRole('button', { name: /pump/i }))
  await pass(1)
  await pass(38)
  expect(bells()).toBe(1)
})
