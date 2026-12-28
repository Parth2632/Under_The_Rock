import type { HitStyle, PictureName } from '../day/types'
import cracksData from './cracks.json'
import { drawLaunch, findLaunchParts, LAUNCH_SECONDS, type LaunchParts } from './launch'
import { foldLight, readFold, slide, TORCH_HOME } from './light'
import { clamp, css, F, fade, set, smooth } from './math'
import { PICTURE_ART } from './pictures'
import type { SoundName } from '../sound/sound'

/**
 * Moves the paper cave. It knows nothing about questions, tries or points.
 * Everything is drawn from numbers held here, once per animation frame while something moves.
 * When all is quiet it stops completely, so reading and typing never share the device with a drawing.
 * Positions are in the drawing's own 390 x 844 space.
 */

export interface Throw {
  word: string
  /** Which of the 7 cracks to hit, from 0. */
  crack: number
  style: HitStyle
  points: number
}
/** What to paint on the wall for one question, and the colour of its light. */
export interface Look { picture: PictureName; light: string }
export type CaveMotion = Pick<CaveEngine, 'onSound' | 'setSolved' | 'setPaintings' | 'lookAt' | 'knock' | 'torch' | 'tryWord' | 'throwAnswer' | 'swapSign' | 'walkOn' | 'hideSign' | 'launch' | 'skipLaunch' | 'destroy'>

type Crack = { w: number; p: number[][] }
type Pose = { x: number; y: number; s?: number; r?: number; o?: number }
type Ease = 'in' | 'out' | 'line'

const CRACKS = cracksData as Crack[]
const HITS = 2
const HIT_DEPTH = [0.5, 1]
/** Seconds until the word is in the air, and how long the result stays before the sign comes back. */
const FLIGHT = 0.18, AFTER_CRACK = 0.3, SWAP = 0.28, WALK = 0.46
const SIGN_UP = -420
const HOME = { z: 1, x: 195, y: 460 }
const CHALK = '#e4d8fa'
/** The current question's painting, and where each one goes once it's done. */
const BIG = { ...TORCH_HOME, s: 2.7 }
const MURAL = [[50, 540], [98, 568], [146, 588], [195, 596], [244, 588], [292, 568], [340, 540]]
/** Paper things move in 12 pictures a second, like stop motion. The camera, the words and the sign stay smooth. */
const PICTURES = 12
/** A Rare answer stops everything this long as it lands. Only then, so it stays special. */
const RARE_HOLD = 0.08, RARE = 100
const OPEN = 99 // `fall` once the wall is gone and the launch is over
const SHAPES = {
  coin: 'M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0 Z',
  star: 'M0 -8 L2 -3 L8 -2 L3 2 L5 8 L0 4 L-5 8 L-3 2 L-8 -2 L-2 -3 Z',
  slip: 'M-7 -4 L6 -5 L7 4 L-6 5 Z',
}
const CONFETTI: Record<HitStyle, { shape: string; colours: string[] }> = {
  smash: { shape: SHAPES.coin, colours: ['#ffd257', '#ffe9a8', '#dba535'] },
  pinball: { shape: SHAPES.coin, colours: ['#e5484d', '#ffffff', '#ff8f6b'] },
  meteor: { shape: SHAPES.star, colours: ['#7fd6ee', '#ffffff', '#c58bff'] },
  drill: { shape: SHAPES.slip, colours: ['#ff9d4d', '#ffffff', '#5cc48d'] },
}

const newBlock = () => ({
  on: false, free: false, x: 170, y: 780, s: 0.7, r: 0, o: 1, vx: 0, vy: 0, vr: 0,
  t: 1, dur: 0, ease: 'out' as Ease, from: { x: 0, y: 0, s: 1, r: 0 }, to: { x: 0, y: 0, s: 1, r: 0 },
  path: null as null | ((u: number) => Pose),
})

/** Keeps swinging spots away from the screen edges. */
const inside = (x: number) => Math.max(130, Math.min(260, x))

export class CaveEngine {
  /** Told about each thump and crack at the moment it is seen. */
  onSound: (name: SoundName) => void = () => {}

  private clock = 0
  private last = 0
  private raf = 0
  private still: boolean
  private queue: { t: number; fn: () => void }[] = []

  private open = CRACKS.map(() => 0) // how far each crack is drawn now
  private goal = CRACKS.map(() => 0) // how far it should be
  private drawn = CRACKS.map(() => -1)
  private grow = CRACKS.map(() => ({ s: 0, v: 0 })) // flowers
  private light = 0
  private looks: Look[] = []
  private current = -1
  private art = MURAL.map(([x, y]) => ({ x, y, s: 1, o: 0 }))
  private lamp = { x: BIG.x, y: BIG.y }
  private hand = { x: 0, y: 0, until: 0 } // the player's finger leads the torch until then
  private shake = 0
  private flash = 0
  private fall = -1 // seconds since the wall fell, or -1
  private fallDrawn = NaN
  private cam = { ...HOME }
  private camGoal = { ...HOME }
  private sign = { y: -330, v: 0, goal: 0, a: 0.05, av: 0 }
  private block = newBlock()
  private pop = { t: 9, x: 195, y: 300 }
  private hold = 0 // seconds left of the world standing still
  private shine = { t: 9, x: 195, y: 300 }
  private tail = 0
  private endLaunch: (() => void) | null = null

  private one: Record<string, Element>
  private many: Record<string, Element[]>
  private launchParts: LaunchParts
  private cut = -1 // the last stop-motion picture
  private shards
  private folds
  private casts
  private chips
  private puffs
  private motes
  private trails
  private bats

  constructor(root: HTMLElement, opts: { reducedMotion: boolean }) {
    this.still = opts.reducedMotion
    const all = (name: string) => [...root.querySelectorAll(`[data-${name}]`)]
    const first = (name: string) => {
      const el = all(name)[0]
      if (!el) throw new Error(`The cave drawing has no data-${name}`)
      return el
    }
    this.one = Object.fromEntries(['cam', 'rays', 'wall', 'cracks', 'dark', 'tint', 'marks', 'behind', 'flash', 'slab', 'block', 'batbox', 'base'].map((k) => [k, first(k)]))
    this.many = Object.fromEntries(['near', 'wave', 'glow', 'crack', 'beam', 'sprout', 'poptext', 'head', 'painting', 'glint'].map((k) => [k, all(k)]))
    this.launchParts = findLaunchParts(first, all)

    this.shards = all('shard').map((n) => {
      const [x, y] = n.getAttribute('data-shard')!.split(',').map(Number)
      return { n, x, y, delay: Math.hypot(x - 195, y - 460) / 560, vx: (x - 195) * 0.4, spin: ((x * 7 + y * 13) % 180) - 90 }
    })
    // Each fold gets a clear sheet on top of it: warm when it faces the torch, dark when it turns away.
    this.folds = this.shards.flatMap(({ n, x, y }) => [...n.querySelectorAll('path')].map((path) => {
      const d = path.getAttribute('d')!, sheet = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      set(sheet, 'd', d); set(sheet, 'data-fold', 1)
      n.append(sheet)
      return { ...readFold(d, x, y), n: sheet }
    }))
    this.casts = all('cast')
    this.chips = all('chip').map((n) => ({
      n, shape: n.getAttribute('d')!, fill: n.getAttribute('fill')!,
      on: false, wait: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, hits: 0, rest: 0, floor: 700,
    }))
    this.puffs = all('puff').map((n) => ({ n, t: 9, x: 0, y: 0, size: 1 }))
    this.trails = all('trail').map((n) => ({ n, t: 9, x: 0, y: 0 }))
    this.motes = all('mote').map((n, i) => ({ n, x: 30 + ((i * 71) % 330), s: i * 0.7, v: 8 + (i % 5) * 2 }))
    this.bats = all('bat').map((n, i) => ({
      n, wing: n.querySelector('[data-wing]')!,
      hx: i ? 350 : 46, hy: i ? 292 : 340, dir: i ? -1 : 1, fly: 9,
    }))

    for (const q of [...this.chips, ...this.puffs, ...this.trails]) fade(q.n, 0)

    if (this.still) this.settle()
    else {
      this.paint()
      this.wake()
    }
  }

  // ---- What the app can ask for ----

  /** Draws saved progress at once. `open` shows the cave after the launch. */
  setSolved(solved: boolean[], open = false): void {
    this.goal = CRACKS.map((_, i) => (solved[i] ? 1 : 0))
    if (open) this.fall = OPEN
    this.settle()
    this.wake()
  }

  /** Paints the day's pictures. Finished ones wait in the mural, later ones stay hidden. */
  setPaintings(looks: Look[], current: number): void {
    this.looks = looks
    this.many.painting.forEach((n, i) => { n.innerHTML = looks[i] ? PICTURE_ART[looks[i].picture] : '' })
    this.lookAt(current)
    this.art = this.art.map((_, i) => this.artGoal(i))
    this.paint()
    this.wake()
  }

  /** Moves the light and the big painting to another question. -1 leaves only the mural. */
  lookAt(current: number): void {
    this.current = current
    const light = this.looks[current]?.light
    if (light) for (const n of [this.one.tint, this.one.wall, ...this.many.near]) css(n, '--light', light)
    // The next painting starts in the middle, a little small, and grows into place.
    if (this.art[current]) this.art[current] = { ...BIG, s: BIG.s * 0.85, o: 0 }
    if (this.still) this.settle()
    else this.wake()
  }

  /** The player tapped the wall. Small on purpose: only right answers get the big effects. */
  knock(x: number, y: number): void {
    if (this.still || this.block.on || this.fall >= 0) return
    this.onSound('knock')
    this.torch(x, y)
    this.shake = Math.max(this.shake, 1.6)
    this.puff(x, y, 0.8)
    for (let i = 0; i < 3; i++) this.chip(x, y, 0, 0.5)
    for (const b of this.bats) if (b.fly > 1 && Math.hypot(b.hx - x, b.hy - y) < 60) b.fly = 0
  }

  /** The light follows the finger or mouse for a moment, then goes back. */
  torch(x: number, y: number): void { this.hand = { x, y, until: this.clock + 1.6 }; this.wake() }

  /** A try that doesn't end the question. The wall answers at once, and the player can go on typing. */
  tryWord({ right, crack, points }: { right: boolean; crack: number; points: number }): void {
    this.onSound(right ? 'hit' : 'miss')
    if (right) this.goal[crack] = HIT_DEPTH[0]
    if (this.still) { this.settle(); return }
    const pts = CRACKS[crack].p, [x, y] = pts[Math.floor(pts.length * 0.38)]
    this.shake = right ? 5 : 2
    this.puff(x, y, right ? 1.4 : 0.8)
    if (right) {
      this.flash = 0.1
      this.showPop(String(points), BIG.x, BIG.y + 20) // the crack may be behind the sign
      for (let c = 0; c < 6; c++) this.chip(x, y, c * 0.012, 1.2)
    }
    this.wake()
  }

  /** Throws the answer that counts at the wall. Ends when the sign starts to come back. */
  throwAnswer(t: Throw): Promise<void> {
    if (this.still) {
      this.goal[t.crack] = 1
      this.onSound('crack')
      this.settle()
      return Promise.resolve()
    }
    const el = this.one.block as HTMLElement
    el.textContent = t.word
    el.style.fontSize = `${Math.max(13, Math.min(23, 400 / t.word.length))}px`
    this.block = { ...newBlock(), on: true }
    this.liftSign()
    this.move(195, 640, 1.05, 0, FLIGHT, 'out')

    const end = this.crackOpen(t, FLIGHT)
    return new Promise((done) => {
      this.after(end, () => {
        this.block.on = false
        this.camGoal = { ...HOME }
        done()
        this.dropSign(0.9)
      })
    })
  }

  /** Lifts the sign away, lets the app change its words, then drops it back. */
  swapSign(change: () => void): Promise<void> {
    if (this.still) { change(); return Promise.resolve() }
    this.liftSign()
    return new Promise((done) => this.after(SWAP, () => { change(); this.dropSign(-0.9); done() }))
  }

  /** To the next room: the camera goes in through the wall, the room changes in the dark, and the sign drops there. */
  walkOn(change: () => void): Promise<void> {
    if (this.still) { change(); return Promise.resolve() }
    this.liftSign()
    this.camGoal = { z: 2.1, x: BIG.x, y: BIG.y + 30 }
    return new Promise((done) => this.after(WALK, () => {
      change()
      this.cam = { ...HOME }
      this.camGoal = { ...HOME }
      this.dropSign(-0.9)
      done()
    }))
  }

  hideSign(): void {
    this.liftSign()
    if (this.still) this.settle()
  }

  /** The wall falls and the rocket goes. */
  launch(): Promise<void> {
    this.hideSign()
    if (this.still) { this.fall = OPEN; this.settle(); return Promise.resolve() }
    return new Promise((done) => {
      this.endLaunch = done
      this.after(0.3, () => {
        this.onSound('rumble')
        this.shake = 4
        this.camGoal = { z: 1.12, x: 195, y: 470 }
        for (let i = 0; i < 10; i++) this.chip(50 + i * 32, 200 + (i % 3) * 90, i * 0.06, 0.5)
      })
      this.after(0.75, () => { this.shake = 7; this.startle() })
      this.after(1.2, () => { this.shake = 11 })
      this.after(1.5, () => { this.onSound('fall'); this.fall = 0; this.flash = 0.5; this.shake = 12; this.camGoal = { ...HOME } })
      ;['3', '2', '1'].forEach((n, i) => this.after(3.2 + i * 0.6, () => { this.onSound('count'); this.showPop(n, 195, 300); this.shake = 1.5 }))
      this.after(4.6, () => { this.onSound('liftoff'); this.shake = 9; this.flash = 0.25 })
      this.after(5, () => { this.shake = 12 })
      this.after(5.6, () => { this.shake = 7 })
      this.after(9.1, () => this.finishLaunch())
    })
  }

  skipLaunch(): void {
    if (!this.endLaunch) return
    this.onSound('hush')
    this.queue = []
    this.fall = OPEN
    this.settle()
    this.finishLaunch()
  }

  destroy(): void {
    cancelAnimationFrame(this.raf)
    this.still = true // nothing may start it again
    this.queue = []
  }

  // ---- Small building blocks ----

  private after(seconds: number, fn: () => void) { this.queue.push({ t: this.clock + seconds, fn }); this.wake() }

  /** Starts drawing again if the cave had stopped. */
  private wake() {
    if (this.still || this.raf) return
    this.last = 0
    this.raf = requestAnimationFrame(this.tick)
  }

  private finishLaunch() { this.endLaunch?.(); this.endLaunch = null }

  /** Far enough for the tallest sign: one with a full story hangs low. */
  private liftSign() { this.sign.goal = Math.min(SIGN_UP, -(this.one.slab as HTMLElement).offsetHeight - 90); this.wake() }

  private dropSign(swing: number) { this.sign.goal = 0; this.sign.av = swing; this.wake() }

  /** Jumps to the end of every movement and draws once. */
  private settle() {
    this.open = [...this.goal]
    this.art = this.art.map((_, i) => this.artGoal(i))
    this.lamp = { x: BIG.x, y: BIG.y }
    this.grow = this.goal.map((v) => ({ s: v, v: 0 }))
    this.light = this.lit()
    this.shake = this.flash = 0
    this.camGoal = { ...HOME }
    this.cam = { ...HOME }
    this.sign = { ...this.sign, y: this.sign.goal, v: 0, a: 0, av: 0 }
    this.block.on = false
    this.paint()
  }

  private artGoal(i: number) {
    if (i === this.current) return { ...BIG, o: 0.95 }
    const [x, y] = MURAL[i]
    const done = this.goal[i] >= 1, passed = this.current < 0 || i < this.current
    return { x, y, s: 0.86, o: !this.looks[i] ? 0 : done ? 0.95 : passed ? 0.35 : 0 }
  }

  private move(x: number, y: number, s: number, r: number, dur: number, ease: Ease) {
    const b = this.block
    Object.assign(b, { path: null, from: { x: b.x, y: b.y, s: b.s, r: b.r }, to: { x, y, s, r }, t: 0, dur, ease })
  }
  private follow(dur: number, path: (u: number) => Pose) { Object.assign(this.block, { path, t: 0, dur }) }

  private chip(x: number, y: number, wait: number, power: number, fill?: string, shape?: string) {
    const c = this.chips.find((q) => !q.on)
    if (!c) return
    const angle = Math.random() * 6.28, force = power * (60 + Math.random() * 130)
    set(c.n, 'fill', fill ?? c.fill)
    set(c.n, 'd', shape ?? c.shape)
    Object.assign(c, {
      on: true, wait, x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 90,
      r: 0, vr: (Math.random() - 0.5) * 700, hits: 0, rest: 0, floor: 690 + Math.random() * 22,
    })
  }
  private puff(x: number, y: number, size: number) {
    const q = this.puffs.find((k) => k.t > 1)
    if (q) Object.assign(q, { t: 0, x, y, size })
    this.cut = -1 // a tap or a hit shows at once, not at the next picture
  }
  private startle() { for (const b of this.bats) if (b.fly > 1) b.fly = 0 }
  private showPop(label: string, x: number, y: number) {
    this.many.poptext[2].textContent = label
    this.pop = { t: 0, x: Math.max(80, Math.min(310, x)), y }
  }

  private hit(t: Throw, k: number, x: number, y: number) {
    this.onSound(k === HITS - 1 ? 'crack' : 'hit')
    this.shake = 5 + k * 4
    this.flash = 0.1 + k * 0.1
    this.goal[t.crack] = HIT_DEPTH[k]
    this.puff(x, y, 1 + k * 0.6)
    this.startle()
    if (k === HITS - 1) {
      this.showPop(String(t.points), x, y - 26)
      if (t.points === RARE) { this.hold = RARE_HOLD; this.shine = { t: 0.3, x, y } } // the crystals are already bright while the world stands still
    }
    for (let c = 0; c < 5; c++) this.chip(x, y, c * 0.012, 1 + k * 0.3)
  }

  // ---- The throws. Each returns the time it ends. ----

  private crackOpen(t: Throw, start: number): number {
    const pts = CRACKS[t.crack].p
    const spot = (k: number) => pts[Math.min(pts.length - 1, Math.floor(pts.length * (0.08 + k * 0.3)))]
    const { shape, colours } = CONFETTI[t.style]
    let at = start

    if (t.style === 'smash') {
      for (let k = 0; k < HITS; k++) {
        const [x, y] = spot(k), side = k % 2 ? 1 : -1, wind = k ? 0.2 : 0.14
        this.after(at, () => {
          this.move(inside(x + side * 74), y + 104, k ? 1.25 : 1.05, side * 16, wind, 'out')
          this.camGoal = { z: 1.05 + k * 0.05, x, y: y + 40 }
        })
        this.after(at + wind, () => this.move(x, y, 0.95, -side * 6, 0.07, 'in'))
        this.after(at + wind + 0.07, () => this.hit(t, k, x, y))
        at += wind + 0.1
      }
    } else if (t.style === 'pinball') {
      for (let k = 0; k < HITS; k++) {
        const [x, y] = spot(k)
        const bx = k ? 312 : 72, by = y + 150 - k * 50
        this.after(at, () => { this.move(bx, by, 0.8, k ? 12 : -12, 0.13, 'line'); this.tail = 0.3 })
        this.after(at + 0.13, () => { this.shake = 3; this.puff(bx, by, 0.8) })
        at += 0.14
        this.after(at, () => {
          this.move(x, y, 1.05, 0, 0.1, 'line')
          this.tail = 0.2
          this.camGoal = { z: 1.04 + k * 0.04, x, y: y + 40 }
        })
        this.after(at + 0.1, () => this.hit(t, k, x, y))
        at += 0.13
      }
    } else if (t.style === 'meteor') {
      for (let k = 0; k < HITS; k++) {
        const [x, y] = spot(k), turn = 0.26 - k * 0.06, radius = 128 - k * 8
        this.after(at, () => {
          const { x: sx, y: sy } = this.block
          this.tail = turn + 0.2
          this.camGoal = { z: 1.03 + k * 0.05, x: 195, y: 440 }
          this.follow(turn, (u) => {
            const w = k * 2.1 + u * u * 4.2 + 1.57, m = clamp(u * 4)
            const px = 195 + Math.cos(w) * radius, py = 430 + Math.sin(w) * radius * 0.8
            return { x: sx + (px - sx) * m, y: sy + (py - sy) * m, s: 0.8 + 0.25 * Math.sin(w), r: Math.sin(w) * 14 }
          })
        })
        this.after(at + turn, () => this.move(x, y, 1.1, 0, 0.07, 'in'))
        this.after(at + turn + 0.07, () => {
          this.hit(t, k, x, y)
          for (let c = 0; c < 3; c++) this.chip(x, y, 0, 1.4, colours[c % 3], SHAPES.star)
        })
        at += turn + 0.09
      }
    } else {
      const each = 0.22, dur = each * HITS, n = pts.length - 1, [x0, y0] = spot(0)
      this.after(at, () => this.move(x0, y0, 0.8, 0, 0.11, 'out'))
      at += 0.11
      this.after(at, () => {
        this.camGoal = { z: 1.12, x: x0, y: y0 + 60 }
        this.follow(dur, (u) => {
          const f = (0.08 + u * 0.92) * n, i = Math.floor(f), m = f - i
          const a = pts[i], b = pts[Math.min(n, i + 1)]
          const x = a[0] + (b[0] - a[0]) * m, y = a[1] + (b[1] - a[1]) * m
          this.goal[t.crack] = Math.max(this.goal[t.crack], 0.2 + u * 0.8)
          this.shake = 3.4
          if (Math.random() < 0.4) this.chip(x, y, 0, 1.1, Math.random() < 0.5 ? '#ffd257' : undefined)
          return { x: x + Math.sin(this.clock * 90) * 3, y: y + Math.cos(this.clock * 77) * 3, s: 0.85, r: Math.sin(this.clock * 60) * 7 }
        })
      })
      for (let k = 0; k < HITS; k++) {
        const [x, y] = pts[Math.floor(n * [0.5, 0.98][k])]
        this.after(at + each * (k + 1) - 0.02, () => this.hit(t, k, x, y))
      }
      at += dur + 0.02
    }

    this.after(at, () => {
      const b = this.block
      b.on = false
      for (let c = 0; c < 14; c++) this.chip(b.x, b.y, c * 0.006, 2, c % 4 ? colours[c % 3] : undefined, c % 4 ? shape : undefined)
      this.puff(b.x, b.y, 2.4)
      this.goal[t.crack] = 1
    })
    return at + AFTER_CRACK - (t.points === RARE ? RARE_HOLD : 0) // the pause doesn't make the wait longer
  }

  // ---- Every frame: change the numbers, then draw them ----

  private tick = (now: number) => {
    // A slow phone gets several small steps per picture, so it plays at the same speed as a fast one.
    const passed = Math.min(0.27, this.last ? (now - this.last) / 1000 : 0.016)
    const steps = Math.max(1, Math.ceil(passed / 0.034))
    this.last = now
    for (let i = 0; i < steps; i++) this.step(passed / steps)
    this.paint()
    this.raf = this.quiet() ? 0 : requestAnimationFrame(this.tick)
  }

  /** True when everything has arrived. The differences left are too small to see. */
  private quiet(): boolean {
    const s = this.sign, near = (a: number, b: number, by: number) => Math.abs(a - b) < by
    const led = this.clock < this.hand.until
    return !this.queue.length && !this.block.on && !led && this.tail <= 0 && this.shake < 0.05 && this.flash < 0.004
      && (this.fall < 0 || this.fall === OPEN) && near(s.y, s.goal, 0.3) && near(s.v, 0, 1) && near(s.a, 0, 0.0008) && near(s.av, 0, 0.004)
      && near(this.cam.z, this.camGoal.z, 0.0006) && near(this.lamp.x, BIG.x, 0.5) && near(this.lamp.y, BIG.y, 0.5)
      && this.open.every((v, i) => v === this.goal[i]) && near(this.light, this.lit(), 0.004)
      && this.grow.every((g, i) => near(g.s, this.goal[i] >= 1 ? 1 : 0, 0.01) && near(g.v, 0, 0.05))
      && this.bats.every((b) => b.fly >= 1) && this.pop.t > 1 && this.shine.t > 1
      && this.chips.every((c) => !c.on) && this.puffs.every((q) => q.t === 9) && this.trails.every((q) => q.t === 9)
      && this.art.every((a, i) => { const to = this.artGoal(i); return near(a.s, to.s, 0.004) && near(a.x, to.x, 0.3) && near(a.y, to.y, 0.3) && near(a.o, to.o, 0.01) })
  }

  /** How bright the cave should be. */
  private lit() { return this.fall >= 0 ? 1 : this.goal.reduce((a, b) => a + b, 0) / CRACKS.length }

  private step(dt: number) {
    if (this.hold > 0) { this.hold -= dt; return }
    const ease = (rate: number) => Math.min(1, dt * rate)
    this.clock += dt

    const due = this.queue.filter((e) => e.t <= this.clock).sort((a, b) => a.t - b.t)
    this.queue = this.queue.filter((e) => e.t > this.clock)
    for (const e of due) e.fn()

    this.open = this.open.map((v, i) => Math.min(this.goal[i], v + dt * 4.5))
    this.light += (this.lit() - this.light) * ease(6)
    this.art.forEach((a, i) => {
      const to = this.artGoal(i)
      for (const k of ['x', 'y', 's', 'o'] as const) a[k] += (to[k] - a[k]) * ease(5)
    })
    const led = this.clock < this.hand.until
    // A flying answer carries the light. Otherwise the player's finger does.
    const to = this.block.on ? this.block : led ? this.hand : BIG, rate = ease(to === BIG ? 3 : 9)
    this.lamp.x += (to.x - this.lamp.x) * rate
    this.lamp.y += (to.y - this.lamp.y) * rate
    this.shake *= Math.exp(-dt * 6.5)
    this.flash *= Math.exp(-dt * 4)
    this.cam.z += (this.camGoal.z - this.cam.z) * ease(6)
    this.cam.x += (Math.max(140, Math.min(250, this.camGoal.x)) - this.cam.x) * ease(6)
    this.cam.y += (this.camGoal.y - this.cam.y) * ease(6)
    this.grow.forEach((g, i) => {
      g.v += ((this.goal[i] >= 1 ? 1 : 0) - g.s) * 90 * dt - g.v * 7 * dt
      g.s += g.v * dt
    })
    const s = this.sign
    s.v += (s.goal - s.y) * 300 * dt - s.v * (s.goal ? 32 : 20) * dt
    s.y += s.v * dt
    s.av += -s.a * 38 * dt - s.av * 4.5 * dt
    s.a += s.av * dt * 0.35
    this.pop.t += dt * 1.15
    this.shine.t += dt * 2
    this.bats.forEach((b, i) => { b.fly += dt / (2.4 + i * 0.5) })
    this.stepBlock(dt)
    this.stepBits(dt)

    if (this.fall >= 0 && this.fall < OPEN) {
      const was = this.fall
      this.fall += dt
      if (was < 1.3 && Math.floor(was * 10) !== Math.floor(this.fall * 10)) {
        this.puff(40 + Math.random() * 310, 690, 3.2)
        this.shake = 5
      }
      if (this.fall > LAUNCH_SECONDS) this.fall = OPEN
    }
  }

  private stepBlock(dt: number) {
    const b = this.block
    if (!b.on) { this.tail = 0; return } // no word, no tail. Otherwise the cave would never rest
    if (b.free) {
      b.t += dt
      b.o = clamp((0.6 - b.t) / 0.2) // gone before the sign comes back
      b.vy += 1100 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.r += b.vr * dt
      if (b.y > 800) b.on = false
    } else if (b.t < b.dur) {
      b.t += dt
      const u = Math.min(1, b.t / b.dur)
      if (b.path) {
        Object.assign(b, b.path(u))
        if (u === 1) b.path = null
      } else {
        const e = b.ease === 'line' ? u : b.ease === 'in' ? u * u : 1 - (1 - u) ** 3
        for (const k of ['x', 'y', 's', 'r'] as const) b[k] = b.from[k] + (b.to[k] - b.from[k]) * e
      }
    }
    if (this.tail > 0) {
      this.tail -= dt
      const q = this.trails.find((k) => k.t > 1)
      if (q) Object.assign(q, { t: 0, x: b.x, y: b.y })
    }
  }

  /** The outline of crack `i`: thin at the ends, and grown from the top. */
  private outline(i: number, extra: number): string {
    const { w: width, p } = CRACKS[i], n = p.length, left: string[] = [], right: string[] = []
    p.forEach((q, k) => {
      const s = k / (n - 1), grown = clamp((this.open[i] * 1.7 - s) / 0.7)
      const u = p[Math.max(0, k - 1)], v = p[Math.min(n - 1, k + 1)], len = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      const taper = Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, s))) ** 0.7
      const w = (grown * (width * taper * q[2] + extra)) / 2
      const nx = (-(v[1] - u[1]) / len) * w, ny = ((v[0] - u[0]) / len) * w
      left.push(`${(q[0] + nx).toFixed(1)} ${(q[1] + ny).toFixed(1)}`)
      right.unshift(`${(q[0] - nx * 0.8).toFixed(1)} ${(q[1] - ny * 0.8).toFixed(1)}`)
    })
    return `M${[...left, ...right].join('L')}Z`
  }

  private paint() {
    const picture = Math.floor(this.clock * PICTURES)
    const rest = this.quiet()
    if (rest) this.lamp = { ...TORCH_HOME }
    const cut = picture !== this.cut || rest // the last picture before a rest shows where everything ended
    this.cut = picture
    if (cut) this.paintPaper()
    const t = this.clock, k = this.shake < 0.05 ? 0 : this.shake, { cam, one, many } = this
    const fallen = Math.max(0, this.fall)
    const gone = this.fall < 0 ? 0 : Math.min(1, this.fall / 0.3)
    const fly = smooth((fallen - 0.9) / 1.2)

    CRACKS.forEach((_, i) => {
      if (this.open[i] === this.drawn[i]) return
      this.drawn[i] = this.open[i]
      set(many.crack[i], 'd', this.open[i] ? this.outline(i, 0) : 'M0 0')
      set(many.glow[i], 'd', this.open[i] ? this.outline(i, 5) : 'M0 0')
    })

    // Camera, and the near rocks that slide past as we leave the cave.
    css(one.cam, 'transform', `translate(${F(195 + Math.sin(t * 71) * k * 0.5)}px,${F(460 + Math.cos(t * 57) * k * 0.4)}px) scale(${cam.z.toFixed(4)}) translate(${F(-195 - (cam.x - 195) * (cam.z - 1) * 3)}px,${F(-460 - (cam.y - 460) * (cam.z - 1) * 3)}px)`)
    const near = `translate(${F(195 + Math.sin(t * 0.55) * 3 - (cam.x - 195) * (cam.z - 1))}px,${F(460 + Math.sin(t * 0.8) * 1.5)}px) scale(${F(1 + 2.4 * fly * fly)}) translate(-195px,-460px)`
    for (const n of many.near) {
      css(n, 'transform', near)
      css(n, 'opacity', F(1 - smooth(fly * 1.6 - 0.6)))
      css(n, 'visibility', fly > 0.99 ? 'hidden' : 'visible')
    }
    set(one.batbox, 'opacity', F(1 - fly))
    set(one.base, 'transform', `translate(0 ${F(150 * fly)})`)
    for (const n of many.head) css(n, 'opacity', F(1 - fly))

    // Light and the wall.
    css(one.behind, 'visibility', this.fall < 0 ? 'hidden' : 'visible') // the wall covers it until it falls
    css(one.marks, 'visibility', gone < 1 ? 'visible' : 'hidden')
    css(one.marks, 'opacity', F(1 - gone))
    many.beam.forEach((b, i) => fade(b, this.open[i] * (0.4 + 0.09 * Math.sin(t * 0.9 + i * 2))))
    css(one.dark, 'opacity', F((1 - 0.6 * this.light) * (1 - gone)))
    css(one.tint, 'opacity', F((0.43 + (this.still ? 0 : 0.025 * Math.sin(t * 7) + 0.025 * Math.sin(t * 2.3))) * (1 - gone)))
    const lamp = `translate(${F(this.lamp.x - BIG.x)}px,${F(this.lamp.y - BIG.y)}px)`
    css(one.tint, 'transform', lamp)
    css(one.dark, 'transform', `${lamp} scale(4)`)
    css(one.flash, 'opacity', F(this.flash))
    const jolt = `translate(${F(Math.sin(t * 83) * k * 0.7)}px,${F(Math.cos(t * 67) * k * 0.4)}px)`
    css(one.wall, 'transform', jolt)
    css(one.marks, 'transform', jolt)

    if (this.fall !== this.fallDrawn) {
      this.fallDrawn = this.fall
      for (const s of this.shards) {
        const f = this.fall < 0 ? 0 : Math.max(0, this.fall - s.delay), y = 620 * f * f
        set(s.n, 'visibility', y > 780 ? 'hidden' : 'visible')
        set(s.n, 'transform', f && y < 800 ? `translate(${F(s.vx * f)} ${F(y)}) rotate(${F(s.spin * f)} ${s.x} ${s.y})` : '')
      }
    }
    if (this.fall >= 0) {
      drawLaunch(this.launchParts, fallen, t)
      set(one.rays, 'transform', `rotate(${F(t * 5)} 300 230)`)
      many.wave.forEach((n, i) => set(n, 'transform', `translate(${F(Math.sin(t * 0.9 + i * 2) * 12)} ${F(Math.sin(t * 1.3 + i) * 2)})`))
    }
    this.paintSparks()

    const slab = one.slab as HTMLElement, block = one.block as HTMLElement, b = this.block
    css(slab, 'transform', `translateY(${F(this.sign.y)}px) rotate(${this.sign.a.toFixed(4)}rad)`)
    css(block, 'visibility', b.on ? 'visible' : 'hidden')
    if (b.on) {
      block.style.opacity = String(b.o)
      block.style.transform = `translate(${F(b.x)}px,${F(b.y)}px) translate(-50%,-50%) rotate(${F(b.r)}deg) scale(${F(b.s)})`
    }
  }

  /** Everything made of loose paper, and the light on it. Runs 12 times a second. */
  private paintPaper() {
    const t = this.clock, { many } = this
    for (const f of this.folds) {
      const v = Math.round(foldLight(f, this.lamp) * 25) / 25 // steps too small to see, so most folds stay as they are
      set(f.n, 'class', v < 0 ? 'shade' : 'lit')
      fade(f.n, Math.abs(v))
    }
    const { x, y } = slide(this.lamp)
    for (const n of this.casts) css(n, 'translate', `${F(x)}px ${F(y)}px`)
    many.painting.forEach((n, i) => {
      const a = this.art[i], lit = this.goal[i] >= 1
      set(n, 'color', lit ? this.looks[i]?.light ?? CHALK : CHALK)
      fade(n, a.o)
      set(n, 'transform', `translate(${F(a.x)} ${F(a.y)}) rotate(${F(lit && !this.still ? Math.sin(t * 1.2 + i) * 3 : -3)}) scale(${F(a.s * (1 + 0.25 * (lit ? this.grow[i].s - 1 : 0)))})`)
    })
    many.sprout.forEach((n, i) => set(n, 'transform', `rotate(${F(Math.sin(t * 1.4 + i) * 4)}) scale(${F(Math.max(0, this.grow[i].s))})`))
    this.paintBats(t)
    for (const c of this.chips) {
      fade(c.n, c.on && c.wait <= 0 ? Math.max(0, 1 - c.rest * 1.5) : 0)
      if (c.on) set(c.n, 'transform', `translate(${F(c.x)} ${F(c.y)}) rotate(${F(c.r)})`)
    }
    for (const q of this.puffs) {
      fade(q.n, q.t === 9 ? 0 : 0.45 * Math.max(0, 1 - q.t))
      if (q.t !== 9) set(q.n, 'transform', `translate(${F(q.x)} ${F(q.y - q.t * 14)}) scale(${F(q.size * (0.4 + q.t * 1.8))})`)
    }
    for (const m of this.motes) {
      const h = (t * m.v + m.s * 90) % 460
      fade(m.n, this.light * 0.85 * Math.sin((Math.PI * h) / 460))
      set(m.n, 'cx', F(m.x + Math.sin(t * 0.6 + m.s) * 12))
      set(m.n, 'cy', F(700 - h))
    }
  }

  private paintBats(t: number) {
    this.bats.forEach((b, i) => {
      const flying = b.fly < 1, u = b.fly
      const reach = flying ? Math.sin(Math.PI * Math.min(1, u * 1.05)) : 0
      const x = b.hx + b.dir * reach * 250 + (flying ? Math.sin(u * 9) * 24 : 0)
      const y = b.hy - (flying ? Math.sin(u * 6.28) * 120 : 0)
      set(b.n, 'transform', `translate(${F(x)} ${F(y)}) rotate(${F(flying ? Math.sin(u * 14) * 14 : 180 + Math.sin(t * 1.1 + i) * 5)})`)
      set(b.wing, 'transform', `scale(${flying ? 1 : 0.3} ${F(flying ? Math.sin(t * 32) : 1)})`)
    })
  }

  /** Moves the chips, the dust and the word's tail. */
  private stepBits(dt: number) {
    for (const c of this.chips) {
      if (!c.on) continue
      if (c.wait > 0) { c.wait -= dt; continue }
      c.vy += 1000 * dt
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.r += c.vr * dt
      if (c.y > c.floor) {
        c.y = c.floor
        if (!c.hits) this.puff(c.x, c.floor, 0.7)
        c.hits++
        c.vy *= -0.34
        c.vx *= 0.5
        c.vr *= 0.4
      }
      if (c.hits > 3) { c.vx = c.vy = c.vr = 0; c.rest += dt }
      if (c.rest > 0.7) c.on = false
    }
    for (const q of this.puffs) if (q.t !== 9) q.t = q.t > 1 ? 9 : q.t + dt * 1.6
    for (const q of this.trails) if (q.t !== 9) q.t = q.t > 1 ? 9 : q.t + dt * 2.6
  }

  /** The word's tail and the number that pops up. They follow the word, so they are smooth. */
  private paintSparks() {
    const { t: age, x: gx, y: gy } = this.shine
    this.many.glint.forEach((n, i) => {
      const size = age < 1 ? Math.sin(Math.PI * age) * [1, 0.55, 0.7][i] : 0
      fade(n, size > 0.02 ? 1 : 0)
      if (size) set(n, 'transform', `translate(${F(gx + [0, 58, -46][i])} ${F(gy + [0, -40, 52][i])}) rotate(${F(age * 40)}) scale(${F(size)})`)
    })
    for (const q of this.trails) {
      fade(q.n, q.t < 1 ? 0.6 * (1 - q.t) : 0)
      if (q.t >= 1) continue
      set(q.n, 'cx', F(q.x))
      set(q.n, 'cy', F(q.y))
      set(q.n, 'r', F(Math.max(0, 15 * (1 - q.t * 0.7))))
    }
    const u = this.pop.t, n = this.many.poptext[2]
    if (u > 1) { set(n, 'opacity', 0); return }
    const size = u < 0.18 ? 0.3 + (u / 0.18) * 1.4 : 1.4 + 0.3 * Math.exp(-(u - 0.18) * 14)
    set(n, 'opacity', F(u > 0.6 ? (1 - u) / 0.4 : 1))
    set(n, 'transform', `translate(${F(this.pop.x)} ${F(this.pop.y - u * 34)}) scale(${F(size)})`)
  }
}
