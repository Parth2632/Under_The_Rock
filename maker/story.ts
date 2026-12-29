import { PIECES, type Day, type Step, type Story } from '../src/day/types'
import { validateStory } from '../src/day/validateDay'
import { BadReply, askAll, LISTERS, list, WRITERS, type Tools } from './ask'
import { touchy } from './care'
import { plain } from './page'
import type { Article, Idea } from './wiki'

/** A story on its way to the game, with who wrote it and what the testers said. */
export interface Draft extends Story { kind: Idea['kind']; writer: string; /** How many of 24 cards the blind testers put right. */ easy?: number; /** How many of the four testers would tell a friend. */ tell?: number }

const text = { type: 'string' }
const PICKED = list({ id: text, best: { type: 'array', items: text } })
const STEP = { type: 'object', additionalProperties: false, required: ['card', 'link', 'when', 'note', 'quote'], properties: { card: text, link: text, when: text, note: text, quote: text } }
export const WRITTEN = list({ id: text, usable: { type: 'string', enum: ['yes', 'no'] }, age: text, question: text, about: text, steps: { type: 'array', items: STEP } })
export type Written = { usable: string; age: string; question: string; about: string; steps: Omit<Step, 'from'>[] }

const SUBJECT = {
  light: `A good one is about ONE episode where one thing led to the next, with a surprise in it: a strange theft, a prank, a match that turned, a record, an animal that became famous, a launch that went wrong, a viral moment.
Leave out: politics, crime with a victim, death, illness, war, religion, caste, private lives and love lives, biographies of a whole life, films that only have a plot, lists, places and general subjects.`,
  big: `These are about laws, courts and public rules. A good one changed something that many ordinary people in India feel: money, food, phones, roads, exams, work, voting, privacy. It has a real back and forth: a plan, a setback, a new plan, a decision. The newest come first when two are equally good.
Leave out: anything about religion, caste, a community, gender identity, a border, a protest, crime, death or illness, anything about one politician, party or accused person, and anything that can't be told fairly to people who disagree about it.`,
}
const PICK = `You choose true stories for a light daily game in India. A player gets six events of one story, shuffled, and puts them in order.
The packet has ONE item, with a list of Wikipedia articles. Reply with exactly ONE entry: its id, and in "best" up to 10 titles from the list, best first, exactly as written.`
/** Letters of an article a writer gets. The rest is rarely about the episode itself. */
const MOST_TEXT = 12_000
const NUMBER = /\d[\d,.]*\d|\d/g
const digits = (s: string) => (s.match(NUMBER) ?? []).map((n) => n.replace(/[,.]/g, ''))

/** Titles worth reading, best first. */
export async function choose(ideas: Idea[], used: string[], tools: Tools): Promise<Idea[]> {
  const groups = (['news', 'big', 'fun'] as const).map((kind) => ({ id: kind, articles: ideas.filter((i) => i.kind === kind).map((i) => (i.about ? `${i.title} (${i.about})` : i.title)), used })).filter((g) => g.articles.length)
  const out: Idea[] = []
  for (const group of groups) {
    const { replies } = await askAll(`${PICK}\n${SUBJECT[group.id === 'big' ? 'big' : 'light']}`, PICKED, [group as { id: string }], tools, LISTERS)
    const best = (replies[0] as unknown as { best: string[] }).best
    // Only titles we really offered, however the reply writes them.
    out.push(...best.flatMap((said) => ideas.filter((i) => i.kind === group.id && (said === i.title || said.startsWith(`${i.title} (`)))).filter((x, i, all) => all.indexOf(x) === i))
  }
  return out
}

/** What code can check without an AI. Empty when nothing is wrong. */
export function checkStory(s: Story, { text }: Article): string[] {
  const found = validateStory(plainStory(s as Draft)), page = plain(text).toLowerCase()
  // A story needs a turn. Only "then" makes a list, and a list is easy to guess and dull to read.
  if (!s.steps.some((x) => /\bbut\b/i.test(x.link))) found.push('the story has no turn. One step must go against what the step before led people to expect, with the link "but"')
  if (s.steps.filter((x) => /^then\b/i.test(x.link)).length > 2) found.push('too many steps are joined only by "then". Choose steps that cause each other')
  s.steps.forEach((step, i) => {
    const n = `step ${i + 1}`, quote = plain(step.quote ?? '')
    if (quote.length < 25) return found.push(`${n} needs a longer quote`)
    if (!page.includes(quote.toLowerCase())) found.push(`${n}: this quote is not in the article word for word: "${step.quote}"`)
    // The year is often said once, at the top of the article.
    const have = new Set([...digits(quote), ...digits(page).filter((d) => /^(19|20)\d\d$/.test(d))])
    const loose = digits(`${step.card} ${step.when} ${step.note}`).filter((d) => !have.has(d) && d.length > 1)
    if (loose.length) found.push(`${n}: the number ${loose.join(', ')} is not in its quote. Leave the number out of the card, when and note, or copy the sentence that has it`)
  })
  const big = (s as Draft).kind === 'big', word = [s.question, s.about, ...s.steps.flatMap((x) => [x.card, x.note, x.when])].map((line) => touchy(line, big)).find(Boolean)
  if (word) found.push(`the word "${word}" doesn't belong in ${big ? 'a story that must be fair to everyone' : 'a light game'}`)
  return found
}

const idOf = (title: string) => title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
function build(w: Written, from: Article, kind: Idea['kind'], writer: string): Draft {
  return { id: idOf(from.title), age: w.age.trim(), question: w.question.trim(), about: w.about.trim(), sources: [{ title: `Wikipedia: ${from.title}`.slice(0, 80), url: from.url }],
    steps: w.steps.map((s, i): Step => ({ card: s.card.trim().replace(/\.$/, ''), link: i ? s.link.trim() || 'then' : '', when: s.when.trim(), note: s.note.trim(), quote: (s.quote ?? '').trim(), from: 0 })), kind, writer }
}

/** Writes one story, and sends it back twice at most with what is wrong. Null when there is no good story in the article. */
export async function write(from: Article, kind: Idea['kind'], today: string, rules: string, tools: Tools, complaints: string[] = [], before?: Draft): Promise<Draft | null> {
  let say = complaints, last = before
  for (let turn = 0; turn < 3; turn++) {
    const item = { id: 'story', today, title: from.title, article: from.text.slice(0, MOST_TEXT), ...(last && { yours: { question: last.question, about: last.about, steps: last.steps.map(({ from: _, ...s }) => s) }, fix: say }) }
    try {
      const { model, replies } = await askAll(rules, WRITTEN, [item as { id: string }], tools, WRITERS)
      const w = replies[0] as unknown as Written
      if (w.usable !== 'yes' || w.steps.length !== PIECES) return null
      last = build(w, from, kind, model)
    } catch (e) { if (e instanceof BadReply) return null; throw e }
    say = checkStory(last, from)
    if (!say.length) return last
  }
  console.log(`dropped "${from.title}": ${say.slice(0, 3).join('; ')}`)
  return null
}

/** What the game gets: no notes about how it was made. */
export const plainStory = ({ kind: _kind, writer: _writer, easy: _easy, tell: _tell, ...s }: Draft): Story => s
export const linksOf = (day: Day) => day.stories.flatMap((s) => s.sources.map((x) => x.url))
