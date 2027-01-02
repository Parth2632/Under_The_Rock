import { readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HOST } from '../story/host'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { inLang } from '../story/words'
import { LangProvider } from './lang'
import { StoryPlay } from './StoryPlay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
const said: string[] = [], read = { ms: 0 }
vi.mock('../story/voice', async (real) => ({ ...await real<typeof import('../story/voice')>(), canRead: () => true, clipsFor: () => [], read: (lines: string[]) => { said.push(...lines); return new Promise<void>((r) => setTimeout(r, read.ms)) } }))
vi.mock('../story/world', async (real) => ({ ...await real<typeof import('../story/world')>(), still: () => '' }))
vi.mock('../story/stage', () => ({ stage: () => ({ run: async () => { said.push('SCENE') }, play: async () => {}, jump: async () => {}, wait: async () => {}, hurry: () => {}, destroy: () => {} }) }))
const lake = JSON.parse(readFileSync('public/stories/lake.json', 'utf8')) as StoryFile, nothing = () => {}, play = vi.fn()
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play, mood: nothing, awake: () => false, ready: nothing, scene: nothing, talk: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const open = (picks: number[] = []) => render(<StoryPlay story={lake} sound={sound} picks={picks} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} />)
beforeEach(() => { said.length = 0; read.ms = 0; vi.useFakeTimers(); play.mockClear(); localStorage.clear() })
afterEach(() => { cleanup(); vi.useRealTimers() })
const pass = (s: number) => act(async () => { await vi.advanceTimersByTimeAsync(s * 1000) }), bells = () => play.mock.calls.filter(([n]) => n === 'lock').length

test('it opens with one page about the news, and one tap starts the scene that says who you are', async () => {
  open()
  const words = document.querySelector('.say')!.textContent!
  expect(words.indexOf('True story.')).toBeGreaterThanOrEqual(0)
  expect(words.indexOf('True story.')).toBeLessThan(words.indexOf(lake.start.from!)); expect(words).not.toContain(lake.start.say)
  fireEvent.click(screen.getByRole('button', { name: 'Take a selfie' })); expect(document.querySelector('.say')!.textContent).toBe(lake.start.say)
  await pass(12); expect(document.querySelector('.two:not(.wait)')).not.toBeNull()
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
  aloud(); await pass(0.1); expect(said.slice(-2)).toEqual([lake.start.from, 'Press the button below and take a selfie.'])
  fireEvent.click(screen.getByRole('button', { name: 'Take a selfie' })); await pass(0.1); expect(said).toContain(lake.start.say)
  cleanup(); said.length = 0; localStorage.setItem('utr:aloud', 'off')
  aloud(); await pass(0.1)
  expect(said).toEqual([])
})
test('the next story of the day says where to press too, for someone who only listens', async () => {
  aloud([], true); await pass(0.1)
  expect(said.slice(-2)).toEqual([lake.start.from, 'Press the button below and take a selfie.'])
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

test('a wrong choice is answered at once, in one line, and no invented scene plays', async () => {
  aloud([1]); await pass(3); said.length = 0
  const m = lake.moments[1]
  fireEvent.click(screen.getByRole('button', { name: new RegExp(m.choices[1], 'i') })); await pass(3)
  const words = said.filter((l) => l !== 'SCENE')
  expect(words[0]).toBe(m.other); expect(words[2]).toBe(m.reply); expect(said.filter((l) => l === 'SCENE')).toHaveLength(1)
})
test('after a wrong choice there is one tease and then the truth, which is never announced twice', async () => {
  aloud([1]); await pass(3); said.length = 0
  const m = lake.moments[1]
  fireEvent.click(screen.getByRole('button', { name: new RegExp(m.choices[1 - m.real], 'i') })); await pass(3)
  const words = said.filter((l) => l !== 'SCENE'), tease = words.slice(words.indexOf(m.other) + 1, words.indexOf(m.reply))
  expect(tease).toHaveLength(1); expect([...HOST.en.miss, ...HOST.en.broke, ...HOST.en.quickWrong]).toContain(tease[0])
})
test('a right choice is not told its own answer again, and a hidden answer is judged after its scene', async () => {
  for (const k of lake.moments.keys()) { const m = lake.moments[k]
    cleanup(); aloud(lake.moments.slice(0, k).map((x) => x.real)); await pass(3); if (!k) { fireEvent.click(screen.getByRole('button', { name: 'Take a selfie' })); await pass(12) } said.length = 0
    fireEvent.click(document.querySelectorAll('.two button')[m.real]); await pass(4)
    expect(said.filter((l) => l.startsWith('The right answer'))).toEqual([])
    if (m.secret) expect(said.slice(said.indexOf('SCENE')).some((l) => Object.values(HOST.en).flat().includes(l as never))).toBe(true)
  }
})
test('the full news ends with a closing line before the button', async () => {
  aloud(lake.moments.map((m) => m.real)); await pass(3)
  expect(HOST.en.close).toContain(said.at(-2)); expect(said.at(-3)).toBe(lake.told.at(-1)!.text.replaceAll('*', ''))
})
test('a new player is told what to tap, once', async () => {
  const heard = { ...sound, awake: () => true } as StorySound, show = (picks: number[]) => render(<LangProvider sound={heard}><StoryPlay fresh story={lake} sound={heard} picks={picks} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} /></LangProvider>)
  show([]); await pass(0.1); fireEvent.click(screen.getByRole('button', { name: 'Take a selfie' })); await pass(12)
  expect(said.at(-1)).toBe(HOST.en.guide[0]); expect(document.querySelector('.guide')).not.toBeNull()
  cleanup(); said.length = 0; show([1]); await pass(3)
  expect(said).not.toContain(HOST.en.guide[0])
})
test('while the settings are open no time runs, and afterwards the question is read again', async () => {
  aloud([1]); await pass(3); fireEvent.click(screen.getByRole('button', { name: 'Settings' })); said.length = 0
  await pass(60); expect(said).toEqual([]); expect(document.querySelector('.two:not(.wait)')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Done' })); await pass(0.1)
  expect(said[0]).toBe(lake.moments[1].say)
})
test('Hinglish shows English letters and still asks for the Hindi recording', async () => {
  localStorage.setItem('utr:lang', 'roman'); const hindi = inLang(lake, 'hi'), heard = { ...sound, awake: () => true } as StorySound
  render(<LangProvider sound={heard}><StoryPlay story={hindi} sound={heard} picks={[]} onPick={nothing} button={{ says: 'Next' }} onNext={nothing} /></LangProvider>); await pass(0.1)
  expect(document.querySelector('.tale')!.textContent!.replace('हिन्दी', '')).not.toMatch(/[\u0900-\u097f]/)
  expect(said).toContain(hindi.start.from)
})
