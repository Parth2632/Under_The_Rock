import { HIT_STYLES, PICTURES, TOPICS, type Day, type Source } from './types'

const source = (n: number): Source => ({
  title: `Test source ${n}`,
  url: `https://site${n}.example/page`,
  quote: `Test line ${n}.`,
})

/** A valid made-up day for tests. Each call returns a fresh copy. */
export function makeDay(): Day {
  return {
    date: '2026-12-26',
    questions: TOPICS.map((topic, i) => ({
      id: `q${i + 1}`,
      topic,
      style: HIT_STYLES[i % HIT_STYLES.length],
      picture: PICTURES[i],
      text: `Test question ${i + 1}?`,
      freeHint: 'A free hint.',
      hints: ['First paid hint.', 'Second paid hint.'],
      fact: `Test fact ${i + 1}.`,
      factSource: source(3),
      story: [{ text: `Story line one of ${i + 1}.`, source: source(3) }, { text: `Story line two of ${i + 1}.`, source: source(4) }],
      accepted: [
        { name: 'Petrol', match: ['petrol'], why: 'Test reason.', proof: 'Official record', sources: [source(1)] },
      ],
      wrong: [{ match: ['fixed deposit'], why: 'Test reason.', sources: [source(2)] }],
    })),
  }
}
