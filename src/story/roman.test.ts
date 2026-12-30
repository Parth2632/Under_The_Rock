import { readFileSync, readdirSync } from 'node:fs'
import type { StoryFile } from './types'
import { learn, roman, sameWord, unknownWords } from './roman'
import { everyday } from './everyday'
import { HOST, hostLines } from './host'
import { inLang, SHOWN, WORDS } from './words'
import { linesOf } from './voice'

const stories = readdirSync('public/stories').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`public/stories/${f}`, 'utf8')) as StoryFile)
const lines = [...hostLines('hi'), ...stories.flatMap((s) => [...linesOf(inLang(s, 'hi'), WORDS.hi), ...s.hi.told])]

test('Hindi is spelled the way people type it', () => {
  expect(roman('आपका ₹96,000 का फ़ोन पानी में गिर गया!')).toBe('Aapka ₹96,000 ka phone paani mein gir gaya!')
  expect(roman('अरे रे रे! अगर आपकी चलती, तो यह होता।')).toBe('Arre re re! Agar aapki chalti, toh yeh hota.')
  expect(roman('“माफ़ कीजिए”')).toBe('“Maaf kijiye”')
})
test('no line keeps a Hindi letter, loses a word, or changes a number', () => {
  for (const line of lines) {
    const out = roman(line)
    expect(out).not.toMatch(/[\u0900-\u097f]/)
    // The word being said is found by its place in the line, so both must have the same places.
    expect(out.split(/\s+/).length).toBe(line.split(/\s+/).length)
    expect(out.match(/\d[\d,]*/g)).toEqual(line.match(/\d[\d,]*/g))
    expect(out.split('*').length).toBe(line.split('*').length)
  }
})
test('a book’s word gives way to the one people say', () => {
  expect(roman('अब इसे अंतरिक्ष में भेजना है।')).toBe('Ab isey space mein bhejna hai.')
  expect(roman('अमेरिकी अदालत ने फ़ैसला सुनाया।')).toBe('American court ne faisla sunaya.')
  expect(SHOWN.roman.music).toBe('Music'); expect(SHOWN.hi.music).toBe('संगीत')
  for (const line of lines) { expect(everyday(line).split(/\s+/).length).toBe(line.split(/\s+/).length); expect(everyday(everyday(line))).toBe(everyday(line)) }
})
test('one sound is typed one way', () => { expect(roman('लड़ाकू विमान माँगें')).toBe('Fighter plane maangein'); expect(roman('भाषा')).toBe('Language') })
test('English passes through as it is', () => { expect(roman('Send divers in')).toBe('Send divers in'); expect(SHOWN.roman.step(2, 5)).toBe('5 mein se 2') })
test('a new story can bring its own spellings, and only of the same word', () => {
  expect(unknownWords(['शिकागो में फ़ोन'])).toEqual(['शिकागो', 'में'])
  expect(sameWord('शिकागो', 'Chicago')).toBe(true); expect(sameWord('फ़ोटोग्राफ़र', 'photographer')).toBe(true)
  expect(sameWord('शिकागो', 'Delhi')).toBe(false); expect(sameWord('शिकागो', 'Chicago <b>')).toBe(false)
  learn({ शिकागो: 'Chicago' }); expect(roman('शिकागो में')).toBe('Chicago mein')
})
test('how to play has one line for each of its four pictures', () => { for (const lang of ['en', 'hi'] as const) expect(HOST[lang].how).toHaveLength(5) })
