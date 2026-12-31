import { FX, type Fx, type StorySound } from './tune'
import { atOnce, begin, lengthOf, perform, type Clock, type Reach, type State } from './act'
import { makePlace, type Place } from './places'
import { artBox } from './things'
import { LOOKS, reach } from './people'
import type { Beat, PlaceName, StoryFile } from './types'
import { draw } from './world'

export interface Show {
  /** Plays a scene: 0 is the one after the first page, then one for each choice. `seconds` is how long the voice takes, so both end close together. */
  run: (i: number, seconds?: number) => Promise<void>
  /** Shows the picture as it is after this many scenes, without playing them. `soft` changes it in the dark. */
  jump: (scenes: number, soft?: boolean) => Promise<void>
  /** Plays a few beats that belong to no scene. Use `jump` afterwards to put everything back. */
  play: (beats: Beat[], seconds?: number) => Promise<void>
  wait: (ms: number) => Promise<void>
  hurry: () => void
  destroy: () => void
}
const DIM = 160, SLOW = 0.7, FAST = 1.25
/** A scene with its own lines waits for the voice at each of them, so it keeps its own speed. */
const talks = (bs: Beat[]): boolean => bs.some((b) => ('together' in b ? talks(b.together) : 'inTurn' in b ? talks(b.inTurn) : 'times' in b ? talks(b.beats) : b.do === 'say'))
const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)
const isFx = (n: string): n is Fx => (FX as readonly string[]).includes(n)
/** Every place this story goes to, so none has to be painted in the middle of a scene. */
export const placesOf = (story: StoryFile): PlaceName[] => {
  const found = new Set<PlaceName>([story.start.snap.place])
  const look = (bs: Beat[]) => { for (const b of bs) if ('together' in b) look(b.together); else if ('inTurn' in b) look(b.inTurn); else if ('times' in b) look(b.beats); else if (b.do === 'place') found.add(b.to) }
  look(story.start.scene); story.moments.forEach((m) => { look(m.scene); look(m.wrong ?? []) })
  return [...found]
}

/** How far the first picture reaches above the ground. A scene keeps more room, for jumps and things that fly. */
const tallest = (s: State): number => Math.max(...s.people.map((b) => (b.pose === 'swim' ? 12 : reach(b.who, b.pose, b.face).top) - b.y), ...s.things.map((a) => 40 - a.y), 40)

/** From somebody's feet to the top of the head. An arm in the air is not counted. */
const lookTall = (b: State['people'][number]): number => reach(b.who, 'stand', b.face).top

/** The top of the tallest head or hat in the whole story, so the words stay above it and never move during a scene. */
export function crown(story: StoryFile): number {
  const top = (o: unknown): number => {
    if (Array.isArray(o)) return Math.max(0, ...o.map(top))
    if (typeof o !== 'object' || o === null) return 0
    const { look, who, id } = o as { look?: string; who?: string; id?: string }, name = look ?? who ?? id
    return Math.max(name && Object.hasOwn(LOOKS, name) ? reach(name as State['people'][number]['who'], 'stand', 1).top : 0, ...Object.values(o).map(top))
  }
  return top([story.start.snap.people, story.start.scene, story.moments.map((m) => [m.scene, m.wrong])])
}

/** Runs any story's pictures. A tap makes a scene faster, and nothing is ever cut off half done. */
export function stage(view: HTMLCanvasElement, story: StoryFile, sound: StorySound, say: (line: string) => void | Promise<void>): Show {
  const g = view.getContext('2d', { alpha: false })!, root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const art = artBox(story.drawings), names = placesOf(story), scenes = [story.start.scene, ...story.moments.map((m) => m.scene)], jobs = new Set<(dt: number) => void>()
  let places = new Map<PlaceName, Place>(), k = 3, id = 0, last = 0, speed = 1, dark = 0, dead = false, sky = '', opening = true, s: State
  const high = crown(story) + 1
  const here = () => places.get(s.place)!, room = (): Reach => { const p = here(); return { left: p.X, right: p.W - p.X } }
  const paint = () => {
    const p = here(), up = `${(p.G - (opening ? Math.min(p.head, tallest(s) + 3) : Math.max(p.head, high))) * k}px`
    if (up !== sky) { sky = up; root.style.setProperty('--sky', up) } // the words stay over the scene
    draw(g, p, s, art)
    if (dark) { g.save(); g.globalAlpha = dark; g.fillStyle = '#1b0f0a'; g.fillRect(0, 0, view.width, view.height); g.restore() }
  }
  function fit() {
    const w = innerWidth, h = innerHeight
    k = Math.max(2, Math.min(5, Math.floor(w / 106), Math.floor(h / 150)))
    const foot = Math.ceil((Number.parseFloat(getComputedStyle(root).getPropertyValue('--foot')) || 196) / k), W = Math.ceil(w / k), H = Math.ceil(h / k)
    view.width = W; view.height = H; view.style.width = `${W * k}px`; view.style.height = `${H * k}px`
    g.imageSmoothingEnabled = false
    places = new Map(names.map((n) => [n, makePlace(n, W, H, foot)]))
    s ??= begin(story.start.snap, { left: places.get(names[0])!.X, right: W - places.get(names[0])!.X })
    paint()
  }
  const frame = (now: number) => {
    const dt = Math.min(50, now - last)
    last = now; s.t += dt
    for (const j of [...jobs]) j(dt * speed)
    paint()
    if (!dead) id = requestAnimationFrame(frame)
  }
  const move: Clock['move'] = (ms, how, even) => new Promise<void>((done) => {
    let at = 0
    const job = (dt: number) => { at += dt; const u = Math.min(1, at / ms); how(even ? u : ease(u)); if (u >= 1) { jobs.delete(job); done() } }
    jobs.add(job)
  })
  const cut = async (change: () => void) => { await move(DIM, (u) => { dark = u }, true); change(); void move(DIM * 1.4, (u) => { dark = 1 - u }, true) }
  /** Near enough to the voice's length. More than this would look like slow motion, or a rush. */
  const pace = async (beats: Beat[], seconds = 0) => { if (!seconds || talks(beats)) return 1; const long = await lengthOf(s, beats, room, DIM); return long ? Math.min(FAST, Math.max(SLOW, long / (seconds * 1000))) : 1 }
  const go = async (beats: Beat[], seconds?: number) => { speed = await pace(beats, seconds); await perform(s, beats, clock); speed = 1 }
  const clock: Clock = { move, cut, calm, reach: room, say: async (line) => { await say(line); speed = 1 }, sound: (n) => (isFx(n) ? sound.fx(n) : sound.play(n)) }
  // Where every head and thing is on the screen: left, top, width, height, and for a thing its name and if it stands in front. The robot that tests new stories asks for it (maker/look.ts), and if the picture is dark on its way to another place.
  Object.assign(view, { dark: () => dark > 0, heads: () => s.people.filter((b) => b.pose !== 'swim').map((b) => { const p = here(); return [(p.X + b.x - 5) * k, (p.G + b.y - b.hop - lookTall(b)) * k, 11 * k, 12 * k] }),
    things: () => s.things.map((a) => { const p = here(), { width: w, height: h } = art(a.art)!.pic(a.on); return [(p.X + a.x - w / 2) * k, (p.G + a.y - h) * k, w * k, h * k, a.art, a.front] }) })
  fit(); id = requestAnimationFrame((n) => { last = n; frame(n) })
  addEventListener('resize', fit)
  return {
    run: (i, seconds) => { opening = false; return go(scenes[i], seconds) },
    play: go,
    jump: async (n, soft) => {
      opening = false
      if (soft) await move(DIM, (u) => { dark = u }, true)
      jobs.clear()
      const { t } = s
      s = begin(story.start.snap, { left: places.get(story.start.snap.place)!.X, right: places.get(story.start.snap.place)!.W - places.get(story.start.snap.place)!.X }); s.t = t
      for (const beats of scenes.slice(0, n)) await perform(s, beats, atOnce(room))
      s.splashes = []
      if (soft) void move(DIM * 1.4, (u) => { dark = 1 - u }, true); else dark = 0
    },
    wait: async (ms) => { speed = 1; await move(ms, () => {}) },
    hurry: () => { speed = 5 },
    destroy: () => { dead = true; jobs.clear(); cancelAnimationFrame(id); removeEventListener('resize', fit) },
  }
}
