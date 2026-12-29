import { EVENING, eveningNext, eveningScore, type Evening } from './evening'

const parts = Object.keys(EVENING) as Evening[]
test('every part has eight bars and stays in one warm range', () => {
  for (const p of parts) {
    const { chords, tune } = EVENING[p]
    expect(chords.split(' ')).toHaveLength(8)
    if (tune) tune.split(' ').forEach((bar) => expect(bar.replaceAll("'", '')).toHaveLength(8))
    for (const n of eveningScore(p)) if (n.voice !== 'brush') { expect(n.midi).toBeGreaterThanOrEqual(43); expect(n.midi).toBeLessThanOrEqual(76) }
  }
})
test('no part is heard twice in a row', () => {
  let heard: Evening[] = []
  for (let i = 0; i < 60; i++) { const next = eveningNext(heard); expect(next).not.toBe(heard.at(-1)); heard = [...heard, next] }
})
