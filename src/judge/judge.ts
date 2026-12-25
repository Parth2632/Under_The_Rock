import type { Accepted, KnownWrong, Question } from '../day/types'
import { editDistance } from './editDistance'
import realWordList from './realWords.json'

export type Judged =
  | { kind: 'empty' }
  | { kind: 'right'; answer: Accepted; readAs?: string }
  | { kind: 'wrong'; answer: KnownWrong; readAs?: string }
  | { kind: 'ask'; suggestions: string[] }
  | { kind: 'unlisted'; text: string }

const realWords = new Set<string>(realWordList)

/** Lowercase words with single spaces. Keeps letters of any script, so Hindi works too. */
export const clean = (raw: string): string =>
  raw.normalize('NFC').toLowerCase()
    .replace(/['’]/g, '') // isn't -> isnt
    .replace(/(^|[^\p{L}])((?:\p{L}\.)+\p{L}?)(?=$|[^\p{L}])/gu, (_, before: string, letters: string) => before + letters.replace(/\./g, '')) // m.p. -> mp
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

/** A question's phrases, cleaned once and kept, because every answer is checked against all of them. */
const cleaned = new WeakMap<string[], string[]>()
function phrases(match: string[]): string[] {
  let list = cleaned.get(match)
  if (!list) cleaned.set(match, (list = match.map(clean).filter(Boolean)))
  return list
}

const singleWords = new WeakMap<Question, string[]>()
function listedWords(q: Question): string[] {
  let list = singleWords.get(q)
  if (!list) {
    const all = [...q.accepted, ...q.wrong].flatMap((a) => phrases(a.match)).flatMap((p) => p.split(' '))
    singleWords.set(q, (list = [...new Set(all)]))
  }
  return list
}

const isPluralOf = (word: string, single: string) => word === `${single}s` || word === `${single}es`

/** Is the phrase in the text as whole words? The last word may be plural. */
function contains(text: string, phrase: string): boolean {
  const words = text.split(' ')
  const wanted = phrase.split(' ')
  return words.some((_, start) =>
    wanted.every((w, i) => {
      const word = words[start + i]
      return word === w || (i === wanted.length - 1 && word !== undefined && isPluralOf(word, w))
    }),
  )
}

const DOUBT = ['not', 'no', 'never', 'without', 'except', 'but', 'isnt', 'wasnt', 'arent', 'dont', 'doesnt', 'didnt', 'nahi', 'nahin', 'nai', 'nhi', 'mat', 'siway', 'siwa', 'नहीं']
const FILLER = new Set('a an the i think its it is was were be by of to for in on due because maybe probably all our my from and or hai tha ka ke ki ko ye yeh wo woh shayad'.split(' '))

/** The text with a phrase taken out, plural or not. */
function without(text: string, phrase: string): string {
  const words = text.split(' ')
  const size = phrase.split(' ').length
  for (let i = 0; i + size <= words.length; i++) {
    if (contains(words.slice(i, i + size).join(' '), phrase)) return [...words.slice(0, i), ...words.slice(i + size)].join(' ')
  }
  return text
}

type Listed = { kind: 'right'; answer: Accepted } | { kind: 'wrong'; answer: KnownWrong } | { kind: 'doubt' }

function longest<T extends { match: string[] }>(text: string, answers: T[]) {
  let best: { answer: T; phrase: string } | null = null
  for (const answer of answers) {
    for (const phrase of phrases(answer.match)) {
      if (phrase.length > (best?.phrase.length ?? 0) && contains(text, phrase)) best = { answer, phrase }
    }
  }
  return best
}

/**
 * What the text says, if it holds a listed phrase.
 * A reversed answer ("not a loan") never scores. A wrong phrase costs a try only when it is all they said,
 * so a true sentence that happens to use the word is never punished. Anything in between is a doubt, which is free.
 */
function findListed(text: string, q: Question): Listed | null {
  const wrong = longest(text, q.wrong)
  let right = longest(text, q.accepted)
  // "vice president" is not "president".
  if (right && wrong && wrong.phrase.length > right.phrase.length) right = longest(without(text, wrong.phrase), q.accepted)

  const found = right ?? wrong
  if (!found) return null
  const rest = without(text, found.phrase).split(' ').filter(Boolean)
  if (rest.some((w) => DOUBT.includes(w))) return { kind: 'doubt' }
  if (right) return phrases(q.block ?? NONE).some((b) => contains(text, b)) ? { kind: 'doubt' } : { kind: 'right', answer: right.answer }
  return rest.every((w) => FILLER.has(w)) ? { kind: 'wrong', answer: wrong!.answer } : { kind: 'doubt' }
}
const NONE: string[] = []

/** How many letters may be off. Longer words get more room. */
const typos = (listed: string) => (listed.length >= 8 ? 2 : 1)

/** Listed words this one could be a typo of, closest first. Empty if it isn't a likely typo. */
function closeWords(word: string, listed: string[]): string[] {
  if (word.length < 4 || listed.includes(word)) return []
  const near = listed
    .filter((w) => w.length >= 4 && w[0] === word[0] && Math.abs(w.length - word.length) <= typos(w))
    .map((w) => ({ w, n: editDistance(word, w) }))
    .filter(({ w, n }) => n <= typos(w))
  const least = Math.min(...near.map(({ n }) => n))
  return near.filter(({ n }) => n === least).map(({ w }) => w)
}

export function judge(raw: string, q: Question, opts: { asTyped?: boolean } = {}): Judged {
  const text = clean(raw)
  if (!text) return { kind: 'empty' }

  const exact = findListed(text, q)
  if (exact) return exact.kind === 'doubt' ? { kind: 'unlisted', text } : exact
  if (opts.asTyped) return { kind: 'unlisted', text }

  const listed = listedWords(q)
  const words = text.split(' ')
  const close = words.map((w) => closeWords(w, listed))

  // Sure of it: one closest word, and what they typed isn't a word of its own.
  const readAs = words.map((w, i) => (close[i].length === 1 && !realWords.has(w) ? close[i][0] : w)).join(' ')
  const fixed = findListed(readAs, q)
  if (fixed) return fixed.kind === 'doubt' ? { kind: 'unlisted', text } : { ...fixed, readAs }

  // Not sure: ask, never guess.
  const suggestions = words.flatMap((_, i) => close[i].map((c) => words.map((w, k) => (k === i ? c : w)).join(' ')))
    .filter((s) => ['right', 'wrong'].includes(findListed(s, q)?.kind ?? ''))
  if (suggestions.length > 0) return { kind: 'ask', suggestions: [...new Set(suggestions)] }

  return { kind: 'unlisted', text }
}
