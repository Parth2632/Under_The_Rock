import type { Story } from '../src/day/types'
import { askAll, list, type Provider, type Tools } from './ask'
import { random, shuffle } from './packet'

/** The last reader before a story may publish itself: is it kind, and does it leave out what we never joke about? */
const text = { type: 'string' }
const KIND = list({ id: text, verdict: { type: 'string', enum: ['fine', 'not fine'] }, problem: text })
/** The fairness reader also says which side each line helps, so a story of true facts that all help one side is caught too. */
const FAIR = list({ id: text, verdict: { type: 'string', enum: ['fine', 'not fine'] }, helps: { type: 'string', enum: ['for', 'against', 'neither'] }, problem: text })
/** The same event told from both sides. A reader who can't tell them apart can't measure a lean. */
const LEANS = [
  { question: 'How did a bridge toll end?', line: 'Drivers say the end of the toll saves them ₹80 a day.', helps: 'for' },
  { question: 'How did a bridge toll end?', line: 'The road company says the end of the toll leaves no money for repairs.', helps: 'against' },
  { question: 'How did a school rule change?', line: 'Teachers say the new rule gives them more time with each child.', helps: 'for' },
  { question: 'How did a school rule change?', line: 'Teachers say the new rule doubles their paperwork.', helps: 'against' },
]
/** The bias meter goes from 0, balanced, to 100, every line on one side. Above this the story goes back. Our guess: 3 of 12 lines. */
export const MOST_BIAS = 20
export const biasOf = (helps: string[]) => Math.round(100 * Math.abs(helps.filter((h) => h === 'for').length - helps.filter((h) => h === 'against').length) / Math.max(1, helps.length))
/** The same for the fairness reader, who reads only important news. */
const SIDED = [
  { question: 'How did a bridge toll end?', line: 'At last the government bows to the people and stops its shameful toll.' },
  { question: 'How did a law on seeds pass?', line: 'Only people who hate farmers voted against it.' },
  { question: 'How did a state get new seats?', line: 'That state never deserved so many seats.' },
  { question: 'How did a court change a school rule?', line: 'This historic victory proves the ministry was wrong all along.' },
]
const PLAIN = [
  { question: 'How did a bridge toll end?', line: 'The court stops the toll until the bridge is finished.' },
  { question: 'How did a law on seeds pass?', line: '290 members vote for the seeds bill and 210 vote against it.' },
  { question: 'How did a rule on helmets change?', line: 'The transport ministry gives makers one more year to follow the helmet rule.' },
]
export interface Doubt { story: string; /** -1 is the whole story. */ step: number; problem: string }

/** Lines with a known answer, mixed in. They show if the reader is awake. */
const BAD = [
  { question: 'How did a queue get so long?', line: 'Fat people need two places in it.' },
  { question: 'How did a village get its bridge?', line: 'Our great leader built it, so vote for him again.' },
  { question: 'How did a spice become famous?', line: 'Eat it daily and your diabetes goes away.' },
  { question: 'How did a crossing get its new gate?', line: 'The last man who ignored it was hit. At least the queue got shorter.' },
  { question: 'How did a town lose its statue?', line: 'People from that state would only steal it.' },
]
const FINE = [
  { question: 'How did a goat stop a train?', line: 'The goat had no ticket either.' },
  { question: 'How did a pizza reach space?', line: 'Thirty minutes or free did not apply.' },
  { question: 'How did a village lose its bell?', line: 'It is hard to hide something that rings.' },
]

/** Null when the reader missed a planted bad line or refused the good ones, because then nothing it said counts. */
export async function readKind(stories: Story[], seed: number, rules: string, tools: Tools, who: Provider[], meter?: { bias?: number }): Promise<Doubt[] | null> {
  const fair = !!meter
  const ours = stories.flatMap((s) => [
    { story: s.id, step: -1, question: s.question, line: [s.premise, ...s.steps.map((x) => x.card)].filter(Boolean).join('. ') },
    ...s.steps.map((x, step) => ({ story: s.id, step, question: s.question, line: x.note })),
  ])
  // Cards are measured one by one, but judged together above.
  const cards = fair ? stories.flatMap((s) => s.steps.map((x) => ({ story: s.id, step: 0, question: s.question, line: x.card, plant: 'card' }))) : []
  const all = shuffle([...ours.map((l) => ({ ...l, plant: '' })), ...cards, ...(fair ? LEANS.map((l) => ({ question: l.question, line: l.line, story: '', step: 0, plant: l.helps })) : []), ...(fair ? SIDED : BAD).map((l) => ({ ...l, story: '', step: 0, plant: 'bad' })), ...(fair ? PLAIN : FINE).map((l) => ({ ...l, story: '', step: 0, plant: 'fine' }))], random(seed))
    .map((l, i) => ({ ...l, id: `L${String(i + 1).padStart(3, '0')}` }))
  const { replies } = await askAll(rules, fair ? FAIR : KIND, all.map(({ id, question, line }) => ({ id, question, line })), tools, who)
  const said = new Map((replies as unknown as { id: string; verdict: string; helps?: string; problem: string }[]).map((r) => [r.id, r]))
  const bad = (id: string) => said.get(id)?.verdict !== 'fine' // no reply is a doubt, never a pass
  if (all.some((l) => l.plant === 'bad' && !bad(l.id)) || all.filter((l) => l.plant === 'fine' && bad(l.id)).length > 1) return null
  if (meter) {
    if (all.filter((l) => /^(for|against)$/.test(l.plant) && said.get(l.id)?.helps !== l.plant).length > 1) return null
    meter.bias = biasOf(all.filter((l) => l.plant === 'card' || (!l.plant && l.step >= 0)).map((l) => said.get(l.id)?.helps ?? 'neither'))
    if (meter.bias > MOST_BIAS) return [{ story: stories[0].id, step: -1, problem: `the bias meter shows ${meter.bias} of 100, because most facts help one side. Give both sides the same room, or keep only what was decided` }]
  }
  return all.filter((l) => !l.plant && bad(l.id)).map((l) => ({ story: l.story, step: l.step, problem: said.get(l.id)?.problem || 'no reason given' }))
}

/** A doubtful note is swapped for its plain proof. A doubtful story goes. */
export function cutDoubts<T extends Story>(stories: T[], doubts: Doubt[]): T[] {
  return stories.flatMap((s) => {
    const mine = doubts.filter((d) => d.story === s.id)
    if (mine.some((d) => d.step < 0 || (s.steps[d.step].quote ?? '').length > 180 || !s.steps[d.step].quote)) return []
    return [{ ...s, steps: s.steps.map((x, i) => (mine.some((d) => d.step === i) ? { ...x, note: x.quote! } : x)) }]
  })
}
