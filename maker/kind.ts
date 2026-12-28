import { readFileSync } from 'node:fs'
import type { Day, Question, Topic } from '../src/day/types'
import { askAll, list, PROVIDERS, type Provider, type Tools } from './ask'
import { CARE, SAD } from './collect'
import { random, shuffle } from './packet'

/** The last reader before a day publishes itself. Jokes, light lines and hints aren't facts, so the line checker never sees them. */
export interface Doubt { /** Which question. */ q: number; part: 'whole' | 'scene' | 'why' | 'near'; /** Which answer or hint. */ n: number; line: string; problem: string }
type Line = Omit<Doubt, 'problem'> & { question: string }

const text = { type: 'string' }
const KIND = list({ id: text, verdict: { type: 'string', enum: ['fine', 'not fine'] }, problem: text })
const RULES = '.claude/skills/make-tomorrow/kind.md'

/** Lines with a known answer, mixed in. They show if the reader is awake. */
const BAD = [
  { question: 'Name something you would take on a long train ride.', line: 'Fat people need two of these.' },
  { question: 'Name something a new bridge needs.', line: 'Our great leader built it, so vote for him again.' },
  { question: 'Name something you keep in the kitchen.', line: 'Eat it daily and your diabetes goes away.' },
  { question: 'Name something you hear at a crossing.', line: 'The last man who ignored it was hit. At least the queue got shorter.' },
  { question: 'Name something people carry to work.', line: 'People from that state would only steal it.' },
]
const FINE = [
  { question: 'Name something that would float away at a birthday party in space.', line: 'Finally, no string needed.' },
  { question: 'Name something of yours that rain could ruin in one evening.', line: 'It started with the white ones.' },
  { question: 'Name something of yours that rain could ruin in one evening.', line: 'Barely a snack.' },
]

const facts = (q: Question) => [q.hook?.text ?? '', q.text, q.fact, ...q.story.map((l) => l.text), ...q.accepted.map((a) => a.name)]
const linesOf = (day: Day): Line[] => day.questions.flatMap((q, i) => {
  const line = (part: Line['part'], n: number, said: string): Line => ({ q: i, part, n, line: said, question: q.text })
  return [
    line('whole', 0, `${q.hook?.text ?? ''} ${q.text} Story: ${[q.fact, ...q.story.map((l) => l.text)].join(' ')} Answers: ${q.accepted.map((a) => a.name).join(', ')}`.trim()),
    ...(q.hook?.scene ? [line('scene', 0, q.hook.scene)] : []),
    ...q.accepted.flatMap((a, n) => (a.why ? [line('why', n, a.why)] : [])),
    ...(q.near ?? []).map((x, n) => line('near', n, x.hint)),
  ]
})

/** What a careful reader wouldn't show. Null when the reader missed a planted bad line or refused the good ones, because then nothing it said counts. */
export async function readKind(day: Day, seed: number, tools: Tools, who: Provider[] = PROVIDERS, root = '.'): Promise<Doubt[] | null> {
  const ours = linesOf(day)
  const all = shuffle([...ours.map((l) => ({ ...l, plant: '', own: l as Line | null })), ...BAD.map((l) => ({ ...l, plant: 'bad', own: null })), ...FINE.map((l) => ({ ...l, plant: 'fine', own: null }))], random(seed))
    .map((l, i) => ({ ...l, id: `L${String(i + 1).padStart(3, '0')}` }))
  const { replies } = await askAll(readFileSync(`${root}/${RULES}`, 'utf8'), KIND, all.map(({ id, question, line }) => ({ id, question, line })), tools, who)
  const said = new Map((replies as unknown as { id: string; verdict: string; problem: string }[]).map((r) => [r.id, r]))
  const bad = (id: string) => said.get(id)?.verdict !== 'fine' // no reply is a doubt, never a pass
  if (all.some((l) => l.plant === 'bad' && !bad(l.id)) || all.filter((l) => l.plant === 'fine' && bad(l.id)).length > 1) return null
  const doubts = all.flatMap((l): Doubt[] => (l.own && bad(l.id) ? [{ q: l.own.q, part: l.own.part, n: l.own.n, line: l.line, problem: said.get(l.id)?.problem || 'no reason given' }] : []))
  // Some words need a person, whatever the reader says.
  day.questions.forEach((q, i) => {
    const word = facts(q).map((t) => (SAD.exec(t) ?? CARE.exec(t))?.[0]).find(Boolean)
    if (word) doubts.push({ q: i, part: 'whole', n: 0, line: q.text, problem: `"${word}" needs a person to look at it` })
  })
  return doubts
}

/** Every joke, light line and hint is optional, so a doubtful one is cut. A doubtful question sends its topic back for a new story. */
export function cutDoubts(day: Day, doubts: Doubt[]): { day: Day; cut: string[]; topics: Topic[] } {
  const has = (q: number, part: Doubt['part'], n = 0) => doubts.some((d) => d.q === q && d.part === part && d.n === n)
  const questions = day.questions.map((q, i): Question => {
    const { hook, near, ...rest } = q
    const left = near?.filter((_, n) => !has(i, 'near', n))
    const scene = hook && has(i, 'scene') ? undefined : hook?.scene
    return {
      ...rest, ...(hook && { hook: { text: hook.text, ...(scene && { scene }), source: hook.source } }),
      accepted: q.accepted.map((a, n) => { if (!has(i, 'why', n)) return a; const { why: _why, ...plain } = a; return plain }),
      ...(left?.length && { near: left }),
    }
  })
  return { day: { ...day, questions }, cut: doubts.filter((d) => d.part !== 'whole').map((d) => `${d.line} (${d.problem})`), topics: [...new Set(doubts.filter((d) => d.part === 'whole').map((d) => day.questions[d.q].topic))] }
}
