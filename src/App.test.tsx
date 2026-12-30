import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App, { type AppProps } from './App'
import { makeDay } from './day/fixture'
import { todayInIndia } from './day/loadDay'
import { fakeWorld } from './dig/fakeWorld'
import type { AccountState } from './game/account'
import { makeStore } from './game/storage'
import type { Sound } from './sound/sound'

// jsdom has no canvas, so the small pictures of the finds stay empty here.
vi.mock('./dig/finds', async (real) => ({ ...await real<typeof import('./dig/finds')>(), relic: () => '' }))

const play = vi.fn()
const sound = { mode: () => 'on', setMode: vi.fn(), hasMusic: true, music: () => true, setMusic: vi.fn(), musicHere: vi.fn(), play, attach: () => () => {} } as unknown as Sound
const today = () => todayInIndia(new Date())
let user: ReturnType<typeof userEvent.setup>
async function open(props: Partial<AppProps> = {}) {
  render(<App load={async () => ({ day: makeDay(today()), repeat: false })} store={makeStore(localStorage)} sound={sound} makeWorld={(_b, _f, hooks) => fakeWorld(hooks)} {...props} />)
  await waitFor(() => expect(document.querySelector('.dig-page')).not.toBeNull())
  await act(async () => {})
}
const press = async (name: string | RegExp) => { await user.click(await screen.findByRole('button', { name })); await act(async () => {}) }
const cards = () => [...document.querySelectorAll<HTMLElement>('.card')]
/** The steps from top to bottom, read from the numbers a player sees. */
const order = () => cards().sort((a, b) => +a.querySelector('b')!.textContent! - +b.querySelector('b')!.textContent!).map((c) => +c.dataset.id!)
const ready = () => waitFor(() => expect(document.querySelector<HTMLButtonElement>('[data-part="go"]')!.disabled).toBe(false))
/** Puts the cards in this order with taps: tap two cards to swap them. */
async function put(want: number[]) {
  await ready()
  const tap = (id: number) => fireEvent.keyDown(cards().find((c) => +c.dataset.id! === id)!, { key: 'Enter' })
  want.forEach((id, at) => { const now = order(); if (now[at] !== id) { tap(id); tap(now[at]) } })
  expect(order()).toEqual(want)
}
const RIGHT = [0, 1, 2, 3, 4, 5], SWAPPED = [1, 0, 2, 3, 4, 5]
const dig = async (want = RIGHT) => { await put(want); await press('Dig'); await press('What really happened') }

beforeEach(() => { localStorage.clear(); play.mockClear(); user = userEvent.setup() })
afterEach(cleanup)

test('plays a whole day to the bottom, with the true story and its source after each one', async () => {
  await open()
  await press('Start digging')
  for (let i = 0; i < 3; i++) {
    await dig()
    expect(screen.getByText('6 of 6 right')).toBeVisible()
    expect(screen.getAllByText('You got it')).toHaveLength(6)
    expect(screen.getByRole('list').children).toHaveLength(6)
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', makeDay(today()).stories[i].sources[0].url)
    await press(i < 2 ? /^Dig deeper/ : 'See your day')
  }
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
  expect(play).toHaveBeenCalledWith('perfect')
  await press('Stories') // a phone shows one part of the end page at a time
  expect(screen.getByText(/1 day out of the rock/)).toBeVisible()
})
test('Home leaves the end page, and the day is one press away with its points', async () => {
  await open()
  expect(screen.queryByRole('button', { name: 'Home' })).toBeNull()
  await press('Start digging')
  for (let i = 0; i < 3; i++) { await dig(); expect(screen.queryByRole('button', { name: 'Home' })).toBeNull(); await press(i < 2 ? /^Dig deeper/ : 'See your day') }
  await press('Home')
  expect(screen.getByRole('heading', { name: 'Under the Rock' })).toBeVisible()
  expect(screen.getByText(/You dug down 300 m today/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Start digging' })).toBeNull() // a day is played once
  expect(screen.queryByRole('button', { name: 'Home' })).toBeNull()
  await press('See your day')
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
})
test('a day of five stories goes to 500 m', async () => {
  await open({ load: async () => ({ day: makeDay(today(), 5), repeat: false }) })
  await press('Start digging')
  for (let i = 0; i < 5; i++) {
    expect(document.querySelector('[data-part="count"]')).toHaveTextContent(`${i + 1} of 5`)
    await dig(); await press(i < 4 ? /^Dig deeper/ : 'See your day')
  }
  expect(screen.getByText('500 m', { selector: '.big' })).toBeVisible()
  cleanup(); await open({ load: async () => ({ day: makeDay(today()), repeat: false }) }) // a saved day that doesn't fit starts again
  expect(screen.getByRole('button', { name: 'Start digging' })).toBeVisible()
})
test('the game makes no joke after a story in which people were hurt', async () => {
  const day = makeDay(today()); day.stories[0].careful = true; day.stories[1].important = true
  await open({ load: async () => ({ day, repeat: false }) })
  await press('Start digging')
  await put(RIGHT); await press('Dig')
  const joke = () => document.querySelector('[data-part="joke"]')!.textContent
  expect(joke()).toBe(''); await press('What really happened'); await press(/^Dig deeper/)
  await put(RIGHT); await press('Dig'); expect(joke()).not.toBe('')
})
test('points come from right places, and wrong ones say where I put them', async () => {
  await open()
  await press('Start digging')
  await put(SWAPPED); await press('Dig')
  expect(screen.getByText('4 of 6 right, 40 m deeper')).toBeVisible()
  await press('What really happened')
  expect(screen.getByText('You put this 2nd')).toBeVisible()
  // On a phone one event is open at a time, and a tap on another opens it.
  expect(screen.getByText('You put this 1st')).not.toBeVisible()
  const second = makeDay(today()).stories[0].steps[1]
  await press(second.card)
  expect(screen.getByText('You put this 1st')).toBeVisible()
  expect(screen.getByText('You put this 2nd')).not.toBeVisible()
  expect(play).not.toHaveBeenCalledWith('perfect')
})
test('the next story is named, but not its question, because its clock has not started', async () => {
  await open()
  await press('Start digging'); await dig()
  const next = makeDay(today()).stories[1]
  expect(screen.getByText(`Next: ${next.about}`)).toBeVisible()
  expect(screen.queryByText(next.question)).toBeNull()
})
test('a knock locks the right cards once, and a perfect story is then worth 80', async () => {
  await open()
  await press('Start digging')
  await put(SWAPPED)
  await press(/^Knock/)
  await waitFor(() => expect(document.querySelectorAll('.card.solid')).toHaveLength(4))
  expect(screen.getByRole('button', { name: /4 right/ })).toBeDisabled()
  await put(RIGHT); await press('Dig')
  expect(screen.getByText('6 of 6 right, 80 m deeper')).toBeVisible()
})
test('closing the page keeps the story, the order, the points and the place', async () => {
  await open()
  await press('Start digging'); await dig(SWAPPED); await press(/^Dig deeper/)
  await put([5, 4, 3, 2, 1, 0])
  cleanup(); await open()
  await ready()
  expect(order()).toEqual([5, 4, 3, 2, 1, 0])
  expect(document.querySelector('[data-part="count"]')).toHaveTextContent('2 of 3')
  await press('Dig')
  cleanup(); await open()
  expect(screen.getByText('0 of 6 right')).toBeVisible() // dug before the reload, so there is no second try
  expect(document.querySelector('[data-part="count"]')).toHaveTextContent('2 of 3')
})
test('time runs out even while the page is closed', async () => {
  await open()
  await press('Start digging'); await put(SWAPPED)
  cleanup()
  const later = Date.now() + 200_000, clock = vi.spyOn(Date, 'now').mockReturnValue(later)
  await open()
  expect(await screen.findByText('4 of 6 right, 40 m deeper')).toBeVisible()
  expect(play).toHaveBeenCalledWith('late')
  clock.mockRestore()
})
test('a finished day opens on its end page and counts once, and its stories can be read again', async () => {
  const store = makeStore(localStorage)
  await open({ store })
  await press('Start digging')
  await dig(); await press(/^Dig deeper/); await dig(); await press(/^Dig deeper/); await dig(); await press('See your day')
  cleanup(); await open({ store: makeStore(localStorage) })
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
  expect(store.days()).toEqual([today()])
  await press('Stories')
  await user.click(screen.getAllByRole('button', { name: /6 of 6/ })[1])
  expect(screen.getByRole('heading', { name: makeDay(today()).stories[1].question })).toBeVisible()
  await press('Back to your day')
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
})
test('a blocked share shows the result to copy by hand', async () => {
  await open()
  await press('Start digging')
  await dig(); await press(/^Dig deeper/); await dig(); await press(/^Dig deeper/); await dig(SWAPPED); await press('See your day')
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'))
  await press('Challenge a friend')
  const box = screen.getByLabelText<HTMLTextAreaElement>('Your result, to copy')
  expect(box.value).toContain('I dug 240 m')
  expect(box.value).not.toContain('Asha') // no story is given away
})
test('a day that does not load can be tried again', async () => {
  const load = vi.fn<NonNullable<AppProps['load']>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ day: makeDay(today()), repeat: false })
  render(<App load={load} store={makeStore(localStorage)} sound={sound} makeWorld={(_b, _f, hooks) => fakeWorld(hooks)} />)
  await press('Try again')
  expect(await screen.findByRole('button', { name: 'Start digging' })).toBeVisible()
})
test('the crowd gets the points right after the last dig, and a backup day is never sent', async () => {
  const crowd = () => ({ wake: vi.fn(), finish: vi.fn(async () => null), last: () => null, climbed: () => true, climb: vi.fn() })
  const real = crowd()
  await open({ crowd: real })
  await press('Start digging')
  await dig(); await press(/^Dig deeper/); await dig(SWAPPED); await press(/^Dig deeper/); await put(RIGHT); await press('Dig')
  expect(real.finish).toHaveBeenCalledWith(today(), [100, 40, 100])
  cleanup(); localStorage.clear()
  const backup = crowd()
  await open({ crowd: backup, load: async () => ({ day: makeDay('2000-01-01'), repeat: true }) })
  expect(document.body).not.toHaveTextContent(/backup/i) // players don't need to know
  await press('Start digging')
  await dig(); await press(/^Dig deeper/); await dig(); await press(/^Dig deeper/); await dig()
  expect(backup.finish).not.toHaveBeenCalled()
  expect(document.body).not.toHaveTextContent(/backup/i)
})
test('a tab left open overnight brings the new day only once the old one is finished', async () => {
  const load = vi.fn(async (now: Date) => ({ day: makeDay(todayInIndia(now)), repeat: false }))
  const reload = vi.fn()
  await open({ load: load as unknown as AppProps['load'], reload })
  await press('Start digging'); await dig()
  const real = Date.now(), first = today()
  vi.useFakeTimers({ now: real + 86_400_000, toFake: ['Date'] })
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(reload).not.toHaveBeenCalled()
  vi.setSystemTime(real)
  await press(/^Dig deeper/); await dig(); await press(/^Dig deeper/); await dig(); await press('See your day')
  vi.setSystemTime(real + 86_400_000)
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(reload).toHaveBeenCalledTimes(1) // the whole page, so an old tab never keeps an old game
  expect(load).toHaveBeenCalledTimes(1)
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(reload).toHaveBeenCalledTimes(1)
  expect(load).toHaveBeenCalledTimes(2)
  expect(await screen.findByRole('button', { name: 'Start digging' })).toBeVisible()
  expect(today()).not.toBe(first)
  vi.useRealTimers()
})

/** An account that can be signed in, out or ended by the test. */
function person(status: AccountState['status']) {
  let state: AccountState = { status, saved: false }
  const heard = new Set<() => void>(), become = (s: AccountState['status']) => { state = { status: s, saved: false }; heard.forEach((f) => f()) }
  return { become, account: { clientId: 'id', state: () => state, subscribe: (f: () => void) => { heard.add(f); return () => { heard.delete(f) } },
    signIn: vi.fn(async () => { become('in'); return true }), sync: vi.fn(async () => true), signOut: vi.fn(async () => { become('out'); return true }), erase: vi.fn(async () => true) } }
}
const door = () => screen.queryByRole('main', { name: 'Sign in to play' })
test('the first story needs no sign-in, the second does, and signing in goes straight to it with the points kept', async () => {
  const { account, become } = person('out')
  await open({ account })
  expect(door()).toBeNull()
  await press('Start digging'); await dig(); await press(/^Dig deeper/)
  expect(door()).toBeVisible()
  expect(screen.getByText(/dig the other 2/)).toBeVisible()
  expect(cards().filter((c) => c.offsetParent)).toHaveLength(0)
  await act(async () => become('in'))
  expect(door()).toBeNull()
  await dig(); await press(/^Dig deeper/); await dig(); await press('See your day')
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
})
test('a reload never gives a second free story', async () => {
  const { account } = person('out')
  await open({ account })
  await press('Start digging'); await dig(); await press(/^Dig deeper/)
  cleanup(); await open({ account })
  expect(screen.getByText('6 of 6 right')).toBeVisible() // back at the true story it had reached
  await press(/^Dig deeper/)
  expect(door()).toBeVisible()
})
test('someone signed out in the middle of a day signs in again before going on', async () => {
  const { account, become } = person('in')
  await open({ account })
  await press('Start digging'); await dig(); await press(/^Dig deeper/); await dig()
  await act(async () => become('ended'))
  cleanup(); await open({ account })
  expect(door()).toBeVisible()
  await act(async () => become('in'))
  expect(screen.getByText('6 of 6 right')).toBeVisible()
})
test('a page finished before the login ended can still be read, but a new visit asks', async () => {
  const { account, become } = person('in')
  await open({ account })
  await press('Start digging')
  await dig(); await press(/^Dig deeper/); await dig(); await press(/^Dig deeper/); await dig(); await press('See your day')
  await act(async () => become('ended'))
  expect(screen.getByText('300 m', { selector: '.big' })).toBeVisible()
  cleanup(); await open({ account })
  expect(screen.queryByText('300 m', { selector: '.big' })).toBeNull()
})

test('music plays on the first page and stops for the stories', async () => {
  const musicHere = vi.fn(), last = () => musicHere.mock.lastCall
  await open({ sound: { ...sound, musicHere } as unknown as Sound })
  expect(last()).toEqual([true]); expect(screen.getByRole('button', { name: 'Music: on' })).toBeVisible()
  await press('Start digging'); expect(last()).toEqual([false]); expect(screen.queryByRole('button', { name: /^Music/ })).toBeNull()
  for (let i = 0; i < 3; i++) { await dig(); expect(last()).toEqual([false]); await press(i < 2 ? /^Dig deeper/ : 'See your day') }
  expect(last()).toEqual([false])
  await press('Home'); expect(last()).toEqual([true])
})

describe('a paused day', () => {
  const words = ['Something terrible happened today.', 'We do not feel like playing today.']
  const pauses = async () => [{ date: today(), words }]
  const show = async (props: Partial<AppProps> = {}) => { render(<App store={makeStore(localStorage)} sound={sound} pauses={pauses} load={async () => ({ day: makeDay(today()), repeat: false })} {...props} />); await screen.findByText(words[0]) }

  test('shows only the words: no game, no button, no sign-in, no sound', async () => {
    const attach = vi.fn(() => () => {})
    await show({ sound: { ...sound, attach } as unknown as Sound })
    expect(screen.getByText(words[1])).toBeVisible()
    expect(screen.queryByRole('button')).toBeNull()
    expect(document.querySelector('.dig-page, canvas, .gate')).toBeNull()
    expect(document.body).not.toHaveTextContent(/streak|Under the Rock|tomorrow/i)
    await user.click(document.body)
    expect(attach).not.toHaveBeenCalled(); expect(play).not.toHaveBeenCalled()
  })
  test('shows even when the stories cannot load, and never counts as a played day', async () => {
    await show({ load: async () => { throw new Error('offline') } })
    expect(makeStore(localStorage).days()).toEqual([])
  })
  test('links its sources when it has some', async () => {
    await show({ pauses: async () => [{ date: today(), words, sources: [{ title: 'The Hindu', url: 'https://www.thehindu.com/x' }] }] })
    expect(screen.getByRole('link', { name: 'The Hindu' })).toHaveAttribute('href', 'https://www.thehindu.com/x')
  })
  test('another day in the list leaves today alone', async () => {
    await open({ pauses: async () => [{ date: '2020-01-01', words }] })
    expect(screen.getByRole('button', { name: 'Start digging' })).toBeVisible()
  })
})
