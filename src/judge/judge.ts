import type { Accepted, Category, KnownWrong, Question } from '../day/types'
import { editDistance } from './editDistance'
import realWordList from './realWords.json'

export type Judged =
  | { kind: 'empty' }
  | { kind: 'right'; answer: Accepted; readAs?: string }
  | { kind: 'wrong'; answer: KnownWrong; readAs?: string }
  | { kind: 'ask'; suggestions: string[] }
  /** Nearly an answer. It costs nothing, and the hint never names the answer. */
  | { kind: 'close'; text: string; hint: string }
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

/** Every right answer: the ones shown on the card, and the many more that only show up when somebody types them. */
const everyAnswer = new WeakMap<Question, Accepted[]>()
/** Answers that were judged while playing, in the same shape as the others. */
export const asAnswers = (extra: { name: string; category: Category }[] = []): Accepted[] => extra.map((x) => ({ ...x, match: [x.name] }))
/** The answers to show: the card's own, and any other the player found. */
export const shownTo = (q: Question, found: string[] = [], extra: Accepted[] = []): Accepted[] =>
  [...q.accepted, ...answersOf(q).slice(q.accepted.length).filter((a) => found.includes(a.name)), ...extra]

export function answersOf(q: Question): Accepted[] {
  let list = everyAnswer.get(q)
  if (!list) {
    const more = (['Uncommon', 'Rare'] as const).flatMap((category) => (q.also?.[category] ?? []).map((said): Accepted => ({ name: said[0].toUpperCase() + said.slice(1), match: [said], category })))
    everyAnswer.set(q, (list = [...q.accepted, ...more]))
  }
  return list
}

/** Every listed word by its first letter, because a typo keeps the first letter. */
const singleWords = new WeakMap<Question, Map<string, string[]>>()
function listedWords(q: Question): Map<string, string[]> {
  let list = singleWords.get(q)
  if (!list) {
    const all = [...answersOf(q), ...q.wrong].flatMap((a) => phrases(a.match)).flatMap((p) => p.split(' '))
    singleWords.set(q, (list = new Map()))
    for (const w of new Set(all)) list.set(w[0], [...(list.get(w[0]) ?? []), w])
  }
  return list
}

const isPluralOf = (word: string, single: string) => word === `${single}s` || word === `${single}es`

/** Is the phrase in the text as whole words? The last word may be plural. */
function contains(text: string, phrase: string): boolean {
  if (!text.includes(phrase)) return false // most phrases stop here
  const words = text.split(' ')
  const wanted = phrase.split(' ')
  return words.some((_, start) =>
    wanted.every((w, i) => {
      const word = words[start + i]
      return word === w || (i === wanted.length - 1 && word !== undefined && isPluralOf(word, w))
    }),
  )
}

/** The word without its ending, so "climbing" and "climbed" meet at "climb". Short words stay whole: "king" is not "k". */
function stem(word: string): string {
  const cut = word.length < 5 || !/^[a-z]+$/.test(word) ? word : word.replace(/ies$/, 'y').replace(/(?:ing|ed|(?<!s)s)$/, '')
  return cut.length < 3 ? word : cut.replace(/([^aeiouls])\1$/, '$1').replace(/e$/, '')
}
const meaning = (text: string) => text.split(' ').filter((w) => !FILLER.has(w)).map(stem)
/** Listed phrases never change, so each is worked out once. */
const meanings = new Map<string, string[]>()
function meant(phrase: string): string[] {
  let list = meanings.get(phrase)
  if (!list) meanings.set(phrase, (list = meaning(phrase)))
  return list
}
/** Every main word of every answer. */
const allMeanings = new WeakMap<Question, Set<string>>()
function mainWords(q: Question): Set<string> {
  let set = allMeanings.get(q)
  if (!set) allMeanings.set(q, (set = new Set(answersOf(q).flatMap((a) => phrases(a.match).flatMap(meant)))))
  return set
}
/** The phrase said another way: all its main words are there, in any order and form. */
function saysTheSame(text: string): (_: string, phrase: string) => boolean {
  const said = new Set(meaning(text))
  return (_, phrase) => { const wanted = meant(phrase); return wanted.length > 0 && wanted.every((w) => said.has(w)) }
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

function longest<T extends { match: string[] }>(text: string, answers: T[], says = contains) {
  let best: { answer: T; phrase: string } | null = null
  for (const answer of answers) {
    for (const phrase of phrases(answer.match)) {
      if (phrase.length > (best?.phrase.length ?? 0) && says(text, phrase)) best = { answer, phrase }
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
  // An everyday answer is not a fact, so "no water" is as good as "water": nobody gains by reversing it.
  if (q.hook) {
    const listed = listedWords(q)
    // Most words are in no phrase at all, and then there is nothing to search for.
    const known = text.split(' ').some((w) => listed.get(w[0])?.some((x) => w === x || isPluralOf(w, x)))
    const best = (known ? longest(text, answersOf(q)) : null) ?? (meaning(text).some((w) => mainWords(q).has(w)) ? longest(text, answersOf(q), saysTheSame(text)) : null)
    return best && { kind: 'right', answer: best.answer }
  }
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

/** They used a word from our list, but we don't know what they mean. */
export const SAY_MORE = 'Say a bit more.'
/** Everyday questions only: a hint for a word that is nearly there. */
function closeTo(text: string, q: Question): Judged {
  if (!q.hook) return { kind: 'unlisted', text }
  const near = longest(text, q.near ?? [], saysTheSame(text))
  if (near) return { kind: 'close', text, hint: near.answer.hint }
  const said = meaning(text).filter((w) => w.length >= 4)
  return said.some((w) => mainWords(q).has(w)) ? { kind: 'close', text, hint: SAY_MORE } : { kind: 'unlisted', text }
}

/** How many letters may be off. Longer words get more room. */
const typos = (listed: string) => (listed.length >= 8 ? 2 : 1)

/** Listed words this one could be a typo of, closest first. Empty if it isn't a likely typo. */
function closeWords(word: string, all: Map<string, string[]>): string[] {
  const listed = all.get(word[0])
  if (!listed || word.length < 4 || listed.includes(word)) return []
  const near = listed
    .filter((w) => w.length >= 4 && Math.abs(w.length - word.length) <= typos(w))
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
  if (opts.asTyped) return closeTo(text, q)

  const listed = listedWords(q)
  const words = text.split(' ')
  const close = words.map((w) => closeWords(w, listed))

  // Sure of it: one closest word, and what they typed isn't a word of its own.
  const readAs = words.map((w, i) => (close[i].length === 1 && !realWords.has(w) ? close[i][0] : w)).join(' ')
  const fixed = readAs === text ? null : findListed(readAs, q)
  if (fixed) return fixed.kind === 'doubt' ? { kind: 'unlisted', text } : { ...fixed, readAs }

  // Not sure: ask, never guess.
  const suggestions = words.flatMap((_, i) => close[i].map((c) => words.map((w, k) => (k === i ? c : w)).join(' ')))
    .filter((s) => ['right', 'wrong'].includes(findListed(s, q)?.kind ?? ''))
  if (suggestions.length > 0) return { kind: 'ask', suggestions: [...new Set(suggestions)] }

  return closeTo(text, q)
}
