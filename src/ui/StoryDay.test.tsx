import { readFileSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import type { Picks } from '../story/trial'
import { StoryDay } from './StoryDay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) })) // this test has no canvas to draw on
const read = (n: string) => JSON.parse(readFileSync(`public/stories/${n}.json`, 'utf8')) as StoryFile
const lake = read('lake'), ipl = read('ipl')
const nothing = () => {}
const sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play: nothing, mood: nothing, scene: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const done: Picks = { lake: [1, 0, 1, 1, 0] }
const open = (saved: Picks, old?: StoryFile) => { const save = vi.fn(); render(<StoryDay stories={[lake]} old={old} sound={sound} saved={saved} save={save} />); return save }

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
  expect(screen.getByRole('heading', { name: 'That was your day' })).toBeInTheDocument()
  expect(save).toHaveBeenLastCalledWith({ ...done, 'recall:ipl': [-1] })
})
test('no question when it was answered before, or when there is no story from yesterday', () => {
  open({ ...done, 'recall:ipl': [0] }, ipl)
  expect(screen.getByRole('heading', { name: 'That was your day' })).toBeInTheDocument()
})
test('no question without a story from yesterday', () => {
  open(done)
  expect(screen.getByRole('heading', { name: 'That was your day' })).toBeInTheDocument()
})
