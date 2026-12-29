import { drawEarth, drawLamp, drawSky, layersOf, PM, type Glint } from './earth'
import { isPose, sprite } from './golem'
import { box, canvas, hash, type Ctx } from './pixels'

type Ease = (p: number) => number
export const outOf: Ease = (p) => 1 - (1 - p) ** 3
export const fallIn: Ease = (p) => p * p
const inOut: Ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2)

interface Bit { x: number; y: number; vx: number; vy: number; s: number; c: string; t: number }
interface Rock { x: number; y: number; vx: number; vy: number; z: number; r: number; k: number; a: number; w: number; pal: string[]; t: number; gone: number }
interface Blow { x: number; y: number; at: number; ok: boolean; high: number; seed: number; land?: boolean }
/** The six cards as weights on springs, so a hit travels down the stack. */
interface Chain { p: number; at: number; x: number[]; v: number[]; a: number[]; s: number[]; done?: boolean }

/** How the world touches the page around it. */
export interface Hooks {
  /** Width of the stack of cards in px, or 0 when it isn't on screen. */
  width(): number
  /** The kick of a blow, in px. */
  lift(px: number): void
  card(place: number, y: number, turn: number): void
  depth(metres: number): void
  /** The screen changed size and the ground was drawn again. */
  resized(): void
}

/** One place, drawn small and shown big: the street, the ground under it, the digger and everything that flies. */
export function makeWorld(back: HTMLCanvasElement, front: HTMLCanvasElement, hooks: Hooks, stories: number) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const B = back.getContext('2d')!, F = front.getContext('2d')!
  let low: HTMLCanvasElement, L: Ctx, earth: HTMLCanvasElement, sky: HTMLCanvasElement, glow: Glint[] = [], dpr = 1
  let gone = false, moving = 0
  const lamp = drawLamp(), LAYERS = layersOf(stories)
  const world = {
    calm,
    /** Screen px for one drawn pixel, and the size of the drawing. */
    S: 3, W: 0, H: 0, mid: 0,
    /** Metres down, and the row where the digger stands. */
    depth: 0, stand: 0,
    shake: 0, kick: 0, stop: 0, fast: 1,
    digging: false, entering: false,
    hero: { mode: 'home', pose: '', hop: 0, off: 0 },
    bits: [] as Bit[], rocks: [] as Rock[], pops: [] as { x: number; y: number; s: string; c: string; t: number }[],
    blow: null as Blow | null, goal: null as number | null, wave: null as { y: number; at: number; amp: number } | null, chain: null as Chain | null,
  }
  const tween = (ms: number, f: (p: number) => void, e: Ease = inOut): Promise<void> =>
    new Promise((done) => {
      if (calm) { f(1); done(); return }
      let p = 0, prev = 0
      moving++
      const go = (n: number) => {
        if (gone) return // the page is gone, so nothing after this should happen
        p = Math.min(1, p + (Math.min(100, n - (prev || n)) * world.fast) / ms)
        prev = n
        f(e(p))
        if (p < 1) requestAnimationFrame(go)
        else { moving--; done() }
      }
      requestAnimationFrame(go)
    })
  const travel = (d: number, s: number, ms: number, e?: Ease) => {
    const a = world.depth, b = world.stand
    return tween(ms, (p) => { world.depth = a + (d - a) * p; world.stand = b + (s - b) * p }, e)
  }
  const wait = (ms: number) => tween(ms, () => {})

  // x is the middle, y is the ground.
  function drawHero(c: Ctx, x: number, y: number, k: number, t: number) {
    const m = world.hero.pose || world.hero.mode,
      still = calm || (m !== 'idle' && m !== 'home'),
      p = sprite(isPose(m) ? m : 'idle', k, t % 5200 < 110 ? 1 : 0, !still && t % 1400 < 700 ? 1 : 0)
    c.drawImage(p.c, Math.round(x) - p.ox, Math.round(y) - p.oy)
  }
  function spray(x: number, y: number, cols: string[], n: number, power: number) {
    if (calm) return
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1,
        a = Math.random()
      world.bits.push({
        x: x + side * 4,
        y: y - 1 + world.depth * PM - world.stand,
        vx: side * (30 + a * 150) * power,
        vy: -(40 + (1 - a) * 170 * Math.random()) * power,
        s: 1 + Math.floor(Math.random() * 4),
        c: cols[i % cols.length],
        t: 0.35 + Math.random() * 0.4,
      })
    }
    if (world.bits.length > 220) world.bits.splice(0, world.bits.length - 220)
  }
  function strike(ok: boolean, high: number, i: number, run: number) {
    if (calm) return
    world.kick = ok ? 2.8 + run * 0.5 : 1.3
    if (ok) world.wave = { y: world.stand, at: performance.now(), amp: 2 + run * 0.4 }
    world.blow = { x: world.mid + 32, y: world.stand, at: performance.now(), ok, high, seed: i * 7 + 3 }
    spray(world.blow.x, world.stand, ok ? ['#f3dcab', '#d9ba83', '#a87a45', '#6d4a2c'] : ['#fff2a8', '#ffb52e', '#e8743b'], ok ? 26 : 12, ok ? 1 : 0.7)
  }
  function drawBlow(n: number, under: boolean) {
    if (!world.blow) return
    const { x, y, ok, high, seed } = world.blow,
      age = n - world.blow.at
    if (age > 420) {
      world.blow = null
      return
    }
    if (under) {
      if (age < 110) {
        const R = (age < 55 ? 25 : 18) * (ok ? 1 : 0.62)
        for (let b = -26; b < 5; b++)
          for (let a = -26; a < 27; a++) {
            const r = Math.hypot(a, b),
              ray = Math.abs(Math.cos(Math.atan2(b, a) * 4)) ** 5,
              edge = R * (0.34 + 0.66 * ray * (Math.abs(a) > Math.abs(b) * 1.5 ? 1 : 0.8))
            if (r < edge) box(F, r < edge * 0.62 && age < 55 ? '#fffbe8' : r < edge * 0.8 ? '#ffd76a' : '#f0862b', x + a, y - 1 + b, 1, 1)
          }
      }
      return
    }
    if (ok && world.stop) {
      const grow = Math.min(1, age / 55),
        edge = hooks.width() / world.S / 2 - 3
      F.fillStyle = '#4a2413'
      for (let k = 0; k < 5; k++) {
        let cx = x,
          cy = y + 1
        const turn = [-2.6, -0.9, 0.1, 1, 2.2][k],
          len = [26, 15, 14, 13, 10][k] * grow
        for (let q = 0; q < len; q++) {
          if (hash(q >> 1, seed + k) > 0.42) cy += 1
          else cx += Math.sign(turn)
          if (Math.abs(turn) > 1.5) cx += Math.sign(turn)
          if (cy > y + high - 2 || Math.abs(cx - world.mid) > edge) break
          F.fillRect(Math.round(cx), Math.round(cy), q < 5 ? 2 : 1, 1)
          if (Math.abs(turn) > 1.5) F.fillRect(Math.round(cx - Math.sign(turn)), Math.round(cy), 1, 1)
        }
      }
    }
    if (age < 55) return
    const v = Math.min(1, (age - 55) / 340),
      run = 8 + (1 - (1 - v) ** 3) * (world.blow.land ? 8 : ok ? 46 : 22)
    for (let k = 0; k < 5; k++)
      for (const side of [-1, 1]) {
        const z = Math.round((ok ? 6 : 4) * (1 - v) * (1 - k * 0.13))
        if (z > 0) box(F, k % 2 ? '#c79a5d' : '#ecd3a2', x + side * (run - k * 5) - z / 2, y - z + (k % 2) - v * 3, z, z)
      }
  }
  /* ---------- Physics: loose pieces have weight, bounce, roll and pile up, and the cards pass a hit down the stack like springs. ---------- */
  let crumb = 0
  const SPRINGS = [['x', 'v', 900], ['a', 's', 1100]] as const
  const CARDPAL = ['#f0d9ae', '#d2b07a', '#9a6f3f', '#3a1d10'],
    SOILPAL = LAYERS.map(l => [l[4], l[3], l[2], l[1].map(v => v * 0.5)].map(c => `rgb(${c.map(Math.round).join()})`)),
    soilAt = () => {
      let k = 0
      while (k < 4 && world.depth * PM > LAYERS[k + 1][0]) k++
      return SOILPAL[k]
    },
    CHIPS = new Map<string, HTMLCanvasElement>()
  // One broken piece, drawn once for each eighth of a turn, so it tumbles in steps like the rest of the picture.
  function chip(k: number, z: number, turn: number, pal: string[]) {
    const key = [k, z, turn, pal[1]].join()
    const seen = CHIPS.get(key)
    if (seen) return seen
    const R = z + 2,
      [c, g] = canvas(R * 2 + 1, R * 2 + 1)
    const flat = k % 2 ? 0.62 : 0.9,
      V = [0, 1, 2, 3, 4].map(j => {
        const a = (j + hash(k, j) * 0.55) * 1.2566,
          r = z * (0.8 + 0.32 * hash(j, k + 9)),
          x = Math.cos(a) * r,
          y = Math.sin(a) * r * flat,
          t = (turn * Math.PI) / 4
        return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]
      }),
      on = (x: number, y: number) =>
        V.every(([a, b], j) => {
          const [c, d] = V[(j + 1) % 5]
          return (c - a) * (y - b) - (d - b) * (x - a) >= -0.4 * z
        })
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        if (on(x, y)) box(g, !on(x, y - 1) || !on(x - 1, y) ? pal[0] : !on(x, y + 1) || !on(x + 1, y) ? pal[2] : pal[1], x + R, y + R, 1, 1)
        else if (z > 2 && (on(x, y - 1) || on(x, y + 1) || on(x - 1, y) || on(x + 1, y))) box(g, pal[3], x + R, y + R, 1, 1)
      }
    CHIPS.set(key, c)
    return c
  }
  function rubble(x: number, y: number, w: number, n: number, pal: string[], power: number, big = 5) {
    if (calm) return
    for (let i = 0; i < n; i++) {
      const off = ((i + Math.random()) / n - 0.5) * w,
        z = 2 + Math.floor(Math.random() ** 1.6 * big),
        near = 1 - Math.min(1, Math.abs(off) / 70)
      world.rocks.push({
        x: x + off,
        y: y + world.depth * PM - world.stand,
        vx: (off * 1.3 + (Math.random() - 0.5) * 70) * power,
        vy: -(50 + near * 130 * Math.random() + Math.random() * 50) * power,
        z,
        r: z * 0.8,
        k: Math.floor(Math.random() * 6),
        a: Math.random() * 8,
        w: (Math.random() - 0.5) * 26,
        pal,
        t: 0,
        gone: 0,
      })
    }
    if (world.rocks.length > 38) world.rocks.splice(0, world.rocks.length - 38)
  }
  // A blow makes everything lying on the ground jump, most of all close to it.
  function jolt(x: number, power: number) {
    const g = world.goal ?? world.depth * PM
    for (const r of world.rocks)
      if (r.y + r.r > g - 10) {
        const d = r.x - x,
          near = Math.max(0.25, 1 - Math.abs(d) / 90)
        r.vy -= power * near * (0.6 + Math.random() * 0.7)
        r.vx += Math.sign(d || 1) * power * 0.3 * near
        r.w += (Math.random() - 0.5) * 20
      }
  }
  function thump(j: number, power: number) {
    if (world.chain && j < 6) {
      world.chain.v[j] += power
      world.chain.s[j] += power * 0.11
    }
  }
  function physics(dt: number) {
    if (!dt) return
    const long = world.chain && world.chain.done,
      g = long ? world.depth * PM + 2 : (world.goal ?? world.depth * PM),
      flat = world.depth * PM - world.stand,
      open = world.digging && hooks.width() > 0 && !long,
      half = open ? hooks.width() / world.S / 2 - 1 : 17
    for (let q = 0; q < 2; q++) {
      const h = dt / 2
      for (const r of world.rocks) {
        r.t += h
        r.vy += 540 * h
        r.x += r.vx * h
        r.y += r.vy * h
        r.a += r.w * h
        const d = r.x - world.mid
        if (Math.abs(d) > half - r.r) {
          if (r.gone) r.gone += h
          else if (open || Math.abs(d) < 24) {
            r.x = world.mid + Math.sign(d) * (half - r.r)
            r.vx *= -0.5
          } else r.gone = (r.gone || 0) + h
        }
        if (r.y + r.r > g) {
          r.y = g - r.r
          if (r.vy > 0) {
            r.vy = r.vy > 45 ? r.vy * -0.36 : 0
            r.vx *= 0.74
          }
          if (Math.abs(r.vx) < 4) r.vx = 0
          r.w = (r.vx / r.r) * 1.27
        }
      }
      for (let i = 0; i < world.rocks.length; i++)
        for (let j = i + 1; j < world.rocks.length; j++) {
          const a = world.rocks[i],
            b = world.rocks[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            m = a.r + b.r
          if (Math.abs(dx) >= m || Math.abs(dy) >= m) continue
          const l = Math.hypot(dx, dy) || 0.01
          if (l >= m) continue
          const nx = dx / l,
            ny = dy / l,
            push = (m - l) * 0.4
          a.x -= nx * push
          a.y -= ny * push
          b.x += nx * push
          b.y += ny * push
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
          if (Math.abs(v) < 26) {
            const e = 0.8
            a.vx *= e
            a.vy *= e
            b.vx *= e
            b.vy *= e
            a.w *= 0.6
            b.w *= 0.6
          }
          if (v < 0) {
            a.vx += nx * v * 0.6
            a.vy += ny * v * 0.6
            b.vx -= nx * v * 0.6
            b.vy -= ny * v * 0.6
          }
        }
      if (world.chain)
        for (let j = 0; j < 6; j++)
          for (const [x, v, k] of SPRINGS) {
            const c = world.chain[x]
            world.chain[v][j] += (-k * c[j] - 13 * world.chain[v][j] + 620 * ((c[j - 1] ?? c[j]) + (c[j + 1] ?? c[j]) - 2 * c[j])) * h
          }
      if (world.chain)
        for (let j = 0; j < 6; j++) {
          world.chain.x[j] += world.chain.v[j] * h
          world.chain.a[j] += world.chain.s[j] * h
        }
    }
    world.rocks = world.rocks.filter(r => (r.gone || 0) < 0.3 && r.y - flat < world.H + 40 && r.y - flat > -70)
    if (world.chain && world.digging)
      for (let j = world.chain.at + 1; j < 6; j++) hooks.card(j, j * world.chain.p + world.chain.x[j], world.chain.a[j])
  }
  function drawRocks() {
    const flat = world.depth * PM - world.stand
    for (const r of world.rocks) {
      const c = chip(r.k, r.gone ? Math.max(1, Math.round(r.z * (1 - r.gone / 0.3))) : r.z, ((Math.round(r.a) % 8) + 8) % 8, r.pal)
      F.drawImage(c, Math.round(r.x - c.width / 2), Math.round(r.y - flat - c.height / 2))
    }
  }
  // The end of a long fall.
  function slam() {
    if (calm) return
    world.shake = 10
    world.kick = 6
    world.blow = { x: world.mid, y: world.stand, at: performance.now(), ok: true, high: 0, seed: 1, land: true }
    world.wave = { y: world.stand, at: world.blow.at, amp: 6 }
    jolt(world.mid, 190)
    rubble(world.mid, world.stand - 3, 26, 9, soilAt(), 1.25, 5)
  }
  // A right card breaks where the hammer landed.
  function snap(c: HTMLElement) {
    if (calm) return
    const w = c.offsetWidth,
      x = (world.mid + 32) * world.S - c.getBoundingClientRect().left,
      cut = [
        [0, 0],
        [-7, 22],
        [6, 45],
        [-5, 70],
        [4, 100],
      ].map(([a, b]) => `${Math.round(x + a)}px ${b}%`),
      base = c.style.transform
    for (const side of [-1, 1]) {
      const h = c.cloneNode(true) as HTMLElement
      h.className = 'card half'
      h.removeAttribute('data-id')
      h.setAttribute('aria-hidden', 'true')
      h.style.visibility = ''
      h.style.clipPath = side < 0 ? `polygon(0 0, ${cut.join(', ')}, 0 100%)` : `polygon(100% 0, ${cut.join(', ')}, 100% 100%)`
      h.style.transformOrigin = side < 0 ? `${Math.round(x * 0.6)}px 50%` : `${Math.round((x + w) / 2)}px 50%`
      c.after(h)
      tween(
        380,
        v => {
          h.style.transform = `${base} translate(${side * v * 34}px, ${Math.round(-16 * v + 130 * v * v)}px) rotate(${side * v * (side < 0 ? 9 : 24)}deg)`
          h.style.opacity = String(v > 0.6 ? (1 - v) / 0.4 : 1)
        },
        (v) => v,
      ).then(() => h.remove())
    }
  }
  function burst(x: number, y: number, w: number, cols: string[], n: number, up = 1) {
    if (calm) return
    for (let i = 0; i < n; i++)
      world.bits.push({
        x: x + (Math.random() - 0.5) * w,
        y: y + Math.random() * 8 + world.depth * PM - world.stand,
        vx: (Math.random() - 0.5) * 130,
        vy: -40 - Math.random() * 110 * up,
        s: 1 + Math.floor(Math.random() * 4),
        c: cols[i % cols.length],
        t: 0.5 + Math.random() * 0.5,
      })
    if (world.bits.length > 220) world.bits.splice(0, world.bits.length - 220)
  }

  function street(t: number, g: number) {
    const y0 = Math.round(g),
      hour = t / 1000
    box(L, '#ffd27a', world.W * 0.1, y0 - 41, 22, 22)
    box(L, '#ffd27a', world.W * 0.1 - 3, y0 - 41 + 3, 28, 16)
    box(L, '#ffd27a', world.W * 0.1 + 3, y0 - 41 - 3, 16, 28)
    for (let i = 0; i < 5; i++) {
      const x = ((i * 71 + hour * (2 + (i % 3))) % (world.W + 60)) - 40,
        y = y0 - world.H * (0.15 + hash(i, 4) * 0.17)
      box(L, '#d9a067', x, y, 34, 5)
      box(L, '#d9a067', x + 6, y - 4, 18, 4)
      box(L, '#b3774a', x + 3, y + 5, 27, 2)
    }
    for (let i = 0, x = -6; x < world.W; i++) {
      const w = 20 + Math.floor(hash(i, 11) * 16),
        h = 16 + Math.floor(hash(i, 12) * 30)
      box(L, i % 2 ? '#8a4a36' : '#77402f', x, y0 - h, w, h)
      box(L, '#a5583c', x, y0 - h, w, 2)
      if (i % 3 === 0) {
        box(L, '#1f2426', x + 4, y0 - h - 7, 8, 6)
        box(L, '#1f2426', x + 5, y0 - h - 1, 1, 1)
        box(L, '#1f2426', x + 10, y0 - h - 1, 1, 1)
      }
      for (let a = 4; a < w - 5; a += 7) for (let b = 6; b < h - 5; b += 9) box(L, hash(i + a, b) > 0.55 ? '#ffc861' : '#532a20', x + a, y0 - h + b, 3, 4)
      x += w + (hash(i, 13) > 0.6 ? 7 : 0)
    }
    // Evening light in slow beams from the sun, thinner as it goes.
    const sx = world.W * 0.1 + 11, sy = y0 - 30
    for (let i = 0; i < 4; i++) {
      const lean = 0.5 + i * 0.62 + Math.sin(hour / 7 + i * 2) * 0.05
      L.fillStyle = i % 2 ? '#ffe2a018' : '#ffe2a024'
      for (let q = 16; q < 92; q += 2) L.fillRect(Math.round(sx + q * Math.cos(lean - 1.35)), Math.round(sy + q * Math.sin(lean - 1.35)), 3 + (q >> 4), 2)
    }
    const rx = ((hour * 24) % (world.W + 90)) - 40
    box(L, '#f4c83a', rx + 3, y0 - 14, 16, 6)
    box(L, '#2f7a4c', rx, y0 - 8, 23, 6)
    box(L, '#cfeef0', rx + 14, y0 - 12, 5, 4)
    box(L, '#2a150c', rx + 2, y0 - 3, 4, 3)
    box(L, '#2a150c', rx + 17, y0 - 3, 4, 3)
  }
  let last = 0,
    skip = false,
    was = 0,
    was2 = 0,
    kickAt = 0
  function frame(t: number) {
    if (gone) return
    requestAnimationFrame(frame)
    if (document.hidden) return
    // Nothing moves fast on a still screen, so half the frames are enough. A dig gets all of them.
    if (!world.digging && !moving && !world.bits.length && !world.rocks.length && !world.kick && world.shake < 0.2 && (skip = !skip)) return
    const dt = Math.min(0.05, (t - last) / 1000 || 0)
    last = t
    world.kick *= Math.exp(-dt * 9)
    if (world.kick < 0.3) world.kick = 0
    if (world.kick > was2 + 0.5) kickAt = performance.now()
    was2 = world.kick
    const ky = world.kick ? Math.round(world.kick * Math.cos((performance.now() - kickAt) / 24)) : 0
    if (world.digging) hooks.lift(ky * world.S)
    const flat = world.depth * PM - world.stand,
      cam = flat - ky,
      sh = world.shake > 0.2 ? (Math.random() - 0.5) * world.shake : 0
    world.shake *= 0.86
    const g = -cam
    if (g > 0) {
      L.drawImage(sky, 0, 0)
      street(t, g)
      if (world.hero.mode === 'home') {
        const k = world.W > 220 && world.H > 200 ? 4 : world.H > 128 ? 3 : 2 // a low window gets a smaller digger, so its head stays off the words
        drawHero(L, world.mid - 5 * k, Math.round(g) + 7 * k, k, t)
      }
    }
    const from = Math.max(0, Math.floor(cam)),
      to = Math.round(g > 0 ? g : 0)
    if (to < world.H) L.drawImage(earth, 0, from, world.W, world.H - to, 0, to, world.W, world.H - to)
    if (world.hero.mode !== 'home' && world.depth > 0) {
      const bottom = Math.min(world.H, world.stand)
      for (let y = Math.max(0, Math.floor(g)); y < bottom; y++) {
        const wy = Math.floor(y + cam),
          e = 18 + Math.floor(hash(1, wy >> 1) * 3)
        L.fillStyle = '#140a07aa'
        L.fillRect(world.mid - e, y, e * 2, 1)
        // Daylight falls down the shaft, a step dimmer every few metres.
        const sun = wy < 60 ? '#ffd89a3c' : wy < 120 ? '#ffd89a28' : wy < 190 ? '#ffd89a16' : ''
        if (sun) {
          L.fillStyle = sun
          const thin = 11 - Math.floor(wy / 32) + Math.floor(hash(3, wy >> 2) * 2)
          L.fillRect(world.mid - thin, y, thin * 2, 1)
        }
        L.fillStyle = '#140a0755'
        L.fillRect(world.mid - e - 1, y, 1, 1)
      }
    }
    for (const [x, wy, c, i] of glow) {
      const y = wy - cam
      if (y > 0 && y < world.H && (t / 420 + i * 1.7) % 5 < 1) {
        box(L, c, x, y - 2, 1, 5)
        box(L, c, x - 2, y, 5, 1)
      }
    }
    for (let i = 0; i < 9; i++) {
      const wy = 40 + i * 97,
        y = wy - cam
      if (y > 0 && y < world.H) {
        const x = ((hash(i, 21) * world.W + t / (120 + i * 20)) % (world.W + 10)) - 5
        box(L, i < 4 ? '#1c0c07' : '#ffd57c', x, y, 3, 2)
        box(L, i < 4 ? '#1c0c07' : '#fff3b0', x + 3, y + 1, 2, 1)
      }
    }
    // Mist drifts through the old, cold layers.
    if (world.depth * PM > LAYERS[2][0] - 84)
      for (let i = 0; i < 7; i++) {
        const wy = LAYERS[2][0] + i * 71, y = wy - cam
        if (y < -8 || y > world.H) continue
        const x = ((hash(i, 51) * world.W + (t / (170 + i * 30)) * (i % 2 ? 1 : -1)) % (world.W + 120) + world.W + 120) % (world.W + 120) - 90, w = 50 + hash(i, 52) * 40
        box(L, '#b9e0d61a', x, y, w, 7)
        box(L, '#b9e0d61a', x + 9, y - 3, w - 24, 3)
        box(L, '#b9e0d614', x + 5, y + 7, w - 12, 3)
      }
    // The lamp matters more the deeper it gets. A good hit throws its own light for a moment.
    if (world.hero.mode !== 'home' && world.depth > 4) {
      L.globalCompositeOperation = 'lighter'
      L.globalAlpha = Math.min(1, 0.35 + world.depth / 200) * (Math.floor(t / 180) % 7 ? 1 : 0.93)
      L.drawImage(lamp, world.mid - 58, Math.round(world.stand) - 72)
      if (world.blow?.ok && performance.now() - world.blow.at < 130) { L.globalAlpha = 1; L.drawImage(lamp, Math.round(world.blow.x) - 58, Math.round(world.blow.y) - 58) }
      L.globalAlpha = 1
      L.globalCompositeOperation = 'source-over'
    }
    const speed = dt ? (flat - was) / dt : 0
    was = flat
    if (world.digging && world.goal !== null && speed > 60 && (crumb += dt * speed) > 9) {
      crumb = 0
      const side = Math.random() < 0.5 ? -1 : 1
      rubble(world.mid + side * 17, world.stand - 12, 1, 1, soilAt(), 0.5, 4)
    }
    if (!calm && Math.abs(speed) > 45 && world.depth > 0)
      for (let i = 0; i < 16; i++) {
        const len = 6 + hash(i, 31) * 16,
          y = (hash(i, 32) * world.H * 3 - cam * 1.6) % (world.H + 30),
          x = hash(i, 33) * world.W
        if (Math.abs(x - world.mid) > 22) box(L, '#fff2a866', x, y < -20 ? y + world.H + 30 : y, 1, Math.round(len))
      }
    B.setTransform(dpr, 0, 0, dpr, 0, 0)
    B.imageSmoothingEnabled = false
    B.drawImage(low, sh * world.S, sh * world.S * 0.6, world.W * world.S, world.H * world.S)
    if (world.wave) {
      const age = performance.now() - world.wave.at
      if (age > 700) world.wave = null
      else
        for (let y = 0; y < world.H; y += 2) {
          const d = Math.abs(y - world.wave.y) - age * 0.3,
            o = Math.round(world.wave.amp * Math.exp(-age / 260 - (d / 16) ** 2) * Math.cos(d / 5))
          if (o) B.drawImage(low, 0, y, world.W, 2, (o + sh) * world.S, (y + sh * 0.6) * world.S, world.W * world.S, 2 * world.S)
        }
    }
    F.setTransform(dpr, 0, 0, dpr, 0, 0)
    F.clearRect(0, 0, innerWidth, innerHeight)
    F.save()
    F.scale(world.S, world.S)
    F.translate(sh, sh * 0.6 + ky)
    drawBlow(performance.now(), true)
    physics(world.stop ? 0 : Math.min(0.04, dt * (world.digging ? world.fast : 1)))
    drawRocks()
    if (world.hero.mode !== 'home') {
      const k = world.hero.mode === 'idle' || world.entering ? 1 : 2
      F.imageSmoothingEnabled = false
      world.hero.off = world.hero.off + ((world.digging ? 8 : 0) - world.hero.off) * Math.min(1, dt * 14)
      drawHero(F, world.mid - Math.round(world.hero.off), world.stand - world.hero.hop, k, t)
    }
    const go = world.stop ? 0 : dt,
      floor = world.goal ?? world.depth * PM
    world.bits = world.bits.filter(b => (b.t -= go) > 0)
    for (const b of world.bits) {
      b.vy += 420 * go
      b.x += b.vx * go
      b.y += b.vy * go
      if (world.digging && b.vy > 0 && b.y + b.s > floor && b.y < floor + 8) {
        b.y = floor - b.s
        b.vy *= -0.42
        b.vx *= 0.7
      }
      F.fillStyle = b.c
      F.fillRect(Math.round(b.x), Math.round(b.y - flat), b.s, b.s)
    }
    drawBlow(performance.now(), false)
    F.restore()
    world.pops = world.pops.filter(p => (p.t += dt) < 0.8)
    F.textAlign = 'center'
    for (const p of world.pops) {
      const z = p.t < 0.07 ? 81 : 54,
        o = z / 27
      F.font = `400 ${z}px "Jersey 15", monospace`
      const x = Math.round(p.x),
        y = Math.round((p.y - Math.max(0, p.t) * 70) / world.S) * world.S
      if (p.t > 0.6 && Math.floor(p.t * 30) % 2) continue
      F.fillStyle = '#2a0f08'
      for (const [a, b] of [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [0, 2],
        [-1, 2],
        [1, 2],
      ])
        F.fillText(p.s, x + a * o, y + b * o)
      F.fillStyle = p.t < 0.07 ? '#fff6dc' : p.c
      F.fillText(p.s, x, y)
    }
    F.globalAlpha = 1
    hooks.depth(Math.round(world.depth))
  }

  let wide = 0, tall = 0, drawn = false
  function size() {
    if (innerWidth === wide && innerHeight === tall) return
    wide = innerWidth
    tall = innerHeight
    dpr = Math.min(devicePixelRatio || 1, 2)
    const root = document.documentElement.style
    root.setProperty('--p', `${27 / (devicePixelRatio || 1)}px`)
    root.setProperty('--q', devicePixelRatio > 2.4 ? `${27 / devicePixelRatio}px` : '1px')
    world.S = wide > 760 ? 4 : 3
    world.W = Math.ceil(wide / world.S)
    world.H = Math.ceil(tall / world.S)
    world.mid = Math.round(world.W / 2)
    for (const c of [back, front]) { c.width = wide * dpr; c.height = tall * dpr }
    ;[low, L] = canvas(world.W, world.H)
    ;({ earth, glow } = drawEarth(world.W, world.H, stories))
    sky = drawSky(world.W, world.H)
    if (drawn) hooks.resized() // not the first time: the page isn't ready for it yet
    drawn = true
  }
  addEventListener('resize', size)
  size()
  requestAnimationFrame(frame)

  return Object.assign(world, {
    tween, travel, wait, burst, rubble, jolt, thump, strike, snap, slam, soilAt, cardColours: CARDPAL,
    pop: (s: string, x: number, y: number, late = 0) => { world.pops.push({ x, y, s, c: '#ffc545', t: late }) },
    /** Draws the digger's poses while the player is thinking, so the dig itself never waits for a drawing. */
    warm: () => {
      const poses = [[1, 'lift'], [1, 'fly2'], [1, 'settle'], ...(['lift', 'fly1', 'fly2', 'hit', 'settle', 'bounce', 'fall', 'happy', 'sad'] as const).map((p) => [2, p] as const)] as const
      poses.forEach(([k, p], i) => setTimeout(() => { if (!gone) sprite(p, k, 0, 0) }, 60 * i))
    },
    clear: () => { world.rocks = []; world.bits = [] },
    destroy: () => { gone = true; removeEventListener('resize', size) },
  })
}
export type World = ReturnType<typeof makeWorld>
