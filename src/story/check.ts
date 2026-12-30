import { SOUND_NAMES } from '../sound/sound'
import { atOnce, begin, isSpot, perform, type Reach, type State } from './act'
import { LOOKS, POSES } from './people'
import { BACK_NAMES } from './pics'
import { SPELLED } from './roman'
import { readShape } from './shapes'
import { ART_NAMES } from './things'
import { FX, SONGS } from './tune'
import { DIALS, PLACES, type Beat, type StoryFile } from './types'

/* Says everything that is wrong with a story file, in plain words. Nothing is played or published unless this list is empty. */
type Rec = Record<string, unknown>
type Test = (v: unknown) => string | null
/** The longest lines that still fit on a small phone. */
const FITS = { from: 140, say: 64, ask: 30, choice: 22, line: 66, told: 180, go: 20, about: 48, match: 24, end: 46, recall: 84, recalled: 96 }
const SCENE_MS = 12000, SIDE_MS = 6500, MOMENTS = 5, TOLD = 6, NARROW: Reach = { left: 60, right: 60 }, WIDE: Reach = { left: 200, right: 200 }

const show = (v: unknown) => { const s = JSON.stringify(v) ?? 'nothing'; return s.length > 40 ? `${s.slice(0, 40)}…` : s }
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const one = (of: readonly unknown[], what: string): Test => (v) => (of.includes(v) ? null : `${show(v)} is not a ${what}`)
const num = (from: number, to: number): Test => (v) => (typeof v === 'number' && v >= from && v <= to ? null : `${show(v)} is not a number from ${from} to ${to}`)
const words = (most: number): Test => (v) => (typeof v !== 'string' || !v.trim() ? `${show(v)} is not a line of words` : v.length > most ? `${show(v)} is too long: ${v.length} letters, and ${most} fit` : null)
/** Long enough to say what happened, where, and who the player is. */
const opening: Test = (v) => words(FITS.from)(v) ?? ((v as string).length < 60 ? `${show(v)} is too short to tell the player what this story is about` : null)
const yes: Test = (v) => (typeof v === 'boolean' ? null : `${show(v)} is not true or false`)
const name: Test = (v) => (typeof v === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(v) ? null : `${show(v)} is not a short name`)
const spot: Test = (v) => (isSpot(v) ? null : `${show(v)} is not a spot`)
const maybe = (t: Test): Test => (v) => (v === undefined ? null : t(v))

const look = one(Object.keys(LOOKS), 'person we can draw'), pose = one(Object.keys(POSES), 'pose'), anyPose = one([...Object.keys(POSES), 'swim'], 'pose')
const face = one([1, -1], 'way to face'), place = one(PLACES, 'place'), side = one(['left', 'right'], 'side'), ms = num(1, SCENE_MS), mood = one(Object.keys(SONGS), 'song'), high = num(-400, 200)

export async function checkStory(v: unknown): Promise<string[]> {
  const bad: string[] = []
  const fields = (where: string, o: unknown, want: Record<string, Test>) => {
    if (!isRec(o)) { bad.push(`${where}: ${show(o)} is not what belongs here`); return }
    for (const [key, test] of Object.entries(want)) { const said = test(o[key]); if (said) bad.push(`${where}, ${key}: ${said}`) }
    for (const key of Object.keys(o)) if (!Object.hasOwn(want, key)) bad.push(`${where}: "${key}" means nothing here`)
  }
  const any: Test = () => null
  if (!isRec(v)) return ['This is not a story']
  const drawings = list(v.drawings), art = one([...ART_NAMES, ...drawings.map((d) => (isRec(d) ? d.id : null))], 'thing we can draw')
  const personAt = { id: name, look: maybe(look), pose: maybe(anyPose), face: maybe(face), x: spot, y: maybe(high) }
  const thingAt = { id: name, art, x: spot, y: maybe(high), turn: maybe(num(-8, 8)), on: maybe(yes), front: maybe(yes) }
  const ACTS: Record<string, Record<string, Test>> = {
    enter: { who: name, look: maybe(look), from: side, x: spot, ms: maybe(ms), pose: maybe(pose), face: maybe(face) },
    appear: personAt, put: thingAt,
    walk: { who: name, x: spot, ms: maybe(ms), pose: maybe(pose), face: maybe(face) },
    leave: { who: name, to: side, ms: maybe(ms) },
    pose: { who: name, pose: maybe(pose), face: maybe(face), look: maybe(look) },
    hop: { who: name, high: maybe(num(1, 20)), ms: maybe(ms) },
    take: { what: name }, switch: { what: name, on: yes },
    glide: { what: name, x: maybe(spot), y: maybe(high), ms, high: maybe(num(0, 80)), turn: maybe(num(-8, 8)), even: maybe(yes) },
    place: { to: place }, set: { dial: one(DIALS, 'dial'), to: num(0, 10), ms: maybe(ms), even: maybe(yes) },
    sound: { name: one([...FX, ...SOUND_NAMES], 'sound') }, flash: { much: num(0, 1), ms },
    splash: { x: spot, big: num(0.5, 2) }, signal: { from: name, to: name, ms, hold: num(0, 3000) }, think: { who: name, art, ms }, close: { art, taps: num(0, 5) },
    say: { line: words(FITS.line) }, rest: { ms },
  }
  /** Checks a beat, and returns how long it lasts. */
  const beat = (at: string, b: unknown, deep = 0): number => {
    if (deep > 6) { bad.push(`${at}: too many beats inside each other`); return 0 }
    const all = (x: unknown) => (Array.isArray(x) ? x.map((o) => beat(at, o, deep + 1)) : (bad.push(`${at}: ${show(x)} is not a list of beats`), []))
    if (!isRec(b)) { bad.push(`${at}: ${show(b)} is not a beat`); return 0 }
    if ('together' in b) { fields(at, b, { together: any }); return Math.max(0, ...all(b.together)) }
    const sum = (n: number[]) => n.reduce((x, y) => x + y, 0)
    if ('inTurn' in b) { fields(at, b, { inTurn: any }); return sum(all(b.inTurn)) }
    if ('times' in b) { fields(at, b, { times: num(1, 40), beats: any }); return sum(all(b.beats)) * (typeof b.times === 'number' ? b.times : 1) }
    if (typeof b.do !== 'string' || !Object.hasOwn(ACTS, b.do)) { bad.push(`${at}: ${show(b.do)} is not a move`); return 0 }
    fields(`${at}, ${b.do}`, b, { do: any, ...ACTS[b.do] })
    const walks = b.do === 'enter' || b.do === 'walk' || b.do === 'leave'
    return b.do === 'close' ? 1320 + 550 * (Number(b.taps) || 0) : (typeof b.ms === 'number' ? b.ms : walks ? 1000 : b.do === 'hop' ? 380 : 0) + (typeof b.hold === 'number' ? b.hold : 0)
  }
  const scene = (at: string, s: unknown, most = SCENE_MS) => {
    if (!Array.isArray(s) || !s.length) { bad.push(`${at}: there is no scene`); return }
    const long = s.reduce<number>((n, b) => n + beat(at, b), 0)
    if (long > most) bad.push(`${at}: the scene is too long, ${Math.round(long / 1000)} seconds`)
  }
  const snap = (at: string, s: unknown) => {
    fields(at, s, { place, dials: any, people: any, things: any })
    if (!isRec(s)) return
    if (s.dials !== undefined) fields(`${at}, dials`, s.dials, Object.fromEntries(DIALS.map((d) => [d, maybe(num(0, 10))])))
    for (const p of list(s.people)) fields(`${at}, person`, p, personAt)
    for (const t of list(s.things)) fields(`${at}, thing`, t, thingAt)
  }

  fields('story', v, { id: name, match: words(FITS.match), about: words(FITS.about), drawings: any, start: any, moments: any, end: any, recall: any, told: any, sources: any, hi: any })
  if (drawings.length > 8) bad.push('drawings: more than 8')
  for (const d of drawings) {
    fields('drawing', d, { id: name, tall: num(6, 90), shapes: any, works: maybe(one(['fire', 'waves', 'light'], 'way to work')) })
    const shapes = isRec(d) ? list(d.shapes) : []
    if (!shapes.length || shapes.length > 60) bad.push('drawing: it needs 1 to 60 shapes')
    for (const s of shapes) if (typeof s !== 'string' || !readShape(s)) bad.push(`drawing: ${show(s)} is not a shape`)
  }
  fields('start', v.start, { from: opening, say: words(FITS.say), go: words(FITS.go), music: mood, then: maybe(mood), snap: any, scene: any })
  const start = isRec(v.start) ? v.start : {}, moments = list(v.moments)
  snap('start', start.snap); scene('start', start.scene)
  if (moments.length !== MOMENTS) bad.push(`moments: there are ${moments.length}, not ${MOMENTS}`)
  moments.forEach((m, i) => {
    const at = `choice ${i + 1}`
    fields(at, m, { say: words(FITS.say), ask: words(FITS.ask), choices: any, real: one([0, 1], 'choice'), other: words(FITS.line), reply: words(FITS.line), secret: maybe(one([true], 'yes')), wrong: any, cards: any, music: mood, scene: any })
    if (!isRec(m)) return
    if (list(m.choices).length !== 2) bad.push(`${at}: it needs two choices`)
    for (const c of list(m.choices)) { const said = words(FITS.choice)(c); if (said) bad.push(`${at}, choices: ${said}`) }
    if (list(m.cards).length !== 2) bad.push(`${at}: it needs two pictures`)
    for (const c of list(m.cards)) {
      fields(`${at}, picture`, c, { back: one(BACK_NAMES, 'back'), people: any, things: any })
      if (!isRec(c)) continue
      for (const p of list(c.people)) fields(`${at}, picture`, p, { who: look, pose: anyPose, face, x: num(-40, 160), y: maybe(num(-20, 90)) })
      for (const t of list(c.things)) fields(`${at}, picture`, t, { art, x: num(-40, 160), y: num(-20, 90), on: maybe(yes) })
    }
    scene(at, m.scene)
    if (m.wrong !== undefined) scene(`${at}, wrong`, m.wrong, SIDE_MS)
  })
  if (moments.length > 1 && new Set(moments.map((m) => (isRec(m) ? m.real : null))).size === 1) bad.push('choices: what really happened is always on the same side')
  const ends = list(v.end)
  if (!ends.length || !ends.every((e, i) => Array.isArray(e) && Number.isInteger(e[0]) && !words(FITS.end)(e[1]) && (!i || (e[0] as number) > (ends[i - 1] as number[])[0]))) bad.push('end: it needs lines that go up, each short')
  else if ((ends.at(-1) as unknown[])[0] !== MOMENTS) bad.push(`end: the last line must be for ${MOMENTS}`)
  fields('recall', v.recall, { ask: words(FITS.recall), of: one([0, 1, 2, 3, 4], 'choice'), line: words(FITS.recalled) })
  const told = list(v.told)
  if (told.length !== TOLD) bad.push(`told: there are ${told.length} lines, not ${TOLD}`)
  told.forEach((t, i) => {
    fields(`told ${i + 1}`, t, { text: words(FITS.told), pic: any, x: num(-200, 200), y: maybe(num(-200, 60)) })
    if (!isRec(t)) return
    if (typeof t.text === 'string' && t.text.split('*').length % 2 === 0) bad.push(`told ${i + 1}: a bold part never ends`)
    snap(`told ${i + 1}`, t.pic)
  })
  const sources = list(v.sources)
  if (sources.length < 1 || sources.length > 4) bad.push('sources: it needs 1 to 4 sources')
  for (const s of sources) fields('source', s, { title: words(30), url: (u) => (typeof u === 'string' && /^https:\/\/[^\s/]+\.[^\s/]+/.test(u) ? null : `${show(u)} does not start with https`) })
  if (bad.length) return bad
  bad.push(...checkWords(v as unknown as StoryFile))
  if (bad.length) return bad

  // Every word is known, so now play it through, on a phone and on a big screen.
  const story = v as unknown as StoryFile, scenes: Beat[][] = [story.start.scene, ...story.moments.map((m) => m.scene)]
  for (const reach of [NARROW, WIDE]) {
    const s = begin(story.start.snap, reach)
    for (const [i, beats] of scenes.entries()) {
      try { await perform(s, beats, atOnce(() => reach)) } catch (e) { return [`scene ${i + 1}: ${(e as Error).message}`] }
      const wrong = story.moments[i]?.wrong
      if (wrong) try { await perform(structuredClone(s), wrong, atOnce(() => reach)) } catch (e) { return [`choice ${i + 1}, wrong: ${(e as Error).message}`] }
      for (const said of standing(s, reach)) if (!bad.includes(`scene ${i + 1}: ${said}`)) bad.push(`scene ${i + 1}: ${said}`)
    }
  }
  return bad
}

/** The other language says the same things: nothing is missing, it fits, and no number changed on the way. */
export function checkWords(s: StoryFile): string[] {
  const bad: string[] = [], hi = s.hi as unknown
  const numbers = (t: string) => (t.match(/\d+(?:,\d+)*/g) ?? []).sort().join(' ')
  const same = (at: string, en: string | undefined, to: unknown, most: number) => {
    if (en === undefined) { if (to !== undefined) bad.push(`Hindi, ${at}: there is no such line in English`); return }
    if (typeof to !== 'string' || !/[\u0900-\u097f]/.test(to)) { bad.push(`Hindi, ${at}: ${show(to)} is not Hindi`); return }
    if (to.length > most * 1.25) bad.push(`Hindi, ${at}: too long, ${to.length} letters`)
    if (numbers(en) !== numbers(to)) bad.push(`Hindi, ${at}: the numbers are not the same, ${numbers(en) || 'none'} and ${numbers(to) || 'none'}`)
    if (en.split('*').length !== to.split('*').length && to.split('*').length % 2 === 0) bad.push(`Hindi, ${at}: a bold part never ends`)
  }
  if (!isRec(hi) || !isRec(hi.start) || !isRec(hi.recall) || !isRec(hi.lines)) return ['Hindi: it is missing or not whole']
  same('match', s.match, hi.match, FITS.match); same('about', s.about, hi.about, FITS.about); same('news from', s.start.from, hi.start.from, FITS.from); same('start', s.start.say, hi.start.say, FITS.say); same('button', s.start.go, hi.start.go, FITS.go)
  s.moments.forEach((m, i) => {
    const h = list(hi.moments)[i], at = `choice ${i + 1}`
    if (!isRec(h)) { bad.push(`Hindi, ${at}: it is missing`); return }
    same(at, m.say, h.say, FITS.say); same(`${at}, question`, m.ask, h.ask, FITS.ask); same(`${at}, other`, m.other, h.other, FITS.line); same(`${at}, reply`, m.reply, h.reply, FITS.line)
    m.choices.forEach((c, j) => same(`${at}, choices`, c, list(h.choices)[j], FITS.choice))
  })
  s.end.forEach(([, line], i) => same('end', line, list(hi.end)[i], FITS.end)); s.told.forEach((t, i) => same(`told ${i + 1}`, t.text, list(hi.told)[i], FITS.told))
  same('recall', s.recall.ask, hi.recall.ask, FITS.recall); same('recall', s.recall.line, hi.recall.line, FITS.recalled)
  if (hi.spell !== undefined && !(isRec(hi.spell) && Object.keys(hi.spell).length <= 80 && Object.entries(hi.spell).every(([w, to]) => /^[\u0900-\u097f]{1,30}$/.test(w) && typeof to === 'string' && SPELLED.test(to)))) bad.push('Hindi: a spelling in English letters is not one word')
  const said = (b: unknown): string[] => (Array.isArray(b) ? b.flatMap(said) : isRec(b) ? (b.do === 'say' ? [String(b.line)] : Object.values(b).flatMap(said)) : [])
  for (const line of said([s.start.scene, ...s.moments.flatMap((m) => [m.scene, m.wrong])])) same('a line in a scene', line, (hi.lines as Rec)[line], FITS.line)
  return bad
}

/** When a scene stops, everyone's feet are on the ground and nobody stands inside someone else. */
function standing(s: State, { left, right }: Reach): string[] {
  if (s.place === 'space') return []
  const here = s.people.filter((p) => p.pose !== 'swim' && p.x > -left - 8 && p.x < right + 8).sort((a, b) => a.x - b.x)
  return [...here.filter((p) => p.y !== 0).map((p) => `"${p.id}" is left in the air`), ...here.slice(1).flatMap((p, i) => (p.x - here[i].x < 10 ? [`"${p.id}" stands on top of "${here[i].id}"`] : []))]
}
