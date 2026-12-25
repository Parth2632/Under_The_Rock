import { hz, LOOPS, loopNotes, TUNE, tuneSoFar, softEnding } from './tune'

const inKey = (midi: number) => [2, 4, 6, 9, 11].includes(midi % 12) // D E F# A B: the five notes of Raag Bhupali

test('each solved question adds the next note of one tune', () => {
  expect(TUNE).toHaveLength(7)
  for (let n = 1; n <= 7; n++) expect(tuneSoFar(n)).toEqual(TUNE.slice(0, n))
  expect(tuneSoFar(0)).toEqual([])
})
test('the tune only comes home on the seventh note', () => {
  expect(TUNE[6] % 12).toBe(TUNE[0] % 12)
  expect(TUNE.slice(1, 6).some((n) => n % 12 === TUNE[0] % 12)).toBe(false)
})
test('a day with a missed question still comes home, one octave below the rocket', () => {
  for (let n = 0; n < 7; n++) {
    const end = softEnding(n)
    expect(end.slice(0, n)).toEqual(tuneSoFar(n))
    expect(end.at(-1)).toBe(TUNE[6] - 12)
    expect(end.length).toBeGreaterThan(n)
    expect(end.every(inKey)).toBe(true)
  }
})
test('no two notes can clash, because all of them come from the same five', () => {
  for (const midi of [...TUNE, ...LOOPS.map((l) => l.midi)]) expect(inKey(midi)).toBe(true)
})
test('the music starts thin and gains one voice for each crack', () => {
  const voices = (solved: number) => new Set(loopNotes(solved, 0, 600).map((n) => n.midi + n.loop / 100)).size
  expect(voices(0)).toBe(3)
  for (let n = 1; n <= 7; n++) expect(voices(n)).toBe(3 + n)
})
test('the music does not repeat itself in an hour', () => {
  const start = loopNotes(7, 0, 40).map((n) => `${n.at.toFixed(1)} ${n.midi}`).join()
  for (let t = 1; t < 3600; t++) expect(loopNotes(7, t, t + 40).map((n) => `${(n.at - t).toFixed(1)} ${n.midi}`).join() === start).toBe(false)
})
test('asking for the music in pieces gives each note exactly once', () => {
  const pieces = Array.from({ length: 60 }, (_, i) => loopNotes(5, i, i + 1)).flat()
  expect(pieces.sort((a, b) => a.at - b.at || a.loop - b.loop)).toEqual(loopNotes(5, 0, 60))
})
test('A4 is 440 Hz', () => expect(hz(69)).toBe(440))
