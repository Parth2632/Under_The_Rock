import { readFileSync, readdirSync } from 'node:fs'
import { checkStory } from './check'
import type { StoryFile } from './types'

const files = readdirSync('public/stories').filter((f) => f.endsWith('.json') && f !== 'list.json'), read = (f: string) => JSON.parse(readFileSync(`public/stories/${f}`, 'utf8')) as StoryFile
const lake = () => read('lake.json')
const wrong = async (change: (s: StoryFile) => void) => { const s = lake(); change(s); return (await checkStory(s)).join(' | ') }
const any = (v: unknown) => v as never

test('there are three stories, and every one of them passes', async () => {
  expect(files.sort()).toEqual(['apple.json', 'ipl.json', 'lake.json'])
  for (const f of files) expect(await checkStory(read(f)), f).toEqual([])
})
test.each<[string, (s: StoryFile) => void, string]>([
  ['an unknown pose', (s) => s.start.scene.push({ do: 'pose', who: 'me', pose: any('dance') }), 'dance'],
  ['an unknown move', (s) => s.start.scene.push(any({ do: 'explode' })), 'explode'],
  ['a move named like something built in', (s) => s.start.scene.push(any({ do: 'constructor' })), 'constructor'],
  ['an unknown thing', (s) => s.start.scene.push({ do: 'put', id: 'x', art: 'dragon', x: 0 }), 'dragon'],
  ['an unknown sound', (s) => s.start.scene.push({ do: 'sound', name: any('boom') }), 'boom'],
  ['an unknown spot', (s) => s.start.scene.push({ do: 'walk', who: 'me', x: 'roof' }), 'roof'],
  ['someone who isn’t there', (s) => s.moments[1].scene.push({ do: 'hop', who: 'press1' }), '"press1" is not in the scene'],
  ['someone left in the air', (s) => s.start.scene.push({ do: 'glide', what: 'me', y: -20, ms: 300 }), 'in the air'],
  ['two people on one spot', (s) => s.start.scene.push({ do: 'appear', id: 'v1', x: -9 }), 'on top of'],
  ['a shape the game can’t draw', (s) => { s.drawings = [{ id: 'x', tall: 20, shapes: ['blob 1 2'] }] }, 'blob'],
  ['a scene that takes too long', (s) => s.start.scene.push({ do: 'rest', ms: 60000 }), 'too long'],
  ['too many repeats', (s) => s.start.scene.push({ times: 999, beats: [{ do: 'rest', ms: 1 }] }), 'times'],
  ['a line that doesn’t fit', (s) => { s.moments[0].say = 'long '.repeat(30) }, 'too long'],
  ['four choices to make', (s) => { s.moments.pop() }, '5'],
  ['the answer always in the same place', (s) => { for (const m of s.moments) m.real = 0 }, 'same side'],
  ['a source without https', (s) => { s.sources[0].url = 'javascript:alert(1)' }, 'https'],
  ['a question for tomorrow about a choice that isn’t there', (s) => { s.recall.of = 7 }, 'recall'],
  ['no question for tomorrow', (s) => { delete (s as Partial<StoryFile>).recall }, 'recall'],
  ['a side scene with someone who isn’t there', (s) => { s.moments[0].wrong = [{ do: 'hop', who: 'press1' }] }, '"press1" is not in the scene'],
  ['a side scene that takes too long', (s) => { s.moments[0].wrong = [{ do: 'rest', ms: 9000 }] }, 'too long'],
  ['a number that changed in Hindi', (s) => { s.hi.moments[0].say = 'आपका ₹69,000 का फ़ोन गिर गया!' }, 'numbers are not the same'],
  ['a line left in English', (s) => { s.hi.told[1] = 'Divers went in.' }, 'not Hindi'],
  ['a missing Hindi choice', (s) => { s.hi.moments[2].choices.pop() }, 'not Hindi'],
  ['a scene’s line without Hindi', (s) => { s.hi.lines = {} }, 'a line in a scene'],
  ['a story with no Hindi', (s) => { delete (s as Partial<StoryFile>).hi }, 'Hindi'],
  ['one source', (s) => { s.sources.length = 1 }, 'source'],
  ['a bold word that never ends', (s) => { s.told[0].text = 'a *b' }, 'bold'],
])('refuses %s', async (_, change, says) => { expect(await wrong(change)).toContain(says) })
test('refuses things that aren’t a story at all', async () => {
  for (const v of [null, 5, [], {}, { id: 'x', moments: 'no' }]) expect((await checkStory(v)).length).toBeGreaterThan(0)
})
