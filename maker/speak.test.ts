import { cut, heardWell, mp3, samples } from './speak'

/** A made-up recording: a tone for each line, with short breaths inside and long pauses between. */
function tone(pieces: [ms: number, pause: number][]): Int16Array {
  const out: number[] = []
  for (const [ms, pause] of pieces) { for (let i = 0; i < ms * 24; i++) out.push(Math.sin(i / 9) * 9000); for (let i = 0; i < pause * 24; i++) out.push(0) }
  return Int16Array.from(out)
}
test('cuts at the pauses between lines and not at a breath inside one', () => {
  const pieces = cut(tone([[1000, 900], [900, 350], [1100, 850], [700, 0]]), ['a'.repeat(14), 'b'.repeat(34), 'c'.repeat(8)])
  expect(pieces.map(([a, b]) => [Math.round(a / 10) * 100, Math.round(b / 10) * 100])).toEqual([[0, 1000], [1900, 4300], [5100, 5800]])
})
test('a recording with too few pauses is refused', () => { expect(() => cut(tone([[2000, 0]]), ['one', 'two', 'three'])).toThrow('too few') })
test('a line said right passes, and another line does not', () => {
  expect(heardWell('असली अफ़सर ने गोताखोर भेजे।', 'असली अफसर ने गोता खोर भेजे')).toBeGreaterThan(0.9)
  expect(heardWell('आपका ₹96,000 का फ़ोन पानी में गिर गया!', 'आपका छ्यानवे हजार रुपए का फोन पानी में गिर गया.')).toBeGreaterThan(0.9)
  expect(heardWell('असली अफ़सर ने गोताखोर भेजे।', 'पंप तीन दिन')).toBeLessThan(0.6)
  // The listener writes English words inside Hindi in English letters.
  expect(heardWell('पेप्सी के ऐड में 70 लाख पॉइंट पर फ़ाइटर प्लेन है।', 'Pepsi के आड में 70 लाग point पर fighter plane है')).toBeGreaterThan(0.75)
  expect(heardWell('प्लेन माँगें', 'plane मांगे,')).toBeGreaterThan(0.75)
  expect(heardWell('असली अफ़सर ने गोताखोर भेजे।', 'point तीन दिन plane')).toBeLessThan(0.6)
  expect(heardWell('The real officer sent divers.', '')).toBe(0)
})
test('reads a WAV file, refuses anything else, and makes an MP3', () => {
  const x = tone([[300, 0]]), head = Buffer.alloc(44); head.write('RIFF'); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(24000, 24); head.write('data', 36); head.writeUInt32LE(x.length * 2, 40)
  expect(samples(Buffer.concat([head, Buffer.from(x.buffer)]))).toEqual(x)
  expect(() => samples(Buffer.from('{"error":1}'))).toThrow('no sound')
  expect(mp3(x)[0]).toBe(0xff)
})
