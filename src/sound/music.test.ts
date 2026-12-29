import { BEAT, nextPart, PART_LASTS, PARTS, RESTS, score, TUNES, type Part } from './music'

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
test('every tune fills its eight bars exactly', () => {
  for (const part of TUNES) expect((PARTS[part].tune.replaceAll(' ', '').match(/[A-G.]'?/g) ?? []).length, part).toBe(64)
})
test('a tune is always followed by a quiet stretch, and never comes back until two others have played', () => {
  const heard: Part[] = [], tunes: Part[] = []
  for (let i = 0; i < 300; i++) {
    const next = nextPart(heard)
    if (i % 2) expect(RESTS).toContain(next)
    else { expect(TUNES).toContain(next); expect(tunes.slice(-2)).not.toContain(next); tunes.push(next) }
    heard.push(next)
  }
  expect(new Set(heard).size).toBe(parts.length)
  for (const quiet of RESTS) expect(score(quiet).some((n) => n.voice === 'tune')).toBe(false)
  expect(score('still').length).toBeLessThan(score('rest').length)
})
