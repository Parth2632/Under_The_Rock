import { readFileSync } from 'node:fs'
import { reach } from './people'
import { crown } from './stage'
import type { StoryFile } from './types'

const story = (id: string) => JSON.parse(readFileSync(`public/stories/${id}.json`, 'utf8')) as StoryFile
test('room is kept for the tallest person in a story, also when they only come in later', () => {
  const lake = story('lake'), worker = reach('water', 'stand', 1).top
  expect(worker).toBeGreaterThan(reach('me', 'stand', 1).top) // the helmet
  expect(crown(lake)).toBe(worker)
  expect(crown({ ...lake, moments: [] })).toBeLessThan(worker)
})
