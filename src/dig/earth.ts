import { findsOf, PIC } from './finds'
import { mostFor } from '../game/rules'
import { box, canvas, hash, hex, map, noise, type Ctx, type Rgb } from './pixels'

/** Rows of soil for one metre. */
export const PM = 3

/** The soil gets older and darker on the way down: [first metre in a day of 3 stories, dark, soil, light, lightest]. */
const SOILS = ([

  [0, '#4a2718', '#74422a', '#8d5634', '#a96f43'],
  [62, '#5a2219', '#93402a', '#ae5533', '#cf7a45'],
  [138, '#1f3a3b', '#33595a', '#437070', '#649691'],
  [218, '#152a2d', '#22403f', '#2f5552', '#4c7c6d'],
  [282, '#250f0c', '#43201a', '#5a2c20', '#8a3f24'],
] as [number, string, string, string, string][]).map(([m, ...tones]) => [m, ...tones.map(hex)] as [number, Rgb, Rgb, Rgb, Rgb])
/** The same layers for a day of any length, by their first row. */
export const layersOf = (stories: number) => SOILS.map(([m, ...tones]) => [Math.round((m * stories) / 3) * PM, ...tones] as [number, Rgb, Rgb, Rgb, Rgb])
const ART = {
  bone: ['.ww.......ww.', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', '.ss.......ss.'],
  pot: ['..rrrrr..', '...ddd...', '..rrrrr..', '.rrlrrrr.', '.wwwwwww.', '.rrlrrrd.', '.rrrrrrd.', '..rrrrd..', '...ddd...'],
  gem: ['...l...', '..lcc..', '..lcc.l', 'l.lccdl', 'lclccdc', 'lclccdc'],
  shell: ['..wwwww..', '.ws...sw.', 'ws.www.sw', 'w.w.s.w.w', 'w.w.ww..w', 'ws.w...sw', '.ws...sw.', '..wwwww..'],
  cog: ['..r.r.r..', '.rrrrrrr.', 'rrr...rrd', '.rr...rd.', 'rrr...rrd', '.rrrrrdd.', '..r.d.d..'],
}
const PAL = { w: '#ead9b5', s: '#b89b74', r: '#cf6a3a', d: '#7c3320', l: '#ffd9a0' },
  GEM = { l: '#d8fff0', c: '#5fd3b0', d: '#2c8a78' },
  COG = { r: '#a5643a', d: '#6b3a22' }

/** A gem that catches the light now and then: x, row, colour, its turn. */
export type Glint = [x: number, y: number, colour: string, i: number]
interface Picture { w: number; h: number; d: Uint8ClampedArray }
interface Soil { D: Uint8ClampedArray; T: number; W: number }
const lit = ([r, g, b]: Rgb, dr: number, dg: number, db: number): Rgb => [Math.min(255, r + dr), Math.min(255, g + dg), Math.min(255, b + db)]
const shade = (c: Rgb, by: number) => c.map((v) => v * by) as Rgb

/** Where a find lies: left and right of the shaft in turn. */
function spot(i: number, W: number): number {
  const mid = Math.round(W / 2), w = Math.min(50, mid - 21)
  return mid + (i % 2 ? 1 : -1) * (21 + w / 2)
}
function pixels(w: number, h: number, draw: (g: Ctx) => void): Picture {
  const [, g] = canvas(w, h)
  draw(g)
  return { w, h, d: g.getImageData(0, 0, w, h).data }
}
// Sets a drawing into the ground: tilted, stained by the soil around it, sunk under a rim, with earth still covering part of it.
function bury({ D, T, W }: Soil, src: Picture, cx: number, cy: number, turn: number, k: number, seed: number, stain: number, cover: number): void {
  const R = Math.ceil((Math.hypot(src.w, src.h) / 2) * k) + 3,
    N = R * 2 + 1,
    seen = new Int32Array(N * N).fill(-1),
    ca = Math.cos(turn),
    sa = Math.sin(turn),
    lean = (hash(seed, 41) - 0.5) * 0.7
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const a = Math.floor((ca * dx + sa * dy) / k + src.w / 2),
        b = Math.floor((ca * dy - sa * dx) / k + src.h / 2)
      if (a < 0 || b < 0 || a >= src.w || b >= src.h || src.d[(b * src.w + a) * 4 + 3] < 99) continue
      if (dy > src.h * k * (0.5 - cover) + dx * lean + (noise((dx + 99) / 5, seed) - 0.5) * 7) continue
      seen[(dy + R) * N + dx + R] = (b * src.w + a) * 4
    }
  const at = (dx: number, dy: number) => (Math.abs(dx) <= R && Math.abs(dy) <= R ? seen[(dy + R) * N + dx + R] : -1),
    put = (x: number, y: number, f: (c: number, j: number) => number) => {
      if (x < 0 || y < 20 || x >= W || y >= T) return
      const i = (y * W + x) * 4
      for (let j = 0; j < 3; j++) D[i + j] = f(D[i + j], j)
    }
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const v = at(dx, dy)
      if (v >= 0) {
        const lit = at(dx, dy - 1) < 0 || at(dx, dy - 2) < 0 ? 0.58 : at(dx - 1, dy) < 0 ? 0.75 : 1,
          grit = 1 - hash(cx + dx, cy + dy) * 0.16
        put(cx + dx, cy + dy, (c, j) => (src.d[v + j] * (1 - stain) + c * stain) * lit * grit)
      } else if (at(dx, dy + 1) >= 0 || at(dx + 1, dy) >= 0) put(cx + dx, cy + dy, c => c * 0.42)
      else if (at(dx, dy - 1) >= 0) put(cx + dx, cy + dy, c => Math.min(255, c * 1.28 + 8))
      else if (at(dx - 1, dy) >= 0) put(cx + dx, cy + dy, c => c * 0.7)
    }
  for (let n = 0; n < (R > 17 ? 5 : 0); n++) {
    const way = hash(seed, n) * 6.28
    let x = Math.cos(way),
      y = Math.sin(way),
      r = 0
    while (r < R && at(Math.round(x * r), Math.round(y * r)) >= 0) r++
    let px = x * r,
      py = y * r
    for (let j = 0; j < 4 + hash(n, seed) * 9; j++) {
      if (at(Math.round(px), Math.round(py)) < 0) put(Math.round(cx + px), Math.round(cy + py), c => c * 0.5)
      px += x + (hash(j, n + seed) - 0.5) * 1.6
      py += y + (hash(n + seed, j) - 0.5) * 1.6
    }
  }
}

/** The whole ground, once, for this screen size. */
export function drawEarth(W: number, H: number, stories: number): { earth: HTMLCanvasElement; glow: Glint[] } {
  const mid = Math.round(W / 2)
  const T = mostFor(stories) * PM + H, LAYERS = layersOf(stories)
  const [earth, g] = canvas(W, T)
  const im = g.createImageData(W, T),
    D = im.data,
    finds = findsOf(stories).map(([m], i) => [Math.round(spot(i, W)), m * PM]),
    open = (x: number, y: number) =>
      y > 16 &&
      noise(x / 26 + 9, y / 17) + noise(x / 9, y / 8) * 0.28 > 0.9 &&
      finds.every(([a, b]) => {
        const d = Math.hypot((x - a) / 27, (y - b) / 24)
        return d > 1.5 || noise(x / 26 + 9, y / 17) + noise(x / 9, y / 8) * 0.28 > 0.9 + (1.5 - d)
      })
  // Worked out once for each pixel, because the edges and the shadows below ask many times.
  const holes = new Uint8Array(W * T)
  for (let y = 0; y < T; y++) for (let x = 0; x < W; x++) holes[y * W + x] = open(x, y) ? 1 : 0
  const hole = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < T && holes[y * W + x] === 1
  for (let y = 0; y < T; y++)
    for (let x = 0; x < W; x++) {
      const yy = y + (noise(x / 22, y / 30) - 0.5) * 44 + (hash(x, y) - 0.5) * 7
      let k = 0
      while (k < 4 && yy > LAYERS[k + 1][0]) k++
      const l = LAYERS[k],
        n = noise(x / 12, y / 7 + 50) + hash(x, y) * 0.16
      let c: Rgb
      if (hole(x, y)) {
        c = hole(x, y - 2) ? shade(l[1], 0.72) : shade(l[1], 0.5)
      } else c = !hole(x, y + 1) && !hole(x, y - 1) ? (n > 0.86 ? l[4] : n > 0.52 ? l[3] : l[2]) : l[4]
      // Soil darkens a little where it meets a hole, most of all under an edge.
      if (!hole(x, y) && y > 18) {
        if (hole(x, y - 2) || hole(x - 2, y) || hole(x + 2, y)) c = shade(c, 0.8)
        else if (hole(x, y - 4) || hole(x - 3, y - 2) || hole(x + 3, y - 2)) c = shade(c, 0.9)
      }
      // Fire in the deepest rock, and its light on the rock beside it.
      if (k === 4 && !hole(x, y)) {
        const far = Math.abs(noise(x / 16, y / 20 + 7) - 0.5) + (hash(x, y) - 0.5) * 0.012
        if (far < 0.022) c = far < 0.009 ? [255, 214, 110] : [255, 150, 50]
        else if (far < 0.045) c = lit(c, 74, 26, 4)
        else if (far < 0.08) c = lit(c, 32, 9, 0)
      }
      const i = (y * W + x) * 4
      D[i] = c[0]
      D[i + 1] = c[1]
      D[i + 2] = c[2]
      D[i + 3] = 255
    }
  const glow: Glint[] = [], soil = { D, T, W }
  for (let y = 30, i = 0; y < T - 20; y += 19 + Math.floor(hash(i, 3) * 17), i++) {
    const left = i % 2 === 1,
      r = W / 2 - 33,
      x = (left ? 9 : mid + 33) + Math.floor(hash(i, 8) * (r - 12)),
      m = (y / PM) * (3 / stories),
      a: keyof typeof ART = m < 62 ? 'bone' : m < 138 ? (hash(i, 2) > 0.35 ? 'pot' : 'bone') : m < 218 ? (hash(i, 2) > 0.5 ? 'shell' : 'gem') : hash(i, 2) > 0.45 ? 'cog' : 'gem',
      gem = a === 'gem'
    if (
      [
        [-10, -8],
        [10, -8],
        [0, 0],
        [-10, 8],
        [10, 8],
        [0, -10],
        [0, 10],
      ].some(([a, b]) => hole(x + a, y + b)) ||
      finds.some(([a, b]) => Math.abs(a - x) < 30 && Math.abs(b - y) < 30)
    )
      continue
    const rows = ART[a]
    bury(
      soil,
      pixels(rows[0].length, rows.length, c => map(c, rows, gem ? GEM : a === 'cog' ? COG : PAL, 0, 0)),
      x,
      y,
      gem ? 0 : (hash(i, 14) - 0.5) * (a === 'pot' ? 1.2 : 2.2),
      a === 'bone' ? 1.7 : gem ? 1.3 : 1.6,
      i + 50,
      gem ? 0.12 : 0.32,
      0.12,
    )
    if (gem) {
      glow.push([x, y - 1, '#c9fff0', i])
      // The gem's own light in the soil around it, in three steps with ragged edges.
      for (let b = -15; b <= 15; b++)
        for (let a = -15; a <= 15; a++) {
          const r = Math.hypot(a, b * 1.15) + (hash(x + a, y + b) - 0.5) * 2.4, by = r < 6 ? 0 : r < 9 ? 34 : r < 12 ? 20 : r < 15 ? 9 : 0
          if (!by || x + a < 0 || x + a >= W || y + b < 20 || y + b >= T) continue
          const at = ((y + b) * W + x + a) * 4
          D[at] += by * 0.35; D[at + 1] += by; D[at + 2] += by * 0.8
        }
    }
  }
  finds.forEach(([x, y], i) =>
    bury(
      soil,
      pixels(24, 20, c => PIC[i]((col, a, b, w, h) => box(c, col, a + 2, b + 4, w, h))),
      x,
      y,
      [-0.34, 0.26, -0.22, 0.38, -0.3, 0.3, -0.2, 0.16, -0.24, 0.1][i],
      1.55,
      i + 7,
      0.3,
      0.14,
    ),
  )
  g.putImageData(im, 0, 0)
  for (let x = 0; x < W; x++) {
    const h = 3 + Math.floor(hash(x, 1) * 4)
    box(g, '#5f8f36', x, 0, 1, h)
    box(g, '#9cc24a', x, 0, 1, 2)
    if (hash(x, 5) > 0.9)
      for (let j = 0, r = x; j < 14 + hash(x, 6) * 30; j++) {
        if (Math.abs(r - finds[0][0]) < 17 && h + j > finds[0][1] - 18) break
        box(g, '#c08a55', r, h + j, 1, 1)
        if (hash(x, j) > 0.6) r += hash(j, x) > 0.5 ? 1 : -1
      }
  }
  return { earth, glow }
}

/** Lamp light, drawn once: warm, in steps like everything else, with ragged edges. */
export function drawLamp(): HTMLCanvasElement {
  const R = 58, [c, g] = canvas(R * 2 + 1, R * 2 + 1)
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) {
      const r = Math.hypot(x, y * 1.2) + (hash(x + 99, y + 99) - 0.5) * 5, a = r < 17 ? 0.34 : r < 30 ? 0.23 : r < 43 ? 0.13 : r < 55 ? 0.06 : 0
      if (a) box(g, `rgba(255,176,84,${a})`, x + R, y + R, 1, 1)
    }
  return c
}

export function drawSky(W: number, H: number): HTMLCanvasElement {
  const [sky, s] = canvas(W, H)
  const hues = ['#27424f', '#3a5a62', '#5e7370', '#94836a', '#c68a4f', '#dc8f42', '#e79a43']
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x += 1) {
      const v = (y / H) * 8.4 + (hash(x, y) - 0.5) * 0.5
      box(s, hues[Math.max(0, Math.min(6, Math.floor(v)))], x, y, 1, 1)
    }
  return sky
}
