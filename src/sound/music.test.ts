import { BEAT, nextPart, PART_LASTS, PARTS, score, type Part } from './music'

const parts = Object.keys(PARTS) as Part[]
const names = 'C D E F G A B'.split(' '), scale = [0, 2, 4, 5, 7, 9, 11]

test('every note is in one happy key, so nothing sounds sour with the effects', () => {
  for (const part of parts) for (const n of score(part)) expect(scale, `${part} ${n.midi} ${names}`).toContain(n.midi % 12)
})
test('no low rumble and no shrill notes, the things that make music creepy', () => {
  for (const part of parts) for (const n of score(part)) { expect(n.midi).toBeGreaterThanOrEqual(45); expect(n.midi).toBeLessThanOrEqual(84) }
})
test('calm speed, and each part starts on time and stays inside its length', () => {
  expect(60 / BEAT).toBeGreaterThanOrEqual(80); expect(60 / BEAT).toBeLessThanOrEqual(100)
  for (const part of parts) {
    const notes = score(part)
    expect(notes[0].at).toBe(0)
    for (const n of notes) expect(n.at).toBeLessThan(PART_LASTS)
  }
})
test('a tune is always followed by a rest from the tune, and never plays twice in a row', () => {
  let part: Part | null = null, last: Part | null = null
  const heard = new Set<Part>()
  for (let i = 0; i < 200; i++) {
    const next: Part = nextPart(part, last, Math.random)
    if (part && part !== 'rest') expect(next).toBe('rest')
    if (part === 'rest') { expect(next).not.toBe('rest'); expect(next).not.toBe(last) }
    if (next !== 'rest') last = next
    heard.add(part = next)
  }
  expect(heard.size).toBe(parts.length)
  expect(score('rest').some((n) => n.voice === 'tune')).toBe(false)
})
