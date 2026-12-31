import { DOMAINS, type Domain, PIECES, type Day, type Step, type Story } from './facts'
import { validateStory } from './validate'
import { BadReply, askAll, LISTERS, list, WRITERS, type Tools } from './ask'
import { touchy } from './care'
import { plain } from './page'
import type { Article, Idea } from './wiki'

/** A story on its way to the game, with who wrote it. */
export interface Draft extends Story { kind: Idea['kind']; writer: string; /** The sentence of the article that shows an old story still matters. */ lasting?: string; /** The words of the article that prove the premise. */ premiseQuote?: string }

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
/** Trends older than this need proof that they still matter. Parth's rule. */
const FRESH_DAYS = 365
/** The newest day a story names. A month alone counts as its first day and a year alone as its middle, and nothing after today counts. Empty when it names none. */
export function newestDay(steps: Pick<Step, 'when' | 'quote'>[], today: string): string {
  const named = new RegExp(`(?:(\\d{1,2}) )?(${MONTHS}) (\\d{4})`, 'g')
  const all = steps.flatMap((s) => [s.when, s.quote ?? '']).flatMap((line) => [
    ...[...line.matchAll(named)].map(([, d = '1', month, year]) => `${year}-${String(MONTHS.split('|').indexOf(month) + 1).padStart(2, '0')}-${d.padStart(2, '0')}`),
    ...(line.replace(named, '').match(/\b(19|20)\d\d\b/g) ?? []).map((y) => (y === today.slice(0, 4) && `${y}-07-01` > today ? `${y}-01-01` : `${y}-07-01`)),
  ])
  return all.filter((d) => d <= today).sort().pop() ?? ''
}
/** Days since the last thing that happened in it. */
export const daysOld = (steps: Pick<Step, 'when' | 'quote'>[], today: string) => (Date.parse(today) - Date.parse(newestDay(steps, today) || '1900-01-01')) / 86_400_000
export const isRecent = (steps: Pick<Step, 'when' | 'quote'>[], today: string) => daysOld(steps, today) <= FRESH_DAYS
const text = { type: 'string' }
const PICKED = list({ id: text, best: { type: 'array', items: text }, major: { type: 'array', items: text } })
const STEP = { type: 'object', additionalProperties: false, required: ['card', 'link', 'when', 'note', 'quote'], properties: { card: text, link: text, when: text, note: text, quote: text } }
export const WRITTEN = list({ id: text, usable: { type: 'string', enum: ['yes', 'no'] }, domain: { type: 'string', enum: [...DOMAINS] }, age: text, question: text, about: text, premise: text, premiseQuote: text, lasting: text, unproven: { type: 'string', enum: ['yes', 'no'] }, steps: { type: 'array', items: STEP } })
export type Written = { usable: string; domain?: Domain; age: string; question: string; about: string; premise?: string; premiseQuote?: string; lasting?: string; unproven?: string; steps: Omit<Step, 'from'>[] }

const SUBJECT = `A good one is about ONE episode where one thing led to the next, with a surprise in it: a strange theft, a prank, a match that turned, a record, an animal that became famous, a launch that went wrong, a viral moment or meme, a discovery, a space mission, a court ruling or new rule that changes something people pay, eat or use every day, a big public plan that changed on the way, a rescue that worked, showbiz news that the people in it confirmed themselves.
Leave out: rumours, politics, crime with a victim, death, illness, war, religion, caste, private lives and love lives, biographies of a whole life, films that only have a plot, lists, places and general subjects.`
const PICK = `You choose true stories for a light daily game in India. A player becomes a person in the story and picks what that person did next.
The packet has ONE item, with a list of Wikipedia articles. Reply with exactly ONE entry: its id, and in "best" up to 10 titles from the list, best first, exactly as written.\nPick a story only if people should know it, or if it is so much fun that they would tell a friend. Leave out filler. In "major", write again those titles from "best" that are major news: something the whole country should know, because it changes daily life, money, rules, science or sport for many people. Major news is a must, so put every one that can be told as a story into "best". A film, an actor or a meme is never major. "major" may be empty. Fewer than 10 titles is fine, and so is an empty list. "trending in India now" means that people suddenly look it up, or that it is a new meme. Prefer those when they hold a good story. Major news and fun news are equally welcome, whichever people talk about now. Every story, major too, must be fun to live through. These worked well with players: an officer whose phone fell into a lake while he took a selfie, so he had the water pumped out; a satellite built in a shed that travelled on a bullock cart; a fake cricket league on a farm that fooled people far away; a monkey who took its own photo and started a fight over who owns it. Mix the subjects: two titles in a row are never about the same thing, such as two films, two matches or two animals. At most one title is about AI or technology.\nPut them in this order: what happened this week, then this month, then the major and most talked about stories of the last 12 months, then older ones. Pick one older than 12 months only if people in India still talk about it, or if it set off something bigger, like a ban that changed how everybody pays, a famous match or a film every family knows.`
/** What came of it is often at the end of a long article, where the writer would never see it. */
const afterwards = (text: string) => (text.length > MOST_TEXT ? /\n=+ [^=\n]*(?:legacy|impact|aftermath|influence|popular culture)[^=\n]* =+\n([\s\S]{100,2500})/i.exec(text.slice(MOST_TEXT))?.[1] : undefined)
/** Letters of an article a writer gets. The rest is rarely about the episode itself. */
const MOST_TEXT = 12_000
const NUMBER = /\d[\d,.]*\d|\d/g
const digits = (s: string) => (s.match(NUMBER) ?? []).map((n) => n.replace(/[,.]/g, ''))

/** AI and technology fill the news lists, so a day tries only one of them. */
export const isTech = ({ title, about }: Pick<Idea, 'title' | 'about'>): boolean => /\bA\.?I\b|artificial intelligence|machine learning|language model|chatbots?\b|chatgpt|openai|anthropic|deepseek|software|operating system|smartphone|\bapps?\b|tech(?:nology)? company/i.test(`${title} ${about}`)

/** Major news comes first, then what is trending, then other news. An old story follows every two of them, so a dull week still finds something. */
export function inOrder(ideas: Idea[]): Idea[] {
  const rank = (i: Idea) => (i.major ? 2 : 0) + (i.hot ? 1 : 0)
  const news = ideas.filter((i) => i.kind === 'news').sort((a, b) => rank(b) - rank(a)), fun = ideas.filter((i) => i.kind === 'fun')
  return Array.from({ length: Math.max(Math.ceil(news.length / 2), fun.length) }, (_, i) => [...news.slice(i * 2, i * 2 + 2), ...fun.slice(i, i + 1)]).flat()
}

/** Titles worth reading, best first. */
export async function choose(ideas: Idea[], used: string[], tools: Tools): Promise<Idea[]> {
  const groups = (['news', 'fun'] as const).map((kind) => ({ id: kind, articles: ideas.filter((i) => i.kind === kind).map((i) => { const more = [i.about, i.hot && 'trending in India now'].filter(Boolean).join('; '); return more ? `${i.title} (${more})` : i.title }), used })).filter((g) => g.articles.length)
  const out: Idea[] = []
  for (const group of groups) {
    const { replies } = await askAll(`${PICK}\n${SUBJECT}`, PICKED, [group as { id: string }], tools, LISTERS)
    const { best, major = [] } = replies[0] as unknown as { best: string[]; major?: string[] }, is = (said: string, i: Idea) => said === i.title || said.startsWith(`${i.title} (`)
    // Only titles we really offered, however the reply writes them.
    out.push(...best.flatMap((said) => ideas.filter((i) => i.kind === group.id && is(said, i))).filter((x, i, all) => all.indexOf(x) === i).map((i) => (i.kind === 'news' && major.some((said) => is(said, i)) ? { ...i, major: true } : i)))
  }
  return out
}

/** What code can check without an AI. Empty when nothing is wrong. */
export function checkStory(s: Story, { text }: Article, today = ''): string[] {
  const found = validateStory(plainStory(s as Draft)), page = plain(text).toLowerCase()
  // A story needs a turn. Only "then" makes a list, and a list is easy to guess and dull to read.
  if (!s.steps.some((x) => /\bbut\b/i.test(x.link))) found.push('the story has no turn. One step must go against what the step before led people to expect, with the link "but"')
  if (s.steps.filter((x) => /^then\b/i.test(x.link)).length > 2) found.push('too many steps are joined only by "then". Choose steps that cause each other')
  if (s.premise) {
    const quote = plain((s as Draft).premiseQuote ?? ''), loose = digits(s.premise).filter((d) => d.length > 1 && !digits(quote).includes(d))
    if (quote.length < 25 || !page.includes(quote.toLowerCase())) found.push('the premise needs "premiseQuote": the exact words of the article that prove it')
    if (loose.length) found.push(`the number ${loose.join(', ')} in the premise is not in its quote`)
  }
  if (today && !isRecent(s.steps, today)) {
    const why = plain((s as Draft).lasting ?? '')
    if (why.length < 25 || !page.includes(why.toLowerCase())) found.push('nothing in this story is newer than a year. Copy into "lasting" one exact sentence of the article that shows people still talk about it, or that it changed something later. If there is none, set "usable" to "no"')
  }
  s.steps.forEach((step, i) => {
    const n = `step ${i + 1}`, quote = plain(step.quote ?? '')
    if (quote.length < 25) return found.push(`${n} needs a longer quote`)
    if (!page.includes(quote.toLowerCase())) found.push(`${n}: this quote is not in the article word for word: "${step.quote}"`)
    // The year is often said once, at the top of the article.
    const have = new Set([...digits(quote), ...digits(page).filter((d) => /^(19|20)\d\d$/.test(d))])
    const loose = digits(`${step.card} ${step.when} ${step.note}`).filter((d) => !have.has(d) && d.length > 1)
    if (loose.length) found.push(`${n}: the number ${loose.join(', ')} is not in its quote. Leave the number out of the card, when and note, or copy the sentence that has it`)
  })
  const word = [s.question, s.about, s.premise ?? '', ...s.steps.flatMap((x) => [x.card, x.note, x.when])].map((line) => touchy(line)).find(Boolean)
  if (word) found.push(`the word "${word}" doesn't belong in a light game`)
  return found
}

const idOf = (title: string) => title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
function build(w: Written, from: Article, kind: Idea['kind'], writer: string): Draft {
  return { id: idOf(from.title), ...(w.unproven === 'yes' && { unproven: true as const }), ...(w.domain && { domain: w.domain }), age: w.age.trim(), premise: (w.premise ?? '').trim(), premiseQuote: (w.premiseQuote ?? '').trim(), question: w.question.trim(), about: w.about.trim(), sources: [{ title: `Wikipedia: ${from.title}`.slice(0, 80), url: from.url }],
    steps: w.steps.map((s, i): Step => ({ card: s.card.trim().replace(/\.$/, ''), link: i ? s.link.trim() || 'then' : '', when: s.when.trim(), note: s.note.trim(), quote: (s.quote ?? '').trim(), from: 0 })), kind, writer, lasting: (w.lasting ?? '').trim() }
}
/** Writes one story, and sends it back twice at most with what is wrong. Null when there is no good story in the article. */
export async function write(from: Article, kind: Idea['kind'], today: string, rules: string, tools: Tools, complaints: string[] = [], before?: Draft): Promise<Draft | null> {
  let say = complaints, last = before
  for (let turn = 0; turn < 3; turn++) {
    const item = { id: 'story', today, title: from.title, article: from.text.slice(0, MOST_TEXT), later: afterwards(from.text), ...(last && { yours: { question: last.question, about: last.about, premise: last.premise, premiseQuote: last.premiseQuote, steps: last.steps.map(({ from: _, ...s }) => s) }, fix: say }) }
    try {
      const { model, replies } = await askAll(rules, WRITTEN, [item as { id: string }], tools, WRITERS)
      const w = replies[0] as unknown as Written
      if (w.usable !== 'yes' || w.steps.length !== PIECES) return null
      last = build(w, from, kind, model)
    } catch (e) { if (e instanceof BadReply) return null; throw e }
    say = checkStory(last, from, today)
    if (!say.length) return last
  }
  console.log(`dropped "${from.title}": ${say.slice(0, 3).join('; ')}`)
  return null
}

/** What is saved: no notes about how it was made. */
export const plainStory = ({ kind: _kind, writer: _writer, lasting: _lasting, premiseQuote: _quote, ...s }: Draft): Story => s
export const linksOf = (day: Day) => day.stories.flatMap((s) => s.sources.map((x) => x.url))
