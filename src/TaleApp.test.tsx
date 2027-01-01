import { readFileSync } from 'node:fs'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App, { type AppProps } from './App'
import { todayInIndia } from './day/today'
import type { Account } from './game/account'
import { makeStore } from './game/storage'
import { dayFrom, keepShare, savePicks } from './story/tales'
import type { StorySound } from './story/tune'
import type { StoryFile } from './story/types'
import TaleApp from './TaleApp'

vi.mock('./story/pics', async (real) => ({ ...await real<typeof import('./story/pics')>(), cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
vi.mock('./story/world', async (real) => ({ ...await real<typeof import('./story/world')>(), still: () => '', backdrop: () => {} }))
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
  await userEvent.click(screen.getByRole('button', { name: 'Home' }))
  expect(screen.getByText('Your streak starts today. You can miss one day in seven.')).toBeInTheDocument()
})
test('tomorrow is named only when tomorrow is ready', async () => {
  savePicks(today, all)
  open({ tales: async (d) => (d === dayFrom(today, 1) ? { date: d, stories: ['apple'] } : null) })
  await userEvent.click(await screen.findByRole('button', { name: 'Home' }))
  expect(await screen.findByText(`Tomorrow: ${file('apple').about}`)).toBeInTheDocument()
})
/** A day that was finished before the page opened starts at home. */
const score = async () => userEvent.click(await screen.findByRole('button', { name: 'See your score' }))
test('the graph shows everybody, or my own week without them, and the first result of a day stays', async () => {
  savePicks(today, all)
  const send = vi.fn(async () => ({ date: today, players: 5, chose: [], right: [0, 0, 0, 1, 0, 0, 2, 0, 1, 0, 1] }))
  open({ send }); expect(await screen.findByText('4 others played today. You beat them all.')).toBeInTheDocument()
  expect(send).toHaveBeenCalledWith(today, tale.stories.map((id) => all[id]), 10); expect(document.querySelectorAll('.plot b')).toHaveLength(5); cleanup()
  savePicks(today, { ...all, ipl: all.ipl.map((n) => 1 - n) }); open({ send }); await score()
  expect(await screen.findByText('You: 10')).toBeInTheDocument(); expect(screen.getByText(/10 out of 10/)).toBeInTheDocument(); cleanup()
  open({ send: async () => null }); await score(); expect(await screen.findByText('Your last seven days')).toBeInTheDocument(); expect(document.querySelectorAll('.plot.days i')).toHaveLength(7)
})
test('the first story is free, and the second asks for a sign-in', async () => {
  savePicks(today, { lake: all.lake })
  const { store } = open({ account, shut: true })
  expect(await screen.findByText(/That was the free story/)).toBeInTheDocument()
  expect(store.days()).toEqual([])
})
test('a day of one story speaks of one', async () => {
  localStorage.setItem('utr:how', '1'); const one = { date: today, stories: ['lake'] }
  open({ tale: one }); expect(await screen.findByRole('button', { name: 'Play today’s story' })).toBeVisible(); cleanup()
  savePicks(today, { lake: all.lake }); open({ tale: one })
  expect(await screen.findByText(/5 out of 5/)).toBeInTheDocument(); await userEvent.click(screen.getByRole('button', { name: 'Home' }))
  expect(screen.getByRole('list', { name: 'Read the story again' })).toBeVisible()
})
test('someone who played yesterday is greeted for it', async () => {
  localStorage.setItem('utr:how', '1'); keepShare(dayFrom(today, -1), 0.1)
  open(); await userEvent.click(await screen.findByRole('button', { name: 'Play today’s stories' }))
  await waitFor(() => expect(document.body.textContent).toContain('I tricked you a lot yesterday. Want revenge?'))
})
test('everybody sees how the game works once, also someone who played before', async () => {
  makeStore(localStorage).finish(dayFrom(today, -3)); open(); await userEvent.click(await screen.findByRole('button', { name: 'Let’s start' }))
  expect(document.querySelector('.foot .btn')).not.toBeNull(); cleanup()
  open(); expect(await screen.findByRole('button', { name: 'Play today’s stories' })).toBeVisible(); expect(screen.queryByText(/Hello!/)).toBeNull()
})
test('a day finished on another device is over here too', async () => {
  makeStore(localStorage).finish(today); open()
  expect(await screen.findByText('You have played today')).toBeInTheDocument(); expect(screen.queryByRole('button', { name: /play/i })).toBeNull(); expect(screen.getAllByRole('button', { name: /Read again/ })).toHaveLength(2)
})
test('when no story opens, the page above hears about it', async () => {
  const { onFail } = open({ load: async () => [] })
  await waitFor(() => expect(onFail).toHaveBeenCalledTimes(1))
})

const show = (props: Partial<AppProps> = {}) => render(<App pauses={async () => []} store={makeStore(localStorage)} tales={async () => tale} {...props} />)
const playing = () => waitFor(() => expect(document.querySelector('.tale')).not.toBeNull(), { timeout: 9000 })
test('the page opens today\'s stories', async () => { show(); await playing() }, 12000)
test('stories that do not load can be tried again, whichever part failed', async () => {
  const tales = vi.fn<NonNullable<AppProps['tales']>>().mockResolvedValueOnce(null).mockResolvedValue(tale)
  show({ tales })
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  await playing(); cleanup()
  vi.mocked(globalThis.fetch).mockImplementation(async () => new Response('', { status: 404 })) // the list is there, its stories are not
  show()
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeVisible()
}, 12000)
test('a tab left open overnight brings the new day, but never in the middle of a story', async () => {
  const reload = vi.fn(), tales = vi.fn(async (date: string) => ({ ...tale, date }))
  const wake = () => act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  show({ reload, tales }); await playing()
  savePicks(today, { lake: [0] })
  vi.useFakeTimers({ now: Date.now() + 86_400_000, toFake: ['Date'] })
  try {
    await wake(); expect(reload).not.toHaveBeenCalled()
    localStorage.clear(); await wake(); expect(reload).toHaveBeenCalledTimes(1) // the whole page, so an old tab never keeps an old game
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await wake(); expect(reload).toHaveBeenCalledTimes(1); expect(tales).toHaveBeenLastCalledWith(dayFrom(today, 1))
  } finally { vi.useRealTimers() }
}, 12000)

describe('one play a day for an account, on every device', () => {
  const signed = (sync: () => Promise<boolean>) => ({ ...account, state: () => signedIn, sync }) as unknown as Account, signedIn = { status: 'in', saved: true }
  test('no story opens before the account has said if today is played', async () => {
    const store = makeStore(localStorage); let answer!: () => void
    const sync = () => new Promise<boolean>((r) => { answer = () => { store.join([today], { [today]: { 'Story 1': 40, 'Story 2': 20 } }); r(true) } })
    show({ store, account: signed(sync) })
    await act(async () => { await new Promise((r) => setTimeout(r, 300)) })
    expect(document.querySelector('.tale')).toBeNull()
    await act(async () => answer())
    expect(await screen.findByText('You have played today')).toBeVisible(); expect(document.querySelector('.two, .foot')).toBeNull()
    expect(screen.getByText(/6 out of 10/)).toBeVisible() // the result came along
  }, 12000)
  test('when the account does not answer, the game opens anyway', async () => { show({ account: signed(() => new Promise(() => {})) }); await playing() }, 14000)
  test('someone who was signed out by another device signs in before a story opens', async () => {
    localStorage.setItem('utr:how', '1')
    open({ account: { ...account, state: () => ended } as unknown as Account, shut: true })
    await userEvent.click(await screen.findByRole('button', { name: /Play today/ }))
    expect(await screen.findByRole('main', { name: 'Sign in to play' })).toBeVisible()
  })
  const ended = { status: 'ended', saved: false }
})

describe('a paused day', () => {
  const words = ['Something terrible happened today.', 'We do not feel like playing today.'], pauses = async () => [{ date: today, words }]
  test('shows only the words, even when the stories cannot load, and never counts as a played day', async () => {
    show({ pauses, tales: async () => null })
    expect(await screen.findByText(words[0])).toBeVisible(); expect(screen.getByText(words[1])).toBeVisible()
    expect(screen.queryByRole('button')).toBeNull(); expect(document.querySelector('.tale, canvas, .gate')).toBeNull()
    expect(document.body).not.toHaveTextContent(/streak|Under the Rock|tomorrow/i)
    expect(makeStore(localStorage).days()).toEqual([])
  })
  test('links its sources when it has some', async () => {
    show({ pauses: async () => [{ date: today, words, sources: [{ title: 'The Hindu', url: 'https://www.thehindu.com/x' }] }] })
    expect(await screen.findByRole('link', { name: 'The Hindu' })).toHaveAttribute('href', 'https://www.thehindu.com/x')
  })
  test('another day in the list leaves today alone', async () => { show({ pauses: async () => [{ date: '2020-01-01', words }] }); await playing() }, 12000)
})
