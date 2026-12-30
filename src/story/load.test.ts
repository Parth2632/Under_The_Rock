import { readFileSync } from 'node:fs'
import { loadStories, matched } from './load'

const lake = JSON.parse(readFileSync('public/stories/lake.json', 'utf8'))

test('only what really happened counts, and running out of time never does', () => {
  expect(matched(lake, [1, 0, 1, 1, 0])).toBe(5)
  expect(matched(lake, [0, 1, -1])).toBe(0)
  expect(matched(lake)).toBe(0)
})
test('a bad story is left out and the good one still plays', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const get = (async (url: string) => (url.includes('lake') ? { ok: true, json: async () => lake } : url.includes('bad') ? { ok: true, json: async () => ({ ...lake, sources: [] }) } : { ok: false })) as unknown as typeof fetch
  expect((await loadStories(['bad', 'lake', 'gone'], get)).map((s) => s.id)).toEqual(['lake'])
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})
