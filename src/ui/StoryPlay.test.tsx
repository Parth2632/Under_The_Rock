import { readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HOST } from '../story/host'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { LangProvider } from './lang'
import { StoryPlay } from './StoryPlay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
const said: string[] = [], read = { ms: 0 }
vi.mock('../story/voice', async (real) => ({ ...await real<typeof import('../story/voice')>(), canRead: () => true, clipsFor: () => [], read: (lines: string[]) => { said.push(...lines); return new Promise<void>((r) => setTimeout(r, read.ms)) } }))
vi.mock('../story/stage', () => ({ stage: () => ({ run: async () => { said.push('SCENE') }, play: async () => {}, jump: async () => {}, wait: async () => {}, hurry: () => {}, destroy: () => {} }) }))
const lake = JSON.parse(readFileSync('public/stories/lake.json', 'utf8')) as StoryFile, nothing = () => {}, play = vi.fn()
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play, mood: nothing, awake: () => false, ready: nothing, scene: nothing, talk: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const open = (picks: number[] = []) => render(<StoryPlay story={lake} sound={sound} picks={picks} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} />)
beforeEach(() => { said.length = 0; read.ms = 0; vi.useFakeTimers(); play.mockClear(); localStorage.clear() })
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
const aloud = (picks: number[] = [], later = false) => { const heard = { ...sound, awake: () => true } as StorySound; return render(<LangProvider sound={heard}><StoryPlay story={lake} sound={heard} picks={picks} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} later={later} /></LangProvider>) }
test('the narrator is on from the start, says the start button too, and stays off once it was turned off', async () => {
  aloud(); await pass(0.1)
  expect(said.slice(-2)).toEqual([lake.start.say, 'Press the button below and take a selfie.'])
  cleanup(); said.length = 0; localStorage.setItem('utr:aloud', 'off')
  aloud(); await pass(0.1)
  expect(said).toEqual([])
})
test('the next story of the day only names its button, because the player knows where to press', async () => {
  aloud([], true); await pass(0.1)
  expect(said.slice(-2)).toEqual([lake.start.say, lake.start.go])
})
test('the narrator answers first, and then the scene and its line begin together', async () => {
  aloud([1]); await pass(3); said.length = 0
  fireEvent.click(screen.getByRole('button', { name: new RegExp(lake.moments[1].choices[0], 'i') })); await pass(3)
  const scene = said.indexOf('SCENE'), line = said.indexOf(lake.moments[1].reply)
  expect(said.indexOf(said.find((l) => l !== 'SCENE')!)).toBe(0)
  expect(line).toBeGreaterThan(0)
  expect(Math.abs(scene - line)).toBe(1)
})
test('the clock waits while the choice is read', async () => {
  const hurried = () => said.some((l) => HOST.en.hurry.includes(l)) // with the voice on, the warning is spoken
  read.ms = 20_000; aloud([1])
  await pass(37)
  expect(hurried()).toBe(false)
  await pass(20)
  expect(hurried()).toBe(true)
})
