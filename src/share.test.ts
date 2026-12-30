import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const page = readFileSync('index.html', 'utf8')
const tag = (name: string) => page.match(new RegExp(`property="og:${name}" content="([^"]+)"`))?.[1] ?? ''

it('gives a shared link everything LinkedIn asks for', () => {
  for (const name of ['title', 'description', 'url', 'image']) expect(tag(name), name).not.toBe('')
  expect(tag('image')).toBe(`${tag('url')}share.png`)
  expect(tag('url')).toMatch(/^https:/)
})

it('has a picture of the size it promises, light enough to load', () => {
  const file = readFileSync('public/share.png')
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630])
  expect([tag('image:width'), tag('image:height')]).toEqual(['1200', '630'])
  expect(file.length).toBeLessThan(300_000)
})
