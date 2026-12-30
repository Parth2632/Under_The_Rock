import type { SoundName } from '../sound/sound'
import type { Who } from './people'
import type { Fx } from './tune'
import { SPOTS, type Act, type AnyPose, type Beat, type Dial, type PersonAt, type PlaceName, type Snap, type Spot, type ThingAt } from './types'

/** Everything the picture shows right now. The drawing code only reads it. */
export interface Body { id: string; who: Who; pose: AnyPose; face: 1 | -1; x: number; y: number; hop: number; turn: number }
export interface Thing { id: string; art: string; x: number; y: number; turn: number; on: boolean; front: boolean }
export interface State {
  t: number; place: PlaceName; dials: Record<Dial, number>; people: Body[]; things: Thing[]; flash: number
  splashes: { x: number; at: number; big: number }[]
  signal: { from: string; to: string; u: number } | null
  think: { who: string; art: string } | null
  close: { art: string; u: number; tap: number } | null
  /** A small picture that never moves. */
  still?: boolean
}
/** How far the picture reaches on each side of its middle. */
export interface Reach { left: number; right: number }
export interface Clock {
  /** Calls `how` with 0 to 1 over this many milliseconds. */
  move: (ms: number, how: (u: number) => void, even?: boolean) => Promise<void>
  sound: (name: Fx | SoundName) => void
  /** Shows and reads a line. The scene goes on when the line before it is over and this one begins. */ say: (line: string) => void | Promise<void>
  /** The picture goes dark for a moment, `change` happens, and it comes back. */ cut?: (change: () => void) => Promise<void>
  reach: () => Reach
  /** The player asked for less motion, so nothing flashes. */
  calm: boolean
}

const NONE: Record<Dial, number> = { night: 0, siren: 0, crops: 0, lamps: 0, power: 0, stumps: 0, gone: 0, pumps: 0, running: 0 }
const SPOT = new RegExp(`^(${SPOTS.join('|')})([+-]\\d{1,3})?$`), FAR = 48, NEAR = 30, OUT = 22
export const isSpot = (s: unknown): s is Spot => (typeof s === 'number' ? Number.isFinite(s) && Math.abs(s) <= 200 : typeof s === 'string' && SPOT.test(s))
/** Where a spot is on this screen. The wide spots are off the screen when it is narrow. */
export function where(s: Spot, { left, right }: Reach): number {
  if (typeof s === 'number') return s
  const [, name, more] = SPOT.exec(s)!, off = { left: -left - OUT, right: right + OUT }
  const base = name === 'off-left' ? off.left : name === 'off-right' ? off.right : name === 'wide-left' ? (left > 122 ? -86 : off.left) : name === 'wide-right' ? (right > 122 ? 82 : off.right) : name === 'middle' ? 0 : (name.startsWith('far') ? FAR : NEAR) * (name.endsWith('left') ? -1 : 1)
  return base + Number(more ?? 0)
}
const body = (p: PersonAt, r: Reach): Body => ({ id: p.id, who: p.look ?? (p.id as Who), pose: p.pose ?? 'stand', face: p.face ?? 1, x: where(p.x, r), y: p.y ?? 0, hop: 0, turn: 0 })
const thing = (a: ThingAt, r: Reach): Thing => ({ id: a.id, art: a.art, x: where(a.x, r), y: a.y ?? 0, turn: a.turn ?? 0, on: a.on ?? false, front: a.front ?? false })
export const begin = (s: Snap, r: Reach): State => ({ t: 0, place: s.place, dials: { ...NONE, ...s.dials }, people: (s.people ?? []).map((p) => body(p, r)), things: (s.things ?? []).map((a) => thing(a, r)), flash: 0, splashes: [], signal: null, think: null, close: null })

/** Plays a list of beats, one after the other. */
export async function perform(s: State, beats: Beat[], clock: Clock): Promise<void> { 
  for (let i = 0; i < beats.length; i++) {
    // Everything that changes together with the place changes in the dark, so nothing pops in or out.
    let to = i; while (to < beats.length && atOnceBeat(beats[to])) to++
    const now = beats.slice(i, to)
    if (clock.cut && now.some((b) => 'do' in b && b.do === 'place')) { let done: Promise<void>[] = []; await clock.cut(() => { done = now.map((b) => act(s, b as Act, clock)) }); await Promise.all(done); i = to - 1; continue }
    await play(s, beats[i], clock)
  }
}
const atOnceBeat = (b: Beat): boolean => 'do' in b && (['place', 'put', 'take', 'appear', 'pose', 'switch', 'sound'].includes(b.do) || (b.do === 'set' && !b.ms))
async function play(s: State, b: Beat, c: Clock): Promise<void> {
  if ('together' in b) { await Promise.all(b.together.map((x) => play(s, x, c))); return }
  if ('inTurn' in b) return perform(s, b.inTurn, c)
  if ('times' in b) { for (let i = 0; i < b.times; i++) await perform(s, b.beats, c); return }
  return act(s, b, c)
}
const missing = (id: string): never => { throw new Error(`"${id}" is not in the scene`) }
const person = (s: State, id: string): Body => s.people.find((p) => p.id === id) ?? missing(id)
const item = (s: State, id: string): Thing => s.things.find((t) => t.id === id) ?? missing(id)
/** Nobody can be in two places, and a thing and a person can't share a name. */
const free = (s: State, id: string) => { if (s.people.some((p) => p.id === id) || s.things.some((t) => t.id === id)) throw new Error(`"${id}" is already in the scene`) }
async function walk(p: Body, to: number, ms: number | undefined, c: Clock): Promise<void> {
  const from = p.x
  p.pose = 'walk'; p.face = to > from ? 1 : -1
  await c.move(ms ?? Math.max(350, Math.min(1500, Math.abs(to - from) * 21)), (u) => { p.x = from + (to - from) * u }, true)
  p.pose = 'stand'
}
async function act(s: State, a: Act, c: Clock): Promise<void> {
  const at = (x: Spot) => where(x, c.reach())
  switch (a.do) {
    case 'enter': {
      free(s, a.who)
      const p = body({ id: a.who, look: a.look, x: `off-${a.from}` }, c.reach())
      s.people.push(p)
      await walk(p, at(a.x), a.ms, c)
      p.pose = a.pose ?? 'stand'; p.face = a.face ?? p.face
      return
    }
    case 'appear': free(s, a.id); s.people.push(body(a, c.reach())); return
    case 'walk': { const p = person(s, a.who); await walk(p, at(a.x), a.ms, c); p.pose = a.pose ?? 'stand'; p.face = a.face ?? p.face; return }
    case 'leave': { const p = person(s, a.who); await walk(p, at(`off-${a.to}`), a.ms, c); s.people = s.people.filter((o) => o !== p); return }
    case 'pose': { const p = person(s, a.who); p.pose = a.pose ?? p.pose; p.face = a.face ?? p.face; p.who = a.look ?? p.who; return }
    case 'hop': { const p = person(s, a.who), high = a.high ?? 5; await c.move(a.ms ?? 380, (u) => { p.hop = Math.sin(u * Math.PI) * high }, true); p.hop = 0; return }
    case 'put': free(s, a.id); s.things.push(thing(a, c.reach())); return
    case 'take': if (!s.things.some((t) => t.id === a.what)) person(s, a.what); s.things = s.things.filter((t) => t.id !== a.what); s.people = s.people.filter((p) => p.id !== a.what); return
    case 'switch': item(s, a.what).on = a.on; return
    case 'glide': {
      const o = s.things.find((t) => t.id === a.what) ?? person(s, a.what), { x, y, turn } = o, x2 = a.x === undefined ? x : at(a.x), y2 = a.y ?? y, turn2 = a.turn ?? turn, high = a.high ?? 0
      if ('face' in o && Math.abs(x2 - x) > 2) o.face = x2 > x ? 1 : -1
      // An arc climbs fast and falls faster, as a thrown thing does.
      await c.move(a.ms, (u) => { o.x = x + (x2 - x) * u; o.y = y + (y2 - y) * (high ? u * u : u) - Math.sin(u * Math.PI) * high; o.turn = turn + (turn2 - turn) * u }, a.even ?? high > 0)
      return
    }
    case 'place': s.place = a.to; return
    case 'set': { const from = s.dials[a.dial]; if (a.ms) await c.move(a.ms, (u) => { s.dials[a.dial] = from + (a.to - from) * u }, a.even); s.dials[a.dial] = a.to; return }
    case 'sound': c.sound(a.name); return
    case 'flash': if (!c.calm) await c.move(a.ms, (u) => { s.flash = a.much * (1 - u) }); s.flash = 0; return
    case 'splash': s.splashes = [...s.splashes.slice(-3), { x: at(a.x), at: s.t, big: a.big }]; return
    case 'signal': person(s, a.from); person(s, a.to); s.signal = { from: a.from, to: a.to, u: 0 }; await c.move(a.ms, (u) => { s.signal!.u = u }, true); await c.move(a.hold, () => {}); s.signal = null; return
    case 'think': person(s, a.who); s.think = { who: a.who, art: a.art }; await c.move(a.ms, () => {}); s.think = null; return
    case 'close': {
      const big = { art: a.art, u: 0, tap: 0 }
      s.close = big
      await c.move(360, (u) => { big.u = u })
      for (let i = 0; i < a.taps; i++) { await c.move(420, (u) => { big.tap = u }, true); c.sound('click'); big.tap = 0; await c.move(130, () => {}) }
      c.sound('late'); await c.move(700, () => {}); await c.move(260, (u) => { big.u = 1 - u }); s.close = null
      return
    }
    case 'say': await c.say(a.line); return
    case 'rest': await c.move(a.ms, () => {}); return
  }
}
/** How long a scene takes, in milliseconds, without playing it. `s` is left as it was. */
export async function lengthOf(s: State, beats: Beat[], reach: () => Reach, cut = 0): Promise<number> {
  const copy = structuredClone(s), jobs: { at: number; go: () => void }[] = []
  let now = 0, over = false
  const wait = (ms: number, then: () => void) => new Promise<void>((r) => { jobs.push({ at: now + ms, go: () => { then(); r() } }) })
  void perform(copy, beats, { move: (ms, how) => wait(ms, () => how(1)), cut: cut ? (change) => wait(cut, change) : undefined, sound: () => {}, say: () => {}, reach, calm: false }).then(() => { over = true }, () => { over = true })
  for (let idle = 0; !over && idle < 60;) {
    await Promise.resolve()
    if (++idle < 30 || !jobs.length) continue // everything that can begin now has begun
    jobs.sort((a, b) => a.at - b.at); const next = jobs.shift()!; now = next.at; idle = 0; next.go()
  }
  return now
}
/** A clock with no waiting. Playing the earlier scenes with it brings back the picture a player left. */
export const atOnce = (reach: () => Reach): Clock => ({ move: async (_, how) => { how(1) }, sound: () => {}, say: () => {}, reach, calm: true })
