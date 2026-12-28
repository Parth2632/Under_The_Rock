import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { AccountState } from './game/account'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import App, { type AppProps } from './App'
import { everyday, makeDay } from './day/fixture'
import { todayInIndia } from './day/loadDay'
import { makeStore } from './game/storage'
import type { Sound } from './sound/sound'

// Paper colours have their own tests in rooms.test.ts. Here they only make every search of the page twice as slow.
vi.mock('./cave/rooms', async (real) => ({ ...await real<typeof import('./cave/rooms')>(), roomCss: () => '' }))

function fakeEngine() {
  return {
    onSound: () => {}, setSolved: vi.fn(), setPaintings: vi.fn((_looks: unknown[], _current: number) => {}), lookAt: vi.fn(), knock: vi.fn(), torch: vi.fn(), hideSign: vi.fn(), skipLaunch: vi.fn(), destroy: vi.fn(),
    tryWord: vi.fn(), throwAnswer: vi.fn(() => Promise.resolve()),
    swapSign: vi.fn((change: () => void) => { change(); return Promise.resolve() }),
    walkOn: vi.fn((change: () => void) => { change(); return Promise.resolve() }),
    launch: vi.fn(() => Promise.resolve()),
  }
}
let engine: ReturnType<typeof fakeEngine>
let user: ReturnType<typeof userEvent.setup>

const day = () => {
  const d = makeDay()
  d.questions.forEach((q) => { q.accepted[0].match.push('loan') })
  return d
}
async function open(props: Partial<AppProps> = {}) {
  render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} {...props} />)
  // A new day waits for Start. A day already begun opens on its question, its answer or the end.
  await waitFor(() => expect(document.querySelector('.bar, .results')).not.toBeNull())
  const start = screen.queryByRole('button', { name: 'Start' })
  if (start) await user.click(start)
  await act(async () => {}) // the page is up, but the work it starts just after can still be waiting on a busy computer
}
const type = async (text: string) => { await user.type(await screen.findByRole('textbox'), `${text}{Enter}`) }
const press = async (name: string | RegExp) => user.click(await screen.findByRole('button', { name }))
const solve = async () => { await type('petrol'); await press(/Next question|Bring it down|See my day/) }

beforeEach(() => { localStorage.clear(); engine = fakeEngine(); user = userEvent.setup() })
afterEach(cleanup)

test('plays a whole day to the results', async () => {
  const play = vi.fn()
  await open({ sound: { mode: () => 'on', setMode: vi.fn(), music: () => true, setMusic: vi.fn(), play, progress: vi.fn(), attach: () => () => {} } as unknown as Sound })
  for (let i = 0; i < 7; i++) await solve()
  expect(await screen.findByText(/7 of 7 cracked, 700 points/)).toBeVisible()
  expect(screen.getAllByRole('link', { name: 'Test source 3' })).toHaveLength(7)
  expect(screen.getByText('1 day out of the rock')).toBeVisible()
  expect(engine.launch).toHaveBeenCalledTimes(1)
  expect(play).not.toHaveBeenCalledWith('home') // the rocket has the full ending
})
test('one missed question skips the launch, and still gets its own ending', async () => {
  const play = vi.fn()
  await open({ sound: { mode: () => 'on', setMode: vi.fn(), music: () => true, setMusic: vi.fn(), play, progress: vi.fn(), attach: () => () => {} } as unknown as Sound })
  await press(/^Skip/); await press('Next question')
  for (let i = 0; i < 6; i++) await solve()
  expect(await screen.findByText(/6 of 7 cracked, 600 points/)).toBeVisible()
  expect(engine.launch).not.toHaveBeenCalled()
  expect(play.mock.calls.filter(([name]) => name === 'home')).toHaveLength(1)
})
test('shows the proof label and link after a right answer', async () => {
  await open()
  await type('petrol')
  expect(await screen.findByText('Official record')).toBeVisible()
  expect(screen.getByRole('link', { name: /Test source 1/ })).toHaveAttribute('href', 'https://site1.example/page')
})
test('says how it read a typo', async () => {
  await open(); await type('petrl')
  expect(await screen.findByText(/We read that as “petrol”/)).toBeVisible()
})
test('a skipped question shows an answer and its proof', async () => {
  await open(); await press(/^Skip/)
  expect(await screen.findByText(/Petrol/)).toBeVisible()
  expect(screen.getByText('Official record')).toBeVisible()
})
test('Did you mean: yes uses the suggestion', async () => {
  await open(); await type('load')
  expect(await screen.findByText('Did you mean loan?')).toBeVisible()
  expect(engine.throwAnswer).not.toHaveBeenCalled()
  await press('Yes')
  expect(await screen.findByText('Official record')).toBeVisible()
})
test('Did you mean: no uses the typed word', async () => {
  await open(); await type('load'); await press('No')
  expect(await screen.findByText(/isn't on our list/)).toBeVisible()
})
test.each([['not listed', 'pizza', /isn't on our list/], ['known to be wrong', 'fixed deposit', /Not that one/]])('a miss costs nothing, and the next try can start at once: %s', async (_, answer, says) => {
  await open(); await type(answer)
  expect(await screen.findByText(says)).toBeVisible()
  expect(screen.getByRole('textbox')).toHaveValue('')
  expect(screen.getByRole('textbox')).toHaveFocus() // so a phone keeps its keyboard open
  expect(engine.throwAnswer).not.toHaveBeenCalled()
  await type('petrol')
  expect(await screen.findByText('+100')).toBeVisible()
})
const everydayDay = async () => ({ day: { ...day(), date: '2026-12-28', questions: day().questions.map(everyday) }, repeat: false })
test('news starts the question, and everyday answers come without a proof label', async () => {
  await open({ load: everydayDay })
  expect(screen.getByText('News line of q1.')).toBeVisible()
  expect(screen.getByLabelText('Name something people drink.')).toBeVisible()
  await type('kanji')
  expect(await screen.findByText('The real story')).toBeVisible()
  expect(screen.queryByText('Official record')).toBeNull()
  expect(screen.getByRole('link', { name: 'Test source 5' })).toBeVisible()
})
test('a right answer is kept while the player digs for a rarer one', async () => {
  await open({ load: everydayDay }); await type('chai')
  expect(await screen.findByText('Chai: 40 points kept.')).toBeVisible()
  expect(engine.tryWord).toHaveBeenLastCalledWith({ right: true, crack: 0, points: 40 })
  expect(screen.getByText('0 points')).toBeVisible()
  await type('chai'); expect(await screen.findByText(/already yours/)).toBeVisible()
  await type('juice'); expect(await screen.findByText('Juice: 70 points kept.')).toBeVisible()
  expect(within(screen.getByRole('list', { name: 'Your answers so far' })).getAllByRole('listitem').map((n) => n.textContent)).toEqual(['Juice', 'Chai'])
  await type('milk'); expect(await screen.findByText(/Juice is still your best/)).toBeVisible()
  await press('Take 70')
  expect(await screen.findByText('+70')).toBeVisible()
  expect(engine.throwAnswer).toHaveBeenCalledTimes(1)
  expect(engine.throwAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ word: 'Juice', points: 70 }))
  expect(screen.getByText('You found 3 of 12.')).toBeVisible()
  expect(screen.getAllByText(', yours')).toHaveLength(3)
})
test('a kept answer survives a refresh, and time running out', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T06:00:00Z') })
  try {
    await open({ load: everydayDay }); await type('chai'); cleanup()
    vi.setSystemTime(new Date('2026-12-28T06:00:10Z'))
    await open({ load: everydayDay })
    expect(await screen.findByRole('button', { name: 'Take 40' })).toBeVisible(); cleanup()
    vi.setSystemTime(new Date('2026-12-28T06:01:00Z'))
    await open({ load: everydayDay })
    expect(await screen.findByText('+40')).toBeVisible()
  } finally { vi.useRealTimers() }
})
test('a known-wrong answer shows where its reason comes from', async () => {
  await open(); await type('fixed deposit')
  expect(await screen.findByRole('link', { name: /Test source 2/ })).toBeVisible()
})
test('a rare answer earns more than a common one, and the other answers are shown', async () => {
  const d = day(), [petrol] = d.questions[0].accepted
  petrol.category = 'Common'
  d.questions[0].accepted.push({ ...petrol, name: 'Camphor', match: ['camphor'], category: 'Rare' })
  await open({ load: async () => ({ day: d, repeat: false }) }); await type('camphor')
  expect(await screen.findByText('+100')).toBeVisible()
  expect(screen.getByText('Rare answer')).toBeVisible()
  expect(screen.getByText(/Also right/)).toHaveTextContent('Petrol Common')
  await press('Next question')
  for (let i = 0; i < 6; i++) await solve()
  expect(await screen.findByText(/^1 Rare\. These are our estimates/)).toBeVisible()
  await press('Accepted answers')
  expect(screen.getByText('Common')).toBeVisible()
})
test('refreshing keeps the question and the points', async () => {
  await open(); await solve(); cleanup()
  await open()
  expect(screen.getByText('2 of 7')).toBeVisible()
  expect(screen.getByText('100 points')).toBeVisible()
  expect(engine.setSolved).toHaveBeenLastCalledWith([true, false, false, false, false, false, false], false)
})
test('when sharing is blocked, the text is there to copy by hand', async () => {
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'))
  await open(); for (let i = 0; i < 7; i++) await solve()
  await press('Challenge a friend')
  const box = await screen.findByRole('textbox', { name: 'Your day, to copy' }) as HTMLTextAreaElement
  expect(box.value).toContain('Under the Rock')
  expect(box.selectionEnd).toBe(box.value.length)
})
test('a double tap during the animation counts once', async () => {
  let land = () => {}
  engine.throwAnswer.mockImplementation(() => new Promise((r) => { land = () => r(undefined) }))
  await open()
  await user.type(screen.getByRole('textbox'), 'petrol')
  await user.dblClick(screen.getByRole('button', { name: 'Crack it' }))
  expect(engine.throwAnswer).toHaveBeenCalledTimes(1)
  land()
  await screen.findByText('Official record')
})
test('an answer still counts if the page closes during its animation', async () => {
  engine.throwAnswer.mockImplementation(() => new Promise(() => {}))
  await open(); await type('petrol'); cleanup()
  render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
  expect(await screen.findByText('Official record')).toBeVisible()
})
test('refreshing on the results stays there', async () => {
  await open(); for (let i = 0; i < 7; i++) await solve(); await screen.findByText(/7 of 7/); cleanup()
  render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
  expect(await screen.findByText(/7 of 7 cracked, 700 points/)).toBeVisible()
  expect(screen.getByText('1 day out of the rock')).toBeVisible()
})
test('progress on the backup does not carry over to the real day', async () => {
  const backup = { ...day(), date: '2026-01-01' }
  await open({ load: async () => ({ day: backup, repeat: true }) })
  expect(screen.getByText(/A day from our backup, not today's news/)).toBeVisible()
  await solve(); cleanup()
  await open()
  expect(screen.getByText('1 of 7')).toBeVisible()
})
test('a failed load offers Try again, which works', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ day: day(), repeat: false })
  render(<App load={load} store={makeStore(localStorage)} makeEngine={() => engine} />)
  expect(await screen.findByText("Today's questions didn't load.")).toBeVisible()
  await press('Try again')
  expect(await screen.findByRole('button', { name: 'Start' })).toBeVisible()
})
test('share falls back to copying', async () => {
  await open(); for (let i = 0; i < 7; i++) await solve()
  const writeText = vi.spyOn(navigator.clipboard, 'writeText')
  await press('Challenge a friend')
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Under the Rock\n🟨'))
  expect(await screen.findByText(/Copied/)).toBeVisible()
})
test('the flip side lists every accepted answer with its proof', async () => {
  await open(); for (let i = 0; i < 7; i++) await solve()
  await press('Accepted answers')
  expect(screen.getAllByText('Petrol')).toHaveLength(7)
  expect(screen.getAllByRole('link', { name: /Test source 1/ })).toHaveLength(7)
})
test('the bias gap shows both reports', async () => {
  const d = day()
  d.biasGap = { story: 'A new bridge', reports: [
    { name: 'Report A', url: 'https://a.example', leftOut: 'the delay' }, { name: 'Report B', url: 'https://b.example', leftOut: 'the cost' }] }
  await open({ load: async () => ({ day: d, repeat: false }) }); for (let i = 0; i < 7; i++) await solve()
  expect(await screen.findByRole('link', { name: 'Report A' })).toBeVisible()
  expect(screen.getByText(/left out the cost/)).toBeVisible()
})
test('finishing counts the day once, under the date in India', async () => {
  await open(); for (let i = 0; i < 7; i++) await solve()
  await waitFor(() => expect(JSON.parse(localStorage.getItem('utr:v1')!).days).toEqual([todayInIndia(new Date())]))
})

test('a message on the sign is laid out as a line of text, not as a full page', async () => {
  const style = document.createElement('style')
  style.textContent = readFileSync('src/styles.css', 'utf8')
  document.head.append(style)
  try {
    await open()
    await type('banana')
    const head = await screen.findByText(/isn't on our list/)
    expect(getComputedStyle(head).display).not.toBe('grid')
  } finally {
    style.remove()
  }
})


test('coming back the next day to a finished game loads the new day', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T06:00:00Z') })
  try {
    const load = vi.fn(async () => ({ day: day(), repeat: false }))
    await open({ load })
    for (let i = 0; i < 7; i++) { await press(/^Skip/); await press(/Next question|See my day/) }
    await screen.findByText('The Daily Rock')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(load).toHaveBeenCalledTimes(1)
    vi.setSystemTime(new Date('2026-12-27T06:00:00Z'))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(await screen.findByRole('button', { name: 'Start' })).toBeVisible()
    expect(load).toHaveBeenCalledTimes(2)
  } finally { vi.useRealTimers() }
})
test('coming back the next day in the middle of a game leaves it alone', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T06:00:00Z') })
  try {
    const load = vi.fn(async () => ({ day: day(), repeat: false }))
    await open({ load }); await press(/^Skip/)
    vi.setSystemTime(new Date('2026-12-27T06:00:00Z'))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(load).toHaveBeenCalledTimes(1)
  } finally { vi.useRealTimers() }
})

test('after an answer, the full story shows with a link for every source, once each', async () => {
  await open()
  expect(screen.queryByText('Story line one of 1.')).toBeNull()
  await type('petrol')
  expect(await screen.findByText('Story line one of 1.')).toBeVisible()
  expect(screen.getByText('Story line two of 1.')).toBeVisible()
  expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['Test source 1', 'Test source 3', 'Test source 4'])
})
test('a skipped question shows the full story too', async () => {
  await open(); await press(/^Skip/)
  expect(await screen.findByText('Story line two of 1.')).toBeVisible()
})
test('the backup does not call its history question "this day"', async () => {
  await open({ load: async () => ({ day: day(), repeat: true }) })
  for (let i = 0; i < 6; i++) { await press(/^Skip/); await press('Next question') }
  expect(await screen.findByText('A day in history')).toBeVisible()
})

test('the wall follows the question, and lets go of it at the end', async () => {
  await open()
  await waitFor(() => expect(engine.setPaintings).toHaveBeenCalled())
  expect(engine.setPaintings.mock.calls[0]).toEqual([expect.arrayContaining([expect.objectContaining({ picture: day().questions[0].picture })]), 0])
  await solve()
  expect(engine.lookAt).toHaveBeenLastCalledWith(1)
  await press(/^Skip/); await press('Next question')
  for (let i = 0; i < 5; i++) await solve()
  await screen.findByText(/6 of 7 cracked/)
  expect(engine.lookAt).toHaveBeenLastCalledWith(-1)
})
test('refreshing brings back the painting of the question you were on', async () => {
  await open(); await solve(); cleanup()
  engine = fakeEngine(); await open()
  await waitFor(() => expect(engine.setPaintings).toHaveBeenCalled())
  expect(engine.setPaintings.mock.calls[0][1]).toBe(1)
})
test('tapping the wall knocks on it, tapping the sign does not', async () => {
  await open()
  await waitFor(() => expect(engine.setPaintings).toHaveBeenCalled())
  fireEvent.pointerDown(document.querySelector('.scene')!)
  expect(engine.knock).toHaveBeenCalledTimes(1)
  fireEvent.pointerDown(document.querySelector('.sign')!)
  expect(engine.knock).toHaveBeenCalledTimes(1)
})

test('the results show where the day landed, and topics after three days', async () => {
  localStorage.setItem('utr:v1', JSON.stringify({ games: {}, days: [], scores: { a: { Fun: 100, India: 0 }, b: { Fun: 100, India: 40 } } }))
  await open(); for (let i = 0; i < 7; i++) await solve()
  expect(await screen.findByText('You landed on: Sky')).toBeVisible()
  expect(screen.getByLabelText('Sky: 1 day, today')).toBeVisible()
  expect(screen.getByLabelText('Bedrock: 1 day')).toBeVisible()
  expect(screen.getByText(/Strongest: .*Needs more light: India/)).toBeVisible()
})
test('finishing today adds to the streak saved on this device', async () => {
  const ago = (n: number) => todayInIndia(new Date(Date.now() - n * 86_400_000))
  localStorage.setItem('utr:v1', JSON.stringify({ games: {}, days: [ago(2), ago(1)], scores: {} }))
  await open(); for (let i = 0; i < 7; i++) await solve()
  expect(await screen.findByText('3-day streak')).toBeVisible()
})
test('one day played shows no topic strengths yet', async () => {
  await open(); for (let i = 0; i < 7; i++) await solve()
  expect(await screen.findByText(/Your first day/)).toBeVisible()
  expect(screen.queryByText('Your topics')).toBeNull()
})
test('each topic has its own room, and the end page goes back to the plain cave', async () => {
  await open()
  const room = () => document.querySelector('.frame')!.getAttribute('data-room')
  const seen = new Set<string | null>()
  for (let i = 0; i < 7; i++) { seen.add(room()); await solve() }
  expect(seen.size).toBe(new Set(day().questions.map((q) => q.topic)).size)
  await screen.findByText(/7 of 7 cracked, 700 points/)
  expect(room()).toBe('')
})
test('the end page shows all seven topics at once, and each one leads to its fact', async () => {
  const jump = vi.fn(), wide = vi.fn()
  Element.prototype.scrollTo = jump
  Element.prototype.scrollIntoView = wide
  await open()
  await press(/^Skip/); await press('Next question')
  for (let i = 0; i < 6; i++) await solve()
  const tiles = within(await screen.findByRole('list', { name: 'Your seven topics' })).getAllByRole('button')
  expect(tiles).toHaveLength(7)
  expect(tiles[0]).toHaveAccessibleName(`${day().questions[0].topic}: skipped. Read the fact`)
  expect(tiles[1]).toHaveAccessibleName(`${day().questions[1].topic}: 100 points. Read the fact`)
  await user.click(tiles[6])
  expect(document.activeElement).toHaveAttribute('data-fact', day().questions[6].id)
  expect(within(document.activeElement as HTMLElement).getByRole('link', { name: day().questions[6].factSource.title })).toBeVisible()
  expect(jump.mock.contexts.at(-1)).toHaveAccessibleName('Your day')
  expect(wide).not.toHaveBeenCalled() // it would scroll the whole game too, and push the header off the screen
})
test('the end page keeps each source folded away until its fact is opened', async () => {
  await open()
  for (let i = 0; i < 7; i++) await solve()
  const q = day().questions[2], fact = await screen.findByText(q.fact), source = () => within(fact.closest('li')!).getByText(q.factSource.title)
  expect(source()).not.toBeVisible()
  await user.click(fact)
  expect(source()).toBeVisible()
  expect(source()).toHaveAttribute('href', q.factSource.url)
})
test('one button turns the sound off and on', async () => {
  const set = vi.fn()
  let mode = 'on'
  const sound = { mode: () => mode, setMode: (m: string) => { mode = m; set(m) }, music: () => true, setMusic: vi.fn(), play: vi.fn(), progress: vi.fn(), attach: () => () => {} } as unknown as Sound
  await open({ sound })
  await press('Sound: on'); await press('Sound: off')
  expect(set.mock.calls.flat()).toEqual(['off', 'on'])
})
test('the sound follows how many are solved', async () => {
  const progress = vi.fn()
  const sound = { mode: () => 'on', setMode: vi.fn(), music: () => true, setMusic: vi.fn(), play: vi.fn(), progress, attach: () => () => {} } as unknown as Sound
  await open({ sound })
  await solve(); await press(/^Skip/)
  expect(progress).toHaveBeenLastCalledWith(1, { category: expect.stringMatching(/^(Common|Uncommon|Rare)$/), nth: 1 })
})

test('the crowd gets the score before the end page, and a backup day is never sent', async () => {
  const crowd = () => ({ wake: vi.fn(), finish: vi.fn(async () => null), last: () => null, climbed: () => true, climb: vi.fn() })
  const real = crowd(), today = todayInIndia(new Date())
  await open({ crowd: real, load: async () => ({ day: { ...day(), date: today }, repeat: false }) })
  expect(real.wake).toHaveBeenCalledWith(today)
  await press(/^Skip/); await press('Next question')
  for (let i = 0; i < 6; i++) await solve()
  expect(await screen.findByLabelText("Today's crowd")).toBeVisible()
  expect(new Set(real.finish.mock.calls.map((c) => JSON.stringify(c)))).toEqual(new Set([JSON.stringify([today, [0, 100, 100, 100, 100, 100, 100]])]))
  cleanup(); localStorage.clear()

  const backup = crowd()
  await open({ crowd: backup, load: async () => ({ day: { ...day(), date: '2000-01-01' }, repeat: true }) })
  for (let i = 0; i < 7; i++) await solve()
  await screen.findByText(/7 of 7 cracked/)
  expect(backup.wake).not.toHaveBeenCalled(); expect(backup.finish).not.toHaveBeenCalled()
  expect(screen.queryByLabelText("Today's crowd")).toBeNull()
})
test('a finished day goes to the account, and days from another phone join the streak on the page', async () => {
  const store = makeStore(localStorage), today = todayInIndia(new Date())
  const heard = new Set<() => void>()
  let state: AccountState = { status: 'in', saved: true }
  const account = {
    clientId: 'id', state: () => state, subscribe: (h: () => void) => { heard.add(h); return () => heard.delete(h) },
    signIn: vi.fn(async () => true), sync: vi.fn(async () => true), signOut: vi.fn(async () => true), erase: vi.fn(async () => true),
  }
  await open({ store, account })
  expect(account.sync).toHaveBeenCalledTimes(1)
  for (let i = 0; i < 7; i++) await solve()
  await screen.findByText(/7 of 7 cracked/)
  expect(account.sync).toHaveBeenCalledTimes(2)
  expect(screen.getByText(/Your streak starts today/)).toBeVisible()
  const back = (n: number) => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10)
  act(() => { store.join([back(1), back(2)], {}); state = { status: 'in', saved: true }; heard.forEach((h) => h()) })
  expect(screen.getByText('3-day streak')).toBeVisible()
  expect(screen.getByText('3 days out of the rock')).toBeVisible()
})

/** An account that can be signed in, out or ended by the test. */
function person(status: AccountState['status']) {
  let state: AccountState = { status, saved: true }
  const heard = new Set<() => void>()
  const become = (next: AccountState['status']) => { state = { status: next, saved: true }; heard.forEach((h) => h()) }
  return {
    become,
    account: {
      clientId: 'id', state: () => state, subscribe: (h: () => void) => { heard.add(h); return () => heard.delete(h) },
      signIn: vi.fn(async () => { become('in'); return true }), sync: vi.fn(async () => true), signOut: vi.fn(async () => { become('out'); return true }), erase: vi.fn(async () => true),
    },
  }
}
const show = (props: Partial<AppProps>) => render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} {...props} />)

test('nobody plays before signing in, and signing in opens the first question', async () => {
  const { account, become } = person('out')
  show({ account })
  expect(await screen.findByRole('region', { name: 'Sign in to play' })).toBeVisible()
  expect(screen.queryByRole('textbox')).toBeNull()
  act(() => become('in'))
  expect(await screen.findByRole('button', { name: 'Start' })).toBeVisible()
})
test('signing in on another device stops this one, and the question is still there afterwards', async () => {
  const { account, become } = person('in')
  await open({ account })
  await solve()
  act(() => become('ended'))
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.getByRole('region', { name: 'Sign in to play' })).toHaveTextContent('signed out on this device')
  act(() => become('in'))
  expect(await screen.findByRole('textbox')).toBeVisible()
  expect(screen.getByRole('img', { name: /^1 of 7 cracked/ })).toBeVisible()
})
test('a finished page is not taken away by a sign-out, but opening the game again asks', async () => {
  const { account, become } = person('in')
  await open({ account })
  for (let i = 0; i < 7; i++) await solve()
  await screen.findByText(/7 of 7 cracked/)
  act(() => become('out'))
  expect(screen.getByText(/7 of 7 cracked/)).toBeVisible()
  cleanup(); show({ account })
  expect(await screen.findByRole('region', { name: 'Sign in to play' })).toBeVisible()
  expect(screen.queryByText(/7 of 7 cracked/)).toBeNull()
})

describe('the timer', () => {
  beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'], now: new Date('2026-12-26T06:00:00Z') }); user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime }) })
  afterEach(() => vi.useRealTimers())
  const wait = (s: number) => act(async () => { await vi.advanceTimersByTimeAsync(s * 1000) })
  const left = () => Number(screen.getByRole('timer').textContent)
  const over = () => screen.queryByText("Time's up")
  const tap = () => user.click(screen.getByRole('textbox'))

  test('nothing runs before Start, and the first question stays hidden', async () => {
    show({})
    await screen.findByRole('button', { name: 'Start' })
    await wait(300)
    expect(screen.queryByText('Test question 1?')).toBeNull(); expect(over()).toBeNull()
    await press('Start')
    expect(screen.getByText('Test question 1?')).toBeVisible(); expect(left()).toBe(30)
  })
  test('reading takes no time: the clock waits, even with the box already selected', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    await open(); expect(screen.getByRole('textbox')).toHaveFocus()
    await wait(300)
    expect(left()).toBe(30); expect(over()).toBeNull()
    vi.unstubAllGlobals()
  })
  test('tapping the question itself does not start the clock', async () => {
    await open(); await user.click(screen.getByText('Test question 1?')); await wait(40)
    expect(left()).toBe(30); expect(over()).toBeNull()
  })
  test('tapping the answer box starts the clock, and a second tap gives no time back', async () => {
    await open(); await tap(); await wait(12); await tap()
    expect(left()).toBeLessThanOrEqual(18); expect(left()).toBeGreaterThan(15)
    await wait(19); expect(over()).toBeVisible()
  })
  test('the first typed letter starts the clock without a tap', async () => {
    await open(); act(() => screen.getByRole('textbox').focus()); await user.keyboard('p'); await wait(12)
    expect(left()).toBeLessThanOrEqual(18); expect(screen.getByRole('textbox')).toHaveValue('p')
    await wait(19); expect(over()).toBeVisible()
  })
  test('every question waits for its own tap, also after a refresh', async () => {
    await open(); await type('petrol'); await press('Next question')
    await wait(60); expect(left()).toBe(30)
    cleanup(); await open(); await wait(60); expect(left()).toBe(30)
    await tap(); await wait(31); expect(over()).toBeVisible()
  })
  test('a skip works before the clock has started', async () => {
    await open(); await press(/^Skip/); expect(screen.getByText('Petrol')).toBeVisible(); expect(over()).toBeNull()
  })
  test('counts down from 30, and at zero the answer shows and the player goes on', async () => {
    await open(); await tap(); await wait(12)
    expect(left()).toBeLessThanOrEqual(19); expect(left()).toBeGreaterThan(15)
    await user.type(screen.getByRole('textbox'), 'petr')
    await wait(20)
    expect(over()).toBeVisible(); expect(screen.getByText('Petrol')).toBeVisible()
    await press('Next question'); expect(await screen.findByText('2 of 7')).toBeVisible()
  })
  test('the story has no clock, and the next question gets a full 30 seconds', async () => {
    await open(); await tap(); await wait(10); await type('petrol')
    await wait(300); expect(screen.queryByRole('timer')).toBeNull(); expect(over()).toBeNull()
    await press('Next question'); expect(left()).toBe(30)
  })
  test('the clock keeps running during "Did you mean"', async () => {
    await open(); await type('load'); expect(screen.getByText('Did you mean loan?')).toBeVisible()
    await wait(31)
    expect(over()).toBeVisible(); expect(screen.queryByText(/Did you mean/)).toBeNull()
  })
  test('a refresh gives no time back, and neither does leaving', async () => {
    await open(); await tap(); await wait(12); cleanup(); await open()
    expect(left()).toBeLessThanOrEqual(19)
    cleanup(); await wait(60); await open()
    expect(await screen.findByText("Time's up")).toBeVisible()
  })
  test('a hidden page keeps losing time, so nobody can look the answer up meanwhile', async () => {
    await open(); await tap()
    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await wait(31); hidden.mockRestore()
    expect(over()).toBeVisible()
  })
  test('an answer given in time counts, even when its throw ends after the time is up', async () => {
    let land = () => {}
    engine.throwAnswer.mockImplementation(() => new Promise((r) => { land = () => r(undefined) }))
    await open(); await tap(); await wait(28); await type('petrol'); await wait(5)
    await act(async () => land())
    expect(await screen.findByText('+100')).toBeVisible(); expect(over()).toBeNull()
  })
  test('an old window follows a newer one instead of answering again', async () => {
    const old = makeStore(localStorage)
    await open({ store: old })
    const newer = makeStore(localStorage), key = `${todayInIndia(new Date())}|${day().date}`
    newer.save(key, { phase: 'told', index: 3, results: Array(4).fill({ points: 0, solved: false }) })
    await tap()
    expect(engine.throwAnswer).not.toHaveBeenCalled()
    expect(makeStore(localStorage).load(key)!.index).toBe(3)
    expect(await screen.findByRole('button', { name: 'Next question' })).toBeVisible()
  })
})

test('each stone shows how rare the answer was, in colour and in words', async () => {
  const saved = { phase: 'asking', index: 3, results: [{ points: 100, solved: true, answer: 'A', category: 'Rare' }, { points: 40, solved: true, answer: 'B', category: 'Common' }, { points: 0, solved: false }] }
  const store = makeStore(localStorage), d = day()
  store.save(`${todayInIndia(new Date())}|${d.date}`, saved as never)
  render(<App load={async () => ({ day: d, repeat: false })} store={store} makeEngine={() => engine} />)
  const stones = await screen.findByRole('img', { name: '2 of 7 cracked: Rare, Common, missed' })
  expect([...stones.querySelectorAll('svg')].map((x) => x.getAttribute('data-category'))).toEqual(['Rare', 'Common', null, null, null, null, null])
})

test('the light line sets up the question, but the real story tells only the news', async () => {
  const d = day()
  d.questions = d.questions.map(everyday)
  d.questions[0].hook!.scene = 'Someone brought snacks.'
  render(<App load={async () => ({ day: d, repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
  await user.click(await screen.findByRole('button', { name: 'Start' }))
  expect(screen.getByText(/Someone brought snacks/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Skip' }))
  expect(await screen.findByText('News line of q1.')).toBeVisible()
  expect(screen.queryByText(/Someone brought snacks/)).toBeNull()
})

test('older news says when it happened, on the question and in the real story', async () => {
  const d = day()
  d.questions = d.questions.map(everyday)
  d.questions[0].hook!.when = '12 November 2026'
  render(<App load={async () => ({ day: d, repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
  await user.click(await screen.findByRole('button', { name: 'Start' }))
  expect(screen.getByText(/^News from 12 November 2026\. News line of q1/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Skip' }))
  expect(await screen.findByText('News from 12 November 2026. News line of q1.')).toBeVisible()
})

describe('a challenge from a friend', () => {
  const from = (search: string) => history.replaceState(null, '', `/${search}`)
  afterEach(() => from(''))
  const dared = () => from(`?beat=420&day=${day().date}`)

  test('is on the first card, and settled at the end', async () => {
    dared()
    render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
    expect(await screen.findByText(/A friend got 420 points on these seven/)).toBeVisible()
    await press('Start')
    for (let i = 0; i < 7; i++) await solve()
    expect(await screen.findByText('You beat your friend, 700 to 420.')).toBeVisible()
  })
  test('a link from another day changes nothing', async () => {
    from('?beat=420&day=2020-01-01')
    render(<App load={async () => ({ day: day(), repeat: false })} store={makeStore(localStorage)} makeEngine={() => engine} />)
    expect(await screen.findByRole('button', { name: 'Start' })).toBeVisible()
    expect(screen.queryByText(/A friend got/)).toBeNull()
  })
  test('sharing sends a link with my own score, not the one I was sent', async () => {
    dared(); await open(); for (let i = 0; i < 7; i++) await solve()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    await press('Challenge a friend')
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(`Can you beat me? ${location.origin}/?beat=700&day=${day().date}`))
  })
})
test('after each answer, the next room is named, and the last one names none', async () => {
  await open(); await type('petrol')
  expect(await screen.findByText(`Next room: ${day().questions[1].topic}`)).toBeVisible()
  await press('Next question')
  expect(screen.queryByText(/Next room/)).toBeNull()
  for (let i = 0; i < 5; i++) await solve()
  await type('petrol'); await screen.findByRole('button', { name: 'Bring it down' })
  expect(screen.queryByText(/Next room/)).toBeNull()
})

describe('answers that are not on the card', () => {
  const fun = () => { const d = makeDay(); d.questions = d.questions.map(everyday); d.questions[0].also = { Rare: ['coconut shake'] }; return d }
  const YES = { counts: true, same: '', category: 'Rare' as const }
  const judgeSays = (verdict: unknown) => ({ check: vi.fn(async () => verdict as typeof YES | null) })
  const start = (checker: AppProps['checker'], repeat = false) => open({ load: async () => ({ day: fun(), repeat }), checker })
  const line = () => document.querySelector('.said')?.textContent
  const saved = () => Object.values(JSON.parse(localStorage.getItem('utr:v1')!).games)[0] as { found?: string[]; extra?: unknown[]; best?: { points: number }; ends?: number; results: { answer?: string; extra?: unknown[] }[] }

  test('one from the long list counts at once, and the AI is not asked', async () => {
    const checker = judgeSays(YES)
    await start(checker); await type('coconut shakes')
    expect(checker.check).not.toHaveBeenCalled()
    expect(await screen.findByText('Coconut shake', { selector: 'li' })).toHaveClass('mine')
  })
  test('an answer we missed is judged, counts in the player\'s own words, and says so', async () => {
    const checker = judgeSays({ ...YES, category: 'Uncommon' })
    await start(checker); await type('sattu  mix')
    expect(checker.check).toHaveBeenCalledWith(makeDay().date, 0, 'sattu  mix')
    await waitFor(() => expect(line()).toContain('We missed that one. Good find!'))
    expect(saved()).toMatchObject({ found: ['Sattu mix'], extra: [{ name: 'Sattu mix', category: 'Uncommon' }] })
    await type('Sattu mix')
    expect(line()).toContain('is already yours')
    expect(checker.check).toHaveBeenCalledTimes(1)
    await press(/^Take/)
    expect((await screen.findByText(/Sattu mix/, { selector: 'li' }))).toHaveClass('mine')
    expect(saved().results[0]).toMatchObject({ answer: 'Sattu mix', extra: [{ name: 'Sattu mix', category: 'Uncommon' }] })
  })
  test('one that means a listed answer is that answer', async () => {
    const d = fun().questions[0].accepted[0].name
    await start(judgeSays({ ...YES, same: d })); await type('garam cheez')
    await waitFor(() => expect(saved().found).toEqual([d]))
    expect(saved().extra).toBeUndefined()
  })
  test.each([['a no', { ...YES, counts: false }], ['no reply', null]])('%s is refused as before', async (_, verdict) => {
    await start(judgeSays(verdict)); await type('wooden stool')
    await waitFor(() => expect(line()).toContain("isn't on our list"))
    expect(saved().found).toBeUndefined()
  })
  test('the backup day is asked about by its own name', async () => {
    const checker = judgeSays(null)
    await start(checker, true); await type('wooden stool')
    expect(checker.check).toHaveBeenCalledWith('backup', 0, 'wooden stool')
  })
  test('the clock waits while we look, but never for long, and nothing else can be sent', async () => {
    let answer = (_: null) => {}
    const checker = { check: vi.fn(() => new Promise<null>((done) => { answer = done })) }
    await start(checker); await type('wooden stool')
    const ends = saved().ends!
    expect(await screen.findByText(/The clock is waiting/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Crack it' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Skip' })).toBeDisabled()
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 20_000)
    await act(async () => { answer(null) })
    now.mockRestore()
    expect(saved().ends! - ends).toBe(4500)
  })
  test('a question about facts never asks the AI', async () => {
    const checker = judgeSays(YES)
    await open({ checker }); await type('wooden stool')
    expect(checker.check).not.toHaveBeenCalled()
  })
})
