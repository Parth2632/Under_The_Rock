import { readFileSync } from 'node:fs'
import { placesOf } from './stage'
test('a place that only a silly side scene goes to is painted too', () => {
  expect(placesOf(JSON.parse(readFileSync('public/stories/apple.json', 'utf8')))).toContain('home')
})
