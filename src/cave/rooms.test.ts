import { TOPICS } from '../day/types'
import { TOPIC_LOOKS } from '../ui/topics'
import { propsFor, recolour, roomCss, roomLook } from './rooms'
import scene from './scene.svg.txt?raw'

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

test('every topic has its own colour of rock', () => {
  expect(new Set(TOPICS.map((t) => recolour('#62408f', t))).size).toBe(TOPICS.length)
})
test('only the purple paper changes, so gold cracks, leaves and water stay as they are', () => {
  for (const kept of ['#ffd257', '#fff0bd', '#4fae7b', '#7fd6ee', '#ffffff', '#c58bff', '#ff9ecb']) {
    expect(recolour(kept, 'India')).toBe(kept)
    expect(roomCss(scene, 'India')).not.toContain(`"${kept}"`)
  }
})
test('light and dark folds stay in the same order', () => {
  const folds = ['#1a0f30', '#342153', '#62408f', '#a683cb', '#c9b3e0']
  for (const t of TOPICS) {
    const got = folds.map((f) => light(recolour(f, t)))
    expect(got).toEqual([...got].sort((a, b) => a - b))
  }
})
test('the end of the day is the usual purple cave, and the sky behind the wall is never changed', () => {
  expect(roomCss(scene, null)).toBe('')
  expect(roomCss(scene, 'World')).toContain('svg:not([data-behind])')
})
test('white words are readable on every button, floor and header', () => {
  for (const t of [...TOPICS, null]) for (const back of Object.values(roomLook(t)).filter((c) => c !== roomLook(t)['--low'])) expect(contrast('#ffffff', back)).toBeGreaterThanOrEqual(4.5)
  for (const t of TOPICS) expect(contrast(TOPIC_LOOKS[t].light, roomLook(t)['--deep'])).toBeGreaterThanOrEqual(3)
})
test('every room has something on both sides, and the end has nothing', () => {
  for (const t of TOPICS) expect(propsFor(t).match(/<g class="prop/g)?.length).toBe(4)
  expect(new Set(TOPICS.map(propsFor)).size).toBe(TOPICS.length)
  expect(propsFor(null)).toBe('')
})
test('repeated rocks and floor on big screens are coloured too', () => {
  // Inside a <use> copy only the copied part itself exists, so a rule that starts at .scene never matches there.
  const css = roomCss(scene, 'India')
  expect(css).toContain(`#floor[fill="#241640"]`)
  expect(css).toContain(`:is(#boulder-a,#boulder-b,#boulder-c) [fill="#62408f"]`)
})
