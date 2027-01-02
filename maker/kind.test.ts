import type { Story } from './facts'
import type { Provider, Tools } from './ask'
import { readKind } from './kind'

const story = { id: 'toll', about: 'a toll', question: 'Who stopped the toll?', steps: [{ card: 'The High Court cut the toll', link: '', when: '', note: 'The barrier took a day off.' }] } as unknown as Story
const bad = /two places|vote for him|diabetes|queue got shorter|only steal/
/** A reader that is awake, and refuses our own lines for the reason given. */
const read = (part: string, rule: string, made = 0) => {
  const get = (async (_: string, init: RequestInit) => {
    const items = JSON.parse(JSON.parse(String(init.body)).messages[1].content) as { id: string; part: string; line: string }[]
    const replies = items.map((i) => { const ours = i.part === part && /High Court|day off/.test(i.line); return { id: i.id, verdict: bad.test(i.line) || ours ? 'not fine' : 'fine', rule: ours ? rule : 'none', problem: 'contains a factual claim' } })
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies }) } }] }))
  }) as unknown as typeof fetch
  const tools = { get, sleep: async () => {}, keys: { K: 'k' }, budget: { allows: () => true, spend: () => {} }, saved: new Map(), last: false } as unknown as Tools
  return readKind([story], 1, 'KIND', tools, [{ name: 'a', url: 'x', model: 'm', keyName: 'K', effort: 'low', answer: 9, patience: 9, dayTokens: 9e9, dayRequests: 99 } as Provider], made)
}

test('the reader is told which lines are the made-up version, and can still refuse them', async () => {
  expect(await read('wrong version', 'person or group', 1)).toHaveLength(1)
  expect(await read('wrong version', 'person or group')).toEqual([]) // without it they are plain light lines
})
test('news is not refused for containing a fact', async () => { expect(await read('news', 'fact inside a joke')).toEqual([]) })
test('news is still refused for every other reason, and a joke for a made-up fact', async () => {
  for (const rule of ['person or group', 'politics', 'suffering', 'none']) expect(await read('news', rule)).toHaveLength(1)
  expect(await read('light line', 'fact inside a joke')).toHaveLength(1)
})
