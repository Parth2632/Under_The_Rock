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
  expect(faults(['exit hero'])[0]).toMatch(/hero always stays/)
})
test('the scene of a wrong choice leaves nothing behind', () => {
  const p = plan([]); p.moments[0].wrong = ['enter boy right']; p.moments[1].scene = ['enter boy right']
  expect(build(p)).toHaveProperty('story')
  p.moments[0].wrong = ['enter boy right', 'take laptop']; p.moments[2].scene = ['think hero dragon']
  expect(build(p)).toMatchObject({ wrong: [expect.stringMatching(/choice 3.*"dragon" is not a thing/)] })
})
test('a new place starts empty, apart from the hero', () => {
  expect(faults(['enter boy right', 'go home', 'enter boy right'])).toEqual([])
})

/** What happens in a scene, in short: "enter boy 20", "put dog 20", "walk boy -23". */
const story = (scene: string[]) => { const r = build(plan(scene)); if ('wrong' in r) throw new Error(r.wrong.join()); return r.story.start.scene.flatMap((b) => ('do' in b && b.do !== 'rest' && b.do !== 'sound' ? [`${b.do} ${('who' in b && b.who) || ('what' in b && b.what) || ('id' in b && b.id) || ''}${'pose' in b && b.pose ? ` ${b.pose}` : ''}`.trim()] : [])) }
test('mistakes with only one possible meaning are put right by code, so no request is spent on them', () => {
  expect(story(['enter dog middle'])).toEqual(story(['put dog middle'])) // a dog is a thing
  expect(story(['put boy right'])).toEqual(story(['enter boy right'])) // a boy is a person
  expect(story(['enter boy right', 'enter boy middle sad'])).toEqual(story(['enter boy right', 'walk boy middle sad']))
  expect(story(['go home', 'pose boy sad'])).toEqual(story(['go home', 'enter boy right sad']))
  expect(story(['pose hero juggle', 'sound kazoo', 'exit boy', 'take dog', 'send dog left', 'put dog middle', 'put dog right', 'hop dog'])).toEqual(story(['pose hero stand', 'put dog middle']))
  expect(story(['put dog'])).toEqual(story(['put dog right'])) // a free place is found for it
  const listed = plan([]); listed.start.things = ['laptop', 'dog']; const made = build(listed); if ('wrong' in made) throw new Error(made.wrong.join())
  expect(new Set(made.story.start.snap.things!.map((t) => t.x)).size).toBe(2)
  const p = plan([]); p.moments[0].cards = ['street: student sell', 'home: dog']; expect(build(p)).toHaveProperty('story')
})
test('two answers with the same picture, or a full story told with the same few pictures, go back', () => {
  const p = plan([]); p.moments[1].cards = ['court: lawyer talk', 'court:  lawyer talk']; p.told = Array.from({ length: 6 }, () => ({ text: 't', pic: 'home: dog' }))
  expect(build(p)).toMatchObject({ wrong: [expect.stringMatching(/choice 2: both answer pictures/), expect.stringMatching(/told: most of the pictures/)] })
})
