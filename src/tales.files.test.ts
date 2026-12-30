import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { readTale } from './story/tales'

const files = readdirSync('public/tales')
test.each(files)('%s names stories that exist', (f) => {
  const date = f.replace('.json', ''), tale = readTale(JSON.parse(readFileSync(`public/tales/${f}`, 'utf8')), date)
  expect(tale).not.toBeNull()
  for (const id of [...tale!.stories, ...(tale!.old ? [tale!.old] : [])]) expect(existsSync(`public/stories/${id}.json`)).toBe(true)
})
test('no story is told on two days, and the question is about the day before', () => {
  const all = files.sort().map((f) => JSON.parse(readFileSync(`public/tales/${f}`, 'utf8')) as { stories: string[]; old?: string }), told = all.flatMap((t) => t.stories)
  expect(new Set(told).size).toBe(told.length)
  all.forEach((t, i) => { if (t.old) expect(all[i - 1].stories).toContain(t.old) })
})
