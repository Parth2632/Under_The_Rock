import { FX, type Mood } from '../src/story/tune'
import { SOUND_NAMES } from '../src/sound/sound'
import { LOOKS, POSES, type Pose, type Who } from '../src/story/people'
import { BACK_NAMES } from '../src/story/pics'
import { ART_NAMES } from '../src/story/things'
import { THINGS } from '../src/story/library'
import type { Beat, Card, Drawing, PlaceName, Snap, StoryFile, StoryWords } from '../src/story/types'

/* A story as a writer plans it: words, and scenes as short lines such as "enter doctor right talk".
   Code turns the lines into the real scene and picks every position itself, so nobody floats or stands on somebody else. */
export interface PlanMoment { say: string; ask?: string; choices: [string, string]; real: 0 | 1; other: string; reply: string; music: Mood; cards: [string, string]; scene: string[]; wrong: string[] }
export interface Plan {
  id: string; match: string; about: string; look: Who
  start: { from?: string; say: string; go: string; place: string; pose?: Pose; things?: string[]; music: Mood; scene: string[] }
  moments: PlanMoment[]; end: [string, string, string]
  recall: { ask: string; of: number; line: string }
  told: { text: string; pic: string }[]
  sources: { title: string; url: string }[]
  drawings?: Drawing[]
  hi: Omit<StoryWords, 'lines'>
}
/** Places a planned story may use. The others need moves of their own. */
export const STAGES = ['ground', 'street', 'home', 'office', 'court', 'school', 'sea', 'stage'] as const
export const SLOTS = { 'far-left': -43, left: -23, middle: -2, right: 20, 'far-right': 42 } as const
type Slot = keyof typeof SLOTS
const ORDER = Object.keys(SLOTS) as Slot[], SOUNDS: readonly string[] = [...FX, ...SOUND_NAMES]
/** Things that hang or fly, and how high. */
const HIGH: Record<string, number> = { clock: -44, fan: -66, plane: -62, helicopter: -52, drone: -48, ufo: -54, zzz: -46, 'satellite-up': -56 }
const HEAVY = 26

interface Now { place: PlaceName; people: Map<string, { slot: Slot; look: Who }>; things: Map<string, Slot> }
class Wrong extends Error {}
const one = <T extends string>(of: readonly T[], v: string | undefined, what: string): T => { if (!of.includes(v as T)) throw new Wrong(`"${v ?? ''}" is not a ${what}`); return v as T }

/**
 * A move with only one possible meaning is put right here, without asking the writer again. Two of the first seven drafts were sent back whole for slips like these.
 * In a study of 70 drawn scenes, code left 1.1 mistakes in each and a model repairing itself left 5.7 (arXiv 2510.16147). Null means the move has nothing to do.
 */
function meant(words: string[], s: Now, arts: readonly string[]): string[] | null {
  let [verb, a, b, c] = words; const person = a in LOOKS, thing = arts.includes(a), here = s.people.has(a), there = s.things.has(a)
  if (verb === 'enter' && !person && thing) verb = 'put'
  if ((verb === 'put' || verb === 'drive') && person && !thing) { verb = 'enter'; c = c in POSES ? c : 'stand' }
  if (verb === 'enter' && here) verb = 'walk'
  else if (person && !here && verb === 'pose') { verb = 'enter'; c = b; b = 'right' } else if (person && !here && verb === 'walk') verb = 'enter'
  if (verb === 'pose' && b !== undefined && !(b in POSES)) b = 'stand'
  if ((verb === 'enter' || verb === 'walk') && c !== undefined && !(c in POSES)) c = 'stand'
  if (['enter', 'walk', 'put', 'drive'].includes(verb) && !(b in SLOTS)) { if (b in POSES && c === undefined) c = b; b = 'right' }
  const nothing = (verb === 'sound' && !SOUNDS.includes(a)) || ((verb === 'put' || verb === 'drive') && there) || ((verb === 'take' || verb === 'send') && thing && !there) || (verb === 'exit' && person && !here) || (verb === 'hop' && ((person && !here) || thing))
  return nothing ? null : [verb, a, b, c]
}
function moves(lines: string[], s: Now, own: string[]): Beat[] {
  const arts = [...ART_NAMES, ...own], tall = (a: string) => THINGS.find((t) => t.id === a)?.tall ?? 20
  const taken = () => new Set([...s.people.values()].map((p) => p.slot).concat([...s.things].filter(([a]) => !(a in HIGH)).map(([, at]) => at)))
  /** The free place nearest to the one asked for. */
  const room = (want: Slot): Slot => {
    const full = taken(), at = ORDER.indexOf(want), best = [...ORDER].filter((o) => !full.has(o)).sort((a, b) => Math.abs(ORDER.indexOf(a) - at) - Math.abs(ORDER.indexOf(b) - at))[0]
    if (!best) throw new Wrong('the scene is full. Let someone exit or take a thing away first')
    return best
  }
  const side = (slot: Slot) => (SLOTS[slot] < 0 ? 'left' : 'right') as 'left' | 'right'
  const who = (id: string) => s.people.get(id) ?? (() => { throw new Wrong(`"${id}" is not in the scene. Use "enter" first`) })()
  const what = (id: string) => { const at = s.things.get(id); if (!at) throw new Wrong(`"${id}" is not in the scene. Use "put" or "drive" first`); return at }
  const toHero = (slot: Slot): 1 | -1 => (SLOTS[slot] > SLOTS[s.people.get('hero')!.slot] ? -1 : 1)
  const pose = (p?: string) => (p === undefined ? undefined : one(Object.keys(POSES) as Pose[], p, 'pose'))
  return lines.flatMap((line): Beat[] => {
    const now = meant(line.trim().split(/\s+/), s, arts); if (!now) return []
    const [verb, a, b, c] = now as [string, string, string, string]
    try {
      switch (verb) {
        case 'enter': {
          const look = one(Object.keys(LOOKS) as Who[], a, 'person we can draw')
          if (s.people.has(look)) throw new Wrong(`"${look}" is already in the scene. Use "walk" or "pose"`)
          const slot = room(one(ORDER, b, 'spot')), from = side(slot)
          s.people.set(look, { slot, look })
          const face = toHero(slot)
          return [{ do: 'enter', who: look, look, from, x: SLOTS[slot], ms: 950, pose: pose(c) ?? 'stand', face }, { do: 'pose', who: 'hero', face: face === 1 ? -1 : 1 }, { do: 'rest', ms: 250 }]
        }
        case 'exit': { const { slot } = who(a); if (a === 'hero') throw new Wrong('the hero always stays'); s.people.delete(a); return [{ do: 'leave', who: a, to: side(slot), ms: 850 }] }
        case 'walk': { const p = who(a); s.people.delete(a); const slot = room(one(ORDER, b, 'spot')); s.people.set(a, { ...p, slot }); return [{ do: 'walk', who: a, x: SLOTS[slot], ms: 800, pose: pose(c) ?? 'stand', ...(a !== 'hero' && { face: toHero(slot) }) }] }
        case 'pose': who(a); return [{ do: 'pose', who: a, pose: pose(b ?? '') }, { do: 'rest', ms: 480 }]
        case 'face': who(a); return [{ do: 'pose', who: a, face: one(['left', 'right'], b, 'side') === 'left' ? -1 : 1 }]
        case 'hop': who(a); return [{ do: 'hop', who: a }]
        case 'think': who(a); return [{ do: 'think', who: a, art: one(arts, b, 'thing we can draw'), ms: 1500 }]
        case 'put': case 'drive': {
          const art = one(arts, a, 'thing we can draw')
          if (s.things.has(art)) throw new Wrong(`"${art}" is already in the scene`)
          const want = one(ORDER, b, 'spot'), slot = art in HIGH ? want : room(want), y = HIGH[art] ?? 0, on = c === 'on'
          s.things.set(art, slot)
          if (verb === 'drive') return [{ do: 'put', id: art, art, x: side(slot) === 'left' ? 'off-left' : 'off-right', y, on }, { do: 'glide', what: art, x: SLOTS[slot], ms: 1000 }, { do: 'rest', ms: 250 }]
          if (y) return [{ do: 'put', id: art, art, x: SLOTS[slot], y, on }, { do: 'sound', name: 'pop' }, { do: 'rest', ms: 400 }]
          return [{ do: 'put', id: art, art, x: SLOTS[slot], y: -70, on }, { do: 'glide', what: art, y: 0, ms: 380, high: 1 }, { do: 'sound', name: tall(art) >= HEAVY ? 'thud' : 'drop' }, { do: 'rest', ms: 280 }]
        }
        case 'send': {
          what(a); const to = one(['left', 'right', 'up'], b, 'way out'); s.things.delete(a)
          return [to === 'up' ? { do: 'glide', what: a, y: -230, ms: 1200 } : { do: 'glide', what: a, x: `off-${to}+${to === 'left' ? 0 : 20}`, ms: 1000 }, { do: 'take', what: a }]
        }
        case 'take': what(a); s.things.delete(a); return [{ do: 'take', what: a }, { do: 'sound', name: 'pop' }, { do: 'rest', ms: 300 }]
        case 'switch': what(a); return [{ do: 'switch', what: a, on: one(['on', 'off'], b, 'way to switch') === 'on' }, { do: 'rest', ms: 650 }]
        case 'go': {
          const to = one(STAGES, a, 'place'), gone = [...[...s.people.keys()].filter((p) => p !== 'hero'), ...s.things.keys()]
          s.place = to; s.people = new Map([['hero', who('hero')]]); s.things = new Map()
          return [...gone.map((id): Beat => ({ do: 'take', what: id })), { do: 'place', to }, { do: 'pose', who: 'hero', pose: 'stand' }, { do: 'sound', name: 'slide' }, { do: 'rest', ms: 450 }]
        }
        case 'night': case 'siren': return [{ do: 'set', dial: verb, to: one(['on', 'off'], a, 'way to switch') === 'on' ? 1 : 0, ms: 600 }]
        case 'sound': return [{ do: 'sound', name: one(SOUNDS, a, 'sound') as never }]
        case 'flash': return [{ do: 'sound', name: 'shutter' }, { do: 'flash', much: 0.6, ms: 260 }]
        case 'rest': return [{ do: 'rest', ms: Math.min(1500, Math.max(100, Number(a) || 500)) }]
        default: throw new Wrong(`"${verb}" is not a move`)
      }
    } catch (e) { throw e instanceof Wrong ? new Wrong(`in the line "${line}": ${e.message}`) : e }
  })
}

/** "office: boss sad, laptop" becomes people and things. */
function picture(text: string, places: readonly string[], own: string[]) {
  const [back, rest = ''] = text.split(':').map((x) => x.trim()), out: { back: string; who?: Who; pose: Pose; art?: string } = { back: one(places, back, 'background'), pose: 'stand' }
  for (const part of rest.split(',').map((x) => x.trim()).filter(Boolean)) {
    const [a, b] = part.split(/\s+/)
    if (a in LOOKS) { if (out.who) throw new Wrong(`"${text}" has two people. One is enough in a small picture`); out.who = a as Who; if (b) out.pose = b in POSES ? (b as Pose) : 'stand' }
    else { if (out.art) throw new Wrong(`"${text}" has two things. One is enough in a small picture`); out.art = one([...ART_NAMES, ...own], a, 'person or thing we can draw') }
  }
  if (!out.who && !out.art) throw new Wrong(`"${text}" shows nobody and nothing`)
  return out
}
const card = (text: string, own: string[]): Card => {
  const p = picture(text, BACK_NAMES, own), tall = THINGS.find((t) => t.id === p.art)?.tall ?? 20
  return { back: p.back, ...(p.who && { people: [{ who: p.who, pose: p.pose, face: 1, x: p.art ? 40 : 58 }] }), ...(p.art && { things: [{ art: p.art, x: p.who ? 82 : 60, y: p.art in HIGH && tall < 30 ? 28 : Math.round(Math.max(26 + tall / 3, Math.min(tall + 3, 50))) }] }) }
}
const told = (text: string, own: string[]): { pic: Snap; x: number; y?: number } => {
  const p = picture(text, STAGES, own), tall = THINGS.find((t) => t.id === p.art)?.tall ?? 20, high = p.art && p.art in HIGH
  return { pic: { place: p.back as PlaceName, ...(p.who && { people: [{ id: 'one', look: p.who, pose: p.pose, face: 1, x: p.art ? -12 : 0 }] }), ...(p.art && { things: [{ id: 'it', art: p.art, x: p.who ? 13 : 0, y: high ? -20 : 0 }] }) }, x: -27, y: p.who || tall > 30 ? -42 : -34 }
}

/** The story file, or what is wrong with the plan. */
export function build(plan: Plan): { story: StoryFile } | { wrong: string[] } {
  const wrong: string[] = [], own = (plan.drawings ?? []).map((d) => d.id)
  const safe = <T>(at: string, f: () => T, or: T): T => { try { return f() } catch (e) { if (!(e instanceof Wrong)) throw e; wrong.push(`${at}, ${e.message}`); return or } }
  let now: Now = { place: 'street', people: new Map([['hero', { slot: 'left', look: plan.look }]]), things: new Map() }
  const things: Snap['things'] = []
  safe('start', () => {
    one(Object.keys(LOOKS), plan.look, 'person we can draw'); now.place = one(STAGES, plan.start.place, 'place')
    for (const line of plan.start.things ?? []) { const [a, b] = line.trim().split(/\s+/), art = one([...ART_NAMES, ...own], a, 'thing we can draw'); if (now.things.has(art)) continue
      const free = ORDER.filter((o) => o !== 'left' && ![...now.things.values()].includes(o)), slot = b in SLOTS ? (b as Slot) : free.includes('right') ? 'right' : free[0] ?? 'right'; now.things.set(art, slot); things.push({ id: art, art, x: SLOTS[slot], y: HIGH[art] ?? 0 }) }
  }, undefined)
  const snap: Snap = { place: now.place, people: [{ id: 'hero', look: plan.look, x: SLOTS.left, ...(plan.start.pose && { pose: plan.start.pose }) }], ...(things.length && { things }) }
  const copy = (s: Now): Now => ({ place: s.place, people: new Map(s.people), things: new Map(s.things) })
  /** A scene with a mistake must not make every later one wrong too, so it starts again from what is known. */
  const scene = (at: string, lines: string[], keep = true): Beat[] => { const s = copy(now), beats = safe(at, () => moves(lines, s, own), []); if (keep) now = s; return beats }
  const first = scene('start', plan.start.scene)
  const moments = plan.moments.map((m, i) => {
    const at = `choice ${i + 1}`, side = scene(`${at}, wrong scene`, m.wrong, false), main = scene(`${at}, scene`, m.scene)
    return { say: m.say, ...(m.ask && { ask: m.ask }), choices: m.choices, real: m.real, other: m.other, reply: m.reply, music: m.music, cards: m.cards.map((c) => safe(`${at}, picture`, () => card(c, own), { back: 'dusk' })) as [Card, Card], scene: main, ...(side.length && { wrong: side }) }
  })
  const pages = plan.told.map((t, i) => ({ text: t.text, ...safe(`told ${i + 1}, picture`, () => told(t.pic, own), { pic: snap, x: 0 }) }))
  // Dull or impossible pictures. Heads and sizes are looked after by the game itself (frameFor in world.ts).
  const same = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim()
  plan.moments.forEach((m, i) => { if (same(m.cards[0]) === same(m.cards[1])) wrong.push(`choice ${i + 1}: both answer pictures are "${m.cards[0]}". Make them different`) })
  if (plan.told.length > 4 && new Set(plan.told.map((t) => same(t.pic))).size < 4) wrong.push('told: most of the pictures are the same. Use at least five different ones')
  if (wrong.length) return { wrong }
  return { story: { id: plan.id, match: plan.match, about: plan.about, ...(plan.drawings?.length && { drawings: plan.drawings }), start: { ...(plan.start.from && { from: plan.start.from }), say: plan.start.say, go: plan.start.go, music: plan.start.music, snap, scene: first }, moments, end: [[1, plan.end[0]], [3, plan.end[1]], [5, plan.end[2]]], recall: plan.recall, told: pages, sources: plan.sources, hi: { ...plan.hi, lines: {} } } }
}
