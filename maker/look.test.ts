// @vitest-environment node
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import type { StoryFile } from '../src/story/types'
import { run, type Eyes, type Outside } from './cli'
import { bothTimes, inShort, PLANTS } from './look'
import { echoes } from './picture'

const story = (id: string) => JSON.parse(readFileSync(`public/stories/${id}.json`, 'utf8')) as StoryFile
const outside = (eyes: Partial<Eyes>, get = vi.fn()): Outside => ({ get: get as never, sleep: async () => {}, keys: { GROQ_API_KEY: 'a' }, resting: new Set(), now: new Date('2027-03-01T08:00:00Z'), eyes: { examine: async () => [], lookAt: async () => [], missing: () => [], ...eyes } })
/** A small copy of the project, so a test never touches the real days. */
function copy(): string {
  const root = mkdtempSync(`${tmpdir()}/maker-`)
  for (const dir of ['public/stories', 'public/tales', 'maker', 'work']) mkdirSync(`${root}/${dir}`, { recursive: true })
  cpSync('maker/facts', `${root}/maker/facts`, { recursive: true }); cpSync('.claude/skills/make-tomorrow', `${root}/.claude/skills/make-tomorrow`, { recursive: true })
  cpSync('public/stories/lake.json', `${root}/public/stories/lake.json`)
  return root
}

test('a robot that misses a planted fault stops the maker before it spends anything', async () => {
  const root = copy(), get = vi.fn()
  await expect(run(['picture'], root, outside({ examine: async () => ['it missed the planted fault "words-on-face"'] }, get))).rejects.toThrow(/words-on-face/)
  expect(get).not.toHaveBeenCalled()
  expect(readdirSync(`${root}/public/stories`)).toEqual(['lake.json'])
})
test('tomorrow is only ready when every screen was fine, and every line has a voice', async () => {
  const root = copy(), day = `${root}/public/tales/2027-03-02.json`, said = vi.spyOn(console, 'log').mockImplementation(() => {})
  await expect(run(['ready'], root, outside({}))).rejects.toThrow(/no new stories/)
  writeFileSync(day, JSON.stringify({ date: '2027-03-02', stories: ['lake'] }))
  await expect(run(['ready'], root, outside({ lookAt: async () => [{ where: '320x568 hi, choice 2', what: "the words cover somebody's face" }] }))).rejects.toThrow(/lake: the words cover somebody's face \(320x568 hi, choice 2\)/)
  await expect(run(['ready'], root, outside({ missing: (_, lang) => (lang === 'hi' ? ['एक'] : []) }))).rejects.toThrow(/1 lines have no voice \(hi\)/)
  await run(['ready'], root, outside({}))
  expect(said.mock.lastCall?.[0]).toContain('is ready')
  said.mockRestore(); expect(existsSync(day)).toBe(true)
})
test('five words in a row from an earlier story go back to the writer, and our own stories never share them', () => {
  const all = readdirSync('public/stories').filter((f) => f.endsWith('.json')).map((f) => story(f.slice(0, -5)))
  for (const s of all) expect(echoes(s, all.filter((o) => o.id !== s.id))).toEqual([])
  const copied = structuredClone(all[0]); copied.moments[2].other = all[1].moments[1].reply
  expect(echoes(copied, [all[1]])).toHaveLength(1)
})
test('a fault counts only when the same screen shows it twice', () => {
  const a = { where: '320x568 en, scene 2', what: 'the picture is empty' }, b = { where: '320x568 en, choice 1', what: 'words are cut' }
  expect(bothTimes([[a, b]], [[b]])).toEqual([b])
  expect(bothTimes([[a], [b]], [[], [a]])).toEqual([])
})
test('the same fault on many screens is said once, and every planted fault has its own name', () => {
  expect(inShort([{ where: 'a', what: 'x' }, { where: 'b', what: 'x' }, { where: 'c', what: 'y' }])).toEqual(['x (a, and 1 more)', 'y (c)'])
  expect(new Set(PLANTS.map((p) => p.name)).size).toBe(PLANTS.length)
})
