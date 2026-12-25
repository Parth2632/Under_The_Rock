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
  raw.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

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

/** The longest listed phrase in the text. The right answer wins a tie. */
function findListed(text: string, q: Question) {
  let best: { kind: 'right'; answer: Accepted } | { kind: 'wrong'; answer: KnownWrong } | null = null
  let longest = 0
  const longestIn = (match: string[]) =>
    Math.max(0, ...phrases(match).filter((p) => contains(text, p)).map((p) => p.length))

  for (const answer of q.accepted) {
    const n = longestIn(answer.match)
    if (n > longest) [best, longest] = [{ kind: 'right', answer }, n]
  }
  for (const answer of q.wrong) {
    const n = longestIn(answer.match)
    if (n > longest) [best, longest] = [{ kind: 'wrong', answer }, n]
  }
  return best
}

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
  if (exact) return exact
  if (opts.asTyped) return { kind: 'unlisted', text }

  const listed = listedWords(q)
  const words = text.split(' ')
  const close = words.map((w) => closeWords(w, listed))

  // Sure of it: one closest word, and what they typed isn't a word of its own.
  const readAs = words.map((w, i) => (close[i].length === 1 && !realWords.has(w) ? close[i][0] : w)).join(' ')
  const fixed = findListed(readAs, q)
  if (fixed) return { ...fixed, readAs }

  // Not sure: ask, never guess.
  const suggestions = words.flatMap((_, i) => close[i].map((c) => words.map((w, k) => (k === i ? c : w)).join(' ')))
    .filter((s) => findListed(s, q))
  if (suggestions.length > 0) return { kind: 'ask', suggestions: [...new Set(suggestions)] }

  return { kind: 'unlisted', text }
}
