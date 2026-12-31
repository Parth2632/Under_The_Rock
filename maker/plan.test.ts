import { build, type Plan, SLOTS } from './plan'

const plan = (scene: string[], more: Partial<Plan> = {}): Plan => ({
  id: 'x', match: 'm', about: 'a', look: 'student', start: { say: 's', go: 'g', place: 'street', music: 'village', scene },
  moments: Array.from({ length: 5 }, () => ({ say: 's', ask: 'a?', choices: ['a', 'b'], real: 0, other: 'o', reply: 'r', music: 'village', cards: ['street: student', 'home: dog'], scene: [], wrong: [] })),
  end: ['a', 'b', 'c'], recall: { ask: 'a?', of: 0, line: 'l' }, told: [{ text: 't', pic: 'home: student, dog' }], sources: [], hi: {} as Plan['hi'], ...more,
})
const spots = (scene: string[]) => { const r = build(plan(scene)); if ('wrong' in r) throw new Error(r.wrong.join()); return r.story.start.scene.flatMap((b) => ('do' in b && (b.do === 'enter' || b.do === 'glide') && typeof b.x === 'number' ? [b.x] : [])) }
const faults = (scene: string[]) => { const r = build(plan(scene)); return 'wrong' in r ? r.wrong : [] }

test('nobody ever stands on somebody else, even when the writer asks for the same spot', () => {
  const at = [SLOTS.left, ...spots(['enter boy middle', 'enter girl middle', 'enter boss middle'])]
  expect(new Set(at).size).toBe(4)
  expect([...at].sort((a, b) => a - b).every((x, i, all) => !i || x - all[i - 1] >= 20)).toBe(true)
})
test('a full scene, a stranger, an unknown word and a missing person are all sent back with the line that is wrong', () => {
  expect(faults(['enter boy middle', 'enter girl right', 'enter boss far-right', 'enter office far-left', 'enter cook left'])[0]).toMatch(/enter cook left.*full/)
  expect(faults(['enter dragon left'])[0]).toMatch(/"dragon" is not a person/)
  expect(faults(['dance hero'])[0]).toMatch(/"dance" is not a move/)
  expect(faults(['exit boy'])[0]).toMatch(/not in the scene/)
  expect(faults(['exit hero'])[0]).toMatch(/hero always stays/)
})
test('the scene of a wrong choice leaves nothing behind', () => {
  const p = plan([]); p.moments[0].wrong = ['enter boy right']; p.moments[1].scene = ['enter boy right']
  expect(build(p)).toHaveProperty('story')
  p.moments[2].scene = ['enter boy left']
  expect(build(p)).toMatchObject({ wrong: [expect.stringMatching(/choice 3.*already in the scene/)] })
})
test('a new place starts empty, apart from the hero', () => {
  expect(faults(['enter boy right', 'go home', 'enter boy right'])).toEqual([])
  expect(faults(['enter boy right', 'go home', 'pose boy sad'])[0]).toMatch(/not in the scene/)
})

test('two answers with the same picture, or a full story told with the same few pictures, go back', () => {
  const p = plan([]); p.moments[1].cards = ['court: lawyer talk', 'court:  lawyer talk']; p.told = Array.from({ length: 6 }, () => ({ text: 't', pic: 'home: dog' }))
  expect(build(p)).toMatchObject({ wrong: [expect.stringMatching(/choice 2: both answer pictures/), expect.stringMatching(/told: most of the pictures/)] })
})
