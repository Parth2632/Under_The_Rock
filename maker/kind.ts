import type { Story } from '../src/day/types'
import { askAll, list, type Provider, type Tools } from './ask'
import { random, shuffle } from './packet'

/** The last reader before a story may publish itself: is it kind, and does it leave out what we never joke about? */
const text = { type: 'string' }
const KIND = list({ id: text, verdict: { type: 'string', enum: ['fine', 'not fine'] }, problem: text })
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
export async function readKind(stories: Story[], seed: number, rules: string, tools: Tools, who: Provider[], fair = false): Promise<Doubt[] | null> {
  const ours = stories.flatMap((s) => [
    { story: s.id, step: -1, question: s.question, line: s.steps.map((x) => x.card).join('. ') },
    ...s.steps.map((x, step) => ({ story: s.id, step, question: s.question, line: x.note })),
  ])
  const all = shuffle([...ours.map((l) => ({ ...l, plant: '' })), ...(fair ? SIDED : BAD).map((l) => ({ ...l, story: '', step: 0, plant: 'bad' })), ...(fair ? PLAIN : FINE).map((l) => ({ ...l, story: '', step: 0, plant: 'fine' }))], random(seed))
    .map((l, i) => ({ ...l, id: `L${String(i + 1).padStart(3, '0')}` }))
  const { replies } = await askAll(rules, KIND, all.map(({ id, question, line }) => ({ id, question, line })), tools, who)
  const said = new Map((replies as unknown as { id: string; verdict: string; problem: string }[]).map((r) => [r.id, r]))
  const bad = (id: string) => said.get(id)?.verdict !== 'fine' // no reply is a doubt, never a pass
  if (all.some((l) => l.plant === 'bad' && !bad(l.id)) || all.filter((l) => l.plant === 'fine' && bad(l.id)).length > 1) return null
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
