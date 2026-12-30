import { readFileSync } from 'node:fs'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import { makeDay } from './day/fixture'
import { todayInIndia } from './day/loadDay'
import type { Account } from './game/account'
import { makeStore } from './game/storage'
import type { Sound } from './sound/sound'
import { dayFrom, keepShare, savePicks } from './story/tales'
import type { StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import TaleApp from './TaleApp'

vi.mock('./story/pics', async (real) => ({ ...await real<typeof import('./story/pics')>(), cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
vi.mock('./story/stage', () => ({ stage: () => new Proxy({}, { get: () => () => Promise.resolve() }) }))
const file = (n: string) => JSON.parse(readFileSync(`public/stories/${n}.json`, 'utf8')) as StoryFile
const nothing = () => {}
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play: nothing, mood: nothing, scene: nothing, talk: nothing, awake: () => false, ready: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const today = todayInIndia(new Date()), tale = { date: today, stories: ['lake', 'ipl'] }
const load = async (names: string[]) => names.map(file), noTale = async () => null
const all = Object.fromEntries(tale.stories.map((id) => [id, file(id).moments.map((m) => m.real as number)]))
const out = { status: 'out', pending: 0 }
const account = { state: () => out, subscribe: () => nothing, sync: async () => {}, signIn: async () => {}, signOut: async () => {}, erase: async () => {} } as unknown as Account
const open = (props: Partial<Parameters<typeof TaleApp>[0]> = {}) => { const store = makeStore(localStorage), onOut = vi.fn(), onFail = vi.fn(); render(<TaleApp tale={tale} pauses={[]} store={store} account={null} shut={false} onOut={onOut} onFail={onFail} sound={sound} load={load} tales={noTale} {...props} />); return { store, onOut, onFail } }
beforeEach(() => { localStorage.clear(); vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => { const id = /stories\/([a-z-]+)\.json/.exec(String(url))?.[1]; return new Response(id ? JSON.stringify(file(id)) : '[]') }) })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

test('a finished day counts for the streak, once', async () => {
  savePicks(today, all)
  const { store, onOut } = open()
  expect(await screen.findByText(/10 out of 10/)).toBeInTheDocument()
  await waitFor(() => expect(store.days()).toEqual([today]))
  expect(onOut).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Your streak starts today. You can miss one day in seven.')).toBeInTheDocument()
})
test('tomorrow is named only when tomorrow is ready', async () => {
  savePicks(today, all)
  open({ tales: async (d) => (d === dayFrom(today, 1) ? { date: d, stories: ['apple'] } : null) })
  expect(await screen.findByText(`Tomorrow: ${file('apple').about}`)).toBeInTheDocument()
})
test('the first story is free, and the second asks for a sign-in', async () => {
  savePicks(today, { lake: all.lake })
  const { store } = open({ account, shut: true })
  expect(await screen.findByText(/That was the free story/)).toBeInTheDocument()
  expect(store.days()).toEqual([])
})
test('someone who played yesterday is greeted for it', async () => {
  keepShare(dayFrom(today, -1), 0.1)
  open()
  await waitFor(() => expect(document.body.textContent).toContain('I tricked you a lot yesterday. Want revenge?'))
})
test('when no story opens, the ordering game takes over', async () => {
  const { onFail } = open({ load: async () => [] })
  await waitFor(() => expect(onFail).toHaveBeenCalledTimes(1))
})

const game = { load: async () => ({ day: makeDay(today), repeat: false }), sound: { mode: () => 'on', music: () => true, attach: () => nothing, setMode: nothing, setMusic: nothing, musicHere: nothing, play: nothing } as unknown as Sound }
test('the game opens the picture stories on a day that has them', async () => {
  render(<App {...game} pauses={async () => []} store={makeStore(localStorage)} tales={async () => tale} />)
  await waitFor(() => expect(document.querySelector('.tale')).not.toBeNull(), { timeout: 9000 })
}, 12000)
test('a half-played ordering game gives way to the picture stories, and a finished one stays', async () => {
  const store = makeStore(localStorage), g = { index: 0, phase: 'dug', order: [0, 1, 2, 3, 4, 5], solid: [], knocked: false, helped: false, results: [{ right: 0, first: 0, late: false }] } as never
  const has = vi.spyOn(store, 'load').mockReturnValue(g), asked = vi.fn(async () => tale)
  const { unmount } = render(<App {...game} pauses={async () => []} store={store} tales={asked} />)
  await waitFor(() => expect(asked).toHaveBeenCalledWith(today)); unmount(); asked.mockClear()
  has.mockReturnValue({ ...(g as object), phase: 'out' } as never)
  await act(async () => { render(<App {...game} load={async () => null as never} pauses={async () => []} store={store} tales={asked} />) })
  expect(asked).not.toHaveBeenCalled()
})
test('a paused day stays paused', async () => {
  await act(async () => { render(<App {...game} pauses={async () => [{ date: today, words: ['A quiet day.'] } as never]} store={makeStore(localStorage)} tales={async () => tale} />) })
  expect(document.querySelector('.tale')).toBeNull()
})
