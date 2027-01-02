import { readFileSync } from 'node:fs'
import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { StorySound } from '../story/tune'
import type { StoryFile } from '../story/types'
import { LangProvider } from './lang'
import { StoryPlay } from './StoryPlay'

vi.mock('../story/pics', () => ({ cardPics: (m: unknown[]) => m.map(() => ['', '']) }))
const said: string[] = []
vi.mock('../story/voice', async (real) => ({ ...await real<typeof import('../story/voice')>(), canRead: () => true, clipsFor: () => [], read: (lines: string[]) => { said.push(...lines); return new Promise<void>((r) => setTimeout(r, 300)) } }))
vi.mock('../story/world', async (real) => ({ ...await real<typeof import('../story/world')>(), still: () => '' }))
vi.mock('../story/stage', () => ({ stage: () => ({ run: async () => {}, play: async () => {}, jump: async () => {}, wait: async () => {}, hurry: () => {}, destroy: () => {} }) }))
const nothing = () => {}, sound = { mode: () => 'on', music: () => true, setMusic: nothing, setMode: nothing, play: nothing, mood: nothing, awake: () => true, ready: nothing, scene: nothing, talk: nothing, fx: nothing, attach: () => nothing } as unknown as StorySound
const file = (id: string) => JSON.parse(readFileSync(`public/stories/${id}.json`, 'utf8')) as StoryFile
function One({ s }: { s: StoryFile }) { const [picks, setPicks] = useState<number[]>([]); return <StoryPlay story={s} sound={sound} picks={picks} onPick={setPicks} button={{ says: 'Next' }} onNext={nothing} /> }
const page = (s: StoryFile) => <LangProvider sound={sound}><One s={s} /></LangProvider>
const pass = (s: number) => act(async () => { await vi.advanceTimersByTimeAsync(s * 1000) })
beforeEach(() => { said.length = 0; vi.useFakeTimers(); localStorage.clear() })
afterEach(() => { cleanup(); vi.useRealTimers() })

for (const fresh of [false, true]) test(`no line is said twice in a whole story${fresh ? ', also when the same story arrives again in the middle' : ''}`, async () => {
  for (const id of ['gorda-dog', 'toy-story-deleted']) for (const wrong of [false, true]) {
    said.length = 0; const s = file(id), r = render(page(s)); await pass(2)
    fireEvent.click(screen.getByRole('button', { name: s.start.go })); await pass(4)
    for (const m of s.moments) {
      if (fresh) { r.rerender(page(file(id))); await pass(2) }
      fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.includes(m.choices[wrong ? 1 - m.real : m.real]))!); await pass(5)
    }
    expect(said.filter((l, i) => said.indexOf(l) !== i)).toEqual([]); cleanup()
  }
})
