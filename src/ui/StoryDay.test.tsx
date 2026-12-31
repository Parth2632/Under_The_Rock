import { readFileSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import type { Picks } from '../story/load'
import { StoryDay } from './StoryDay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) })) // this test has no canvas to draw on
vi.mock('../story/world', async (real) => ({ ...await real<typeof import('../story/world')>(), still: () => '', backdrop: () => {} }))
const read = (n: string) => JSON.parse(readFileSync(`public/stories/${n}.json`, 'utf8')) as StoryFile
const lake = read('lake'), ipl = read('ipl')
const nothing = () => {}
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play: nothing, mood: nothing, awake: () => false, ready: nothing, scene: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const done: Picks = { lake: [1, 0, 1, 1, 0] }
const open = (saved: Picks, old?: StoryFile) => { const save = vi.fn(); render(<StoryDay date="2026-12-30" stories={[lake]} old={old} sound={sound} saved={saved} save={save} />); return save }

test('after the last story, one question about yesterday’s story, with no points', () => {
  const save = open(done, ipl)
  expect(screen.getByRole('heading', { name: ipl.recall.ask })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /walkie-talkie/i }))
  expect(screen.getByText('You remembered!')).toBeInTheDocument()
  expect(screen.getByText(ipl.recall.line)).toBeInTheDocument()
  expect(save).toHaveBeenLastCalledWith({ ...done, 'recall:ipl': [1] })
  fireEvent.click(screen.getByRole('button', { name: 'See your day' }))
  expect(screen.getByText('You did what really happened 5 out of 5 times.')).toBeInTheDocument()
})
test('a wrong answer is told kindly, and tapping again changes nothing', () => {
  const save = open(done, ipl)
  fireEvent.click(screen.getByRole('button', { name: /hand sign/i }))
  expect(screen.getByText('It was the other one.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /walkie-talkie/i }))
  expect(save).toHaveBeenCalledTimes(1)
})
test('it can be skipped, and it isn’t asked twice', () => {
  const save = open(done, ipl)
  fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
  expect(screen.getByRole('heading', { name: 'You won today. I am sulking.' })).toBeInTheDocument()
  expect(save).toHaveBeenLastCalledWith({ ...done, 'recall:ipl': [-1] })
})
test('no question when it was answered before, or when there is no story from yesterday', () => {
  open({ ...done, 'recall:ipl': [0] }, ipl)
  expect(screen.getByRole('heading', { name: 'You won today. I am sulking.' })).toBeInTheDocument()
})
test('no question without a story from yesterday', () => {
  open(done)
  expect(screen.getByRole('heading', { name: 'You won today. I am sulking.' })).toBeInTheDocument()
})
test('the last page sends a challenge, and says how a friend did', async () => {
  const share = vi.fn(async (_: { text: string }) => {}); Object.defineProperty(navigator, 'share', { value: share, configurable: true })
  render(<StoryDay stories={[lake]} sound={sound} saved={done} save={nothing} date="2026-12-30" beat={4} crowd="Only 12% chose this." />)
  expect(screen.getByText('You beat your friend, 5 to 4!')).toBeInTheDocument()
  expect(screen.getByText('Only 12% chose this.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Challenge a friend' }))
  expect(share.mock.calls[0][0].text).toMatch(/beat=5&day=2026-12-30$/)
  Reflect.deleteProperty(navigator, 'share')
})
test('home, after the last story, has the stories to read and the streak, and a finished day cannot be played again', () => {
  const save = vi.fn(); render(<StoryDay stories={[lake]} sound={sound} saved={done} save={save} foot={<p>My streak</p>} graph={<p>the graph</p>} fresh />)
  expect(screen.getByText('the graph')).toBeInTheDocument(); expect(screen.queryByText('My streak')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Home' }))
  expect(screen.getByText('My streak')).toBeInTheDocument(); expect(screen.getByText('5 of 5')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /play/i })).toBeNull(); fireEvent.click(screen.getByRole('button', { name: /Read again/ }))
  expect(screen.getByText(lake.told[0].text.split('*')[0].trim(), { exact: false })).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Back to your day' })); expect(save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'See your score' })); expect(screen.getByText('the graph')).toBeInTheDocument()
})
