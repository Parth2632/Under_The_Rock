import { SLOGANS } from './banned'
import { DOMAINS, FEWEST, PIECES, STORIES } from './types'

/** Three lines on a small phone. */
export const LONGEST_CARD = 81
/** The cards are shuffled, so a card can't lean on another one with "he" or "this". */
/** "Asha finds her drum" is clear: the owner is named earlier on the same card. */
const OWNED = /(\b(?!The\b|An?\b|Some\b)[A-Z][\w’'-]*\b.*?\b)(?:her|his|their) (?=\w)/g
const LEANS = /\b(she|her|hers|him|his|them|they|their|theirs|this|these|those)\b|^(he|it|that|then|so|but|and|also|later|after that)\b/i

/** Two lines under the question on a small phone. */
export const LONGEST_PREMISE = 110
/** Words that say plainly that something is only claimed. */
const CLAIMED = /\b(claim(s|ed)?|rumou?rs?|theor(y|ies)|believe(s|d)?)\b/i, RUMOUR = /\b(rumou?rs?|conspiracy|theor(y|ies) (that|says|spreads))\b/i, SOFT = /\b(reportedly|allegedly|supposedly|apparently)\b/i

type Obj = Record<string, unknown>
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown, most: number): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= most
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v)
/** A page on a real site, over https, with no name or password in the link. */
export function isHttps(url: unknown): boolean {
  if (typeof url !== 'string' || !/^https:\/\//.test(url)) return false
  try {
    const { hostname, username, password } = new URL(url)
    return hostname.includes('.') && !username && !password
  } catch { return false } // URL.canParse is missing on older phones
}
const extras = (v: Obj, known: string[]) => Object.keys(v).filter((k) => !known.includes(k))

/** What is wrong with one story, in plain words. Empty when nothing is. */
export function validateStory(v: unknown, where = 'story'): string[] {
  if (!isObject(v)) return [`${where} is not a story`]
  const found: string[] = [], say = (what: string) => found.push(`${where}: ${what}`)
  const unknown = extras(v, ['id', 'age', 'question', 'about', 'sources', 'steps', 'chapter', 'unproven', 'premise', 'domain', 'careful', 'important'])
  if (unknown.length) say(`unknown field ${unknown.join(', ')}`)
  if (!isText(v.id, 60) || !/^[\w-]+$/.test(v.id)) say('needs an id')
  if (v.premise !== undefined && !isText(v.premise, v.unproven ? 80 : LONGEST_PREMISE)) say(`premise is empty or longer than ${v.unproven ? 80 : LONGEST_PREMISE} letters`)
  if (v.careful !== undefined && v.careful !== true) say('careful can only be true')
  if (v.important !== undefined && v.important !== true) say('important can only be true')
  if (v.domain !== undefined && !(DOMAINS as readonly unknown[]).includes(v.domain)) say('domain is not one of ours')
  if (v.unproven !== undefined && v.unproven !== true) say('unproven can only be true')
  if (v.chapter !== undefined && !(Number.isInteger(v.chapter) && (v.chapter as number) > 1 && (v.chapter as number) < 100)) say('chapter must be 2 or more')
  for (const [key, most] of [['age', 24], ['question', 90], ['about', 60]] as const) if (!isText(v[key], most)) say(`${key} is missing or longer than ${most} letters`)
  const sources = Array.isArray(v.sources) ? v.sources : []
  if (!sources.length || !sources.every((s) => isObject(s) && isText(s.title, 80) && isHttps(s.url) && !extras(s, ['title', 'url']).length)) say('needs a source with a name and an https link')
  const steps = Array.isArray(v.steps) ? v.steps : []
  if (steps.length !== PIECES) say(`needs ${PIECES} steps`)
  const read: unknown[] = [v.question, v.about, v.premise, ...sources.map((s) => (isObject(s) ? s.title : ''))]
  const seen = new Set<string>()
  steps.forEach((s: unknown, i) => {
    const n = `step ${i + 1}`
    if (!isObject(s)) return say(`${n} is not a step`)
    const odd = extras(s, ['card', 'link', 'when', 'note', 'quote', 'from'])
    if (odd.length) say(`${n} has an unknown field ${odd.join(', ')}`)
    if (!isText(s.card, LONGEST_CARD)) say(`${n} card is missing or longer than ${LONGEST_CARD} letters`)
    else {
      if (LEANS.test(s.card.replace(OWNED, '$1the '))) say(`${n} is not clear alone: "${s.card}"`)
      const same = s.card.toLowerCase().trim()
      if (seen.has(same)) say(`${n} is the same as another card`)
      seen.add(same)
    }
    if (!isText(s.when, 60) || !isText(s.note, 180)) say(`${n} needs a time and a short note`)
    if (typeof s.link !== 'string' || s.link.length > 20 || (i === 0) !== (s.link === '')) say(`${n} has a wrong link word`)
    if (s.quote !== undefined && !isText(s.quote, 600)) say(`${n} has a bad quote`)
    if (s.from !== undefined && !(Number.isInteger(s.from) && sources[s.from as number])) say(`${n} quote points at a source that isn't there`)
    read.push(s.card, s.when, s.note, s.link)
  })
  // "Reportedly" is too soft: readers still take it as true. So a rumour is called one, in the question and on a card.
  const cards = steps.filter(isObject).map((s) => String(s.card)), lines = [String(v.question), ...cards]
  if (v.unproven && !(CLAIMED.test(String(v.question)) && cards.some((c) => CLAIMED.test(c)))) say('is not proved, so the question and at least one card must say "people claim", "rumour" or "theory"')
  if (v.unproven && lines.some((l) => SOFT.test(l))) say('uses a soft word like "reportedly". Say "people claim", "rumour" or "theory"')
  if (!v.unproven && lines.some((l) => RUMOUR.test(l))) say('tells a rumour or theory, so it must be marked as unproven')
  const named = read.find((line) => typeof line === 'string' && SLOGANS.test(line))
  if (named) say(`holds a political slogan, symbol or honour: "${named as string}"`)
  return found
}

/** Everything wrong with a day file. The game refuses a day with any problem, and shows the backup instead. */
export function validateDay(v: unknown): string[] {
  if (!isObject(v)) return ['not a day']
  const stories = Array.isArray(v.stories) ? v.stories : [], found: string[] = []
  if (!isDate(v.date)) found.push('date is not a real date')
  if (extras(v, ['date', 'stories']).length) found.push('unknown field in the day')
  if (stories.length < FEWEST || stories.length > STORIES) found.push(`needs ${FEWEST} to ${STORIES} stories`)
  stories.forEach((s, i) => found.push(...validateStory(s, `story ${i + 1}`)))
  // A story in which people were hurt never stands beside a joke, so it opens the day and important news follows it.
  const has = (s: unknown, key: string) => isObject(s) && s[key] === true
  if (stories.some((s, i) => has(s, 'careful') && (i > 0 || !has(stories[1], 'important')))) found.push('a careful story must come first, with important news after it')
  if (new Set(stories.map((s) => (isObject(s) ? s.id : s))).size !== stories.length) found.push('two stories have the same id')
  return found
}
