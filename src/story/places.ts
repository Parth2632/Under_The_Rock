import { box, canvas, hash, noise, type Ctx } from '../dig/pixels'
import type { State } from './act'
import { birds, INK, land, soil, trees } from './kit'
import { BUILT } from './rooms'
import { pump } from './things'
import type { PlaceName } from './types'

/** One place, drawn once for this screen. X is its middle (at the lake, the edge of the bank) and G the ground. */
export interface Place { name: PlaceName; W: number; H: number; X: number; G: number; /** Squares the scene needs above the ground. The words stay over them. */ head: number; back: HTMLCanvasElement; front: HTMLCanvasElement | null; extra: HTMLCanvasElement | null; stars: number[][]; /** Inside a building: the top of its roof, and its windows. Night only darkens what is outside. */ roof?: number; windows?: number[][] }
/** No stars behind the words, where one looks like a full stop or a comma. */
const starsFor = (W: number, G: number, X: number, many: number) => { const k = innerWidth / W; return Array.from({ length: many }, (_, i) => [hash(i, 4) * W, hash(4, i) * (G - 40), 0.3 + hash(i, 6) * 0.6]).filter(([x, y]) => y * k < 54 || Math.abs(x - X) * k > 330) }
const DEEP = 12, POLE = 53
export const LAKE_DEEP = 40

function field(W: number, H: number, foot: number): Place {
  const G = H - foot - DEEP, X = Math.round(W / 2), [back, g] = canvas(W, H)
  land(g, W, G, X + (W < 180 ? 12 : 70), G - 60)
  trees(g, G, W < 180 ? [[X - 54, 0.9], [X + 56, 0.8]] : [[X - 150, 1], [X - 104, 0.8], [X - 74, 0.9], [X + 96, 0.8], [X + 150, 1.05]])
  const [front, f] = canvas(W, H)
  soil(f, W, H, G, DEEP, foot, () => 0)
  return { name: 'field', W, H, X, G, head: 66, back, front, extra: null, stars: starsFor(W, G, X, 60) }
}
function ground(W: number, H: number, foot: number): Place {
  const G = H - foot - DEEP, C = Math.round(W / 2)
  const [back, g] = canvas(W, H)
  land(g, W, G - 9, C + (W < 180 ? 2 : 60), G - 62)
  trees(g, G - 10, W < 180 ? [[C - 50, 0.8], [C + 52, 0.95]] : [[C - 142, 1], [C - 96, 0.8], [C - 64, 0.9], [C + 100, 0.8], [C + 150, 1.05]])
  // The field runs away from us: mown stripes, the rope, and the pitch.
  for (let y = G - 11; y <= G; y++) for (let x = 0; x < W; x++) { const u = (y - G + 11) / 11, m = Math.floor((x - C) / (13 + u * 5) + 400) % 2, v = hash(x, y); box(g, v > 0.9 ? '#a3a84f' : m ? '#7f8b3f' : '#717d38', x, y, 1, 1) }
  for (let x = 0; x < W; x++) box(g, x % 7 < 5 ? '#f1e4c2' : '#c04a34', x, G - 11, 1, 1)
  for (let y = G - 5; y < G; y++) for (let x = C - 30 - (y - G); x < C + 46 + (y - G); x++) box(g, hash(x, y) > 0.8 ? '#c39a63' : '#d2ac73', x, y, 1, 1)
  const [front, f] = canvas(W, H)
  soil(f, W, H, G, DEEP, foot, () => 0)
  const [wheat, w] = canvas(W, 26)
  for (let r = 0; r < 4; r++) for (let x = (r * 2) % 5; x < W; x += 4) { const h = 9 + noise(x / 7, r) * 6, y = 14 + r * 4; box(w, r > 1 ? '#8c7a2e' : '#7a6a2a', x, y - h, 1, h); box(w, r > 1 ? '#e0b24a' : '#c4963d', x - 1, y - h - 2, 2, 5) }
  return { name: 'ground', W, H, X: C, G, head: 66, back, front, extra: wheat, stars: starsFor(W, G, C, 60) }
}
function lake(W: number, H: number, foot: number): Place {
  const DEEP = LAKE_DEEP, G = H - foot - DEEP, X = W < 180 ? Math.max(47, Math.min(54, W - 64)) : Math.round(W / 2) - 60, far = X + 150
  const [back, g] = canvas(W, H)
  land(g, W, G, Math.round(W < 180 ? W - 63 : X + 118), G - (W < 180 ? 58 : 50))
  // The dam at the far side of the water.
  for (let x = X + 8; x < W; x++) {
    const n = (x - X) % 22
    box(g, '#8b7d6c', x, G - 11, 1, 15); box(g, '#b9a88e', x, G - 11, 1, 1); box(g, '#6b5f52', x, G - 8, 1, 1)
    if (n < 6) { box(g, '#5a4f45', x, G - 6, 1, 10); if (n === 0 || n === 5) box(g, '#a49580', x, G - 7, 1, 11) }
    if (n === 14) box(g, '#6b5f52', x, G - 14, 1, 3)
  }
  // Two trees on the near bank.
  trees(g, G, [[X - 40, 1], [X - 74, 0.85], [X - 112, 1.1]])
  // The back wall of the lake: what shows when the water has gone.
  const [mud, m] = canvas(W, H)
  for (let y = G; y < G + DEEP + 4; y++)
    for (let x = X - 1; x < Math.min(W, far + 18); x++) {
      const v = noise(x / 6, y / 3) + (hash(x, y) - 0.5) * 0.5, d = (y - G) / DEEP
      box(m, d < 0.1 ? '#8f6b45' : v > 0.72 ? '#7d5a3b' : v > 0.34 ? '#6c4c32' : '#593d29', x, y, 1, 1)
    }
  for (let y = G + 6; y < G + DEEP; y += 6) for (let x = X; x < W; x++) if (hash(x >> 2, y) > 0.35) box(m, '#4d3423', x, y + Math.round(noise(x / 9, y)), 1, 1)
  // The ground itself, in front of the water.
  const [front, f] = canvas(W, H)
  soil(f, W, H, G, DEEP, foot, (x) => { const into = x - X, dn = into < 0 ? 0 : x > far ? Math.max(0, DEEP - (x - far) * 2.6) : Math.min(DEEP, into * 2.6); return dn + (dn > 0 && dn < DEEP ? noise(x / 3, 2) * 3 : dn >= DEEP ? noise(x / 5, 7) * 2.4 - 1 : 0) })
  for (let x = far + 19; x < W; x++) if (x % 5 === 0) { box(f, '#5f7030', x, G - 9, 1, 9); box(f, '#d6a63f', x - 1, G - 11, 2, 4); box(f, '#8fa045', x + 1, G - 6, 1, 2) }
  return { name: 'lake', W, H, X, G, head: 47, back, front, extra: mud, stars: [] }
}
/** Above the Earth. Nothing stands here, so everything floats. */
function space(W: number, H: number, foot: number): Place {
  const G = H - foot - DEEP, X = Math.round(W / 2), [back, g] = canvas(W, H), R = Math.max(150, W * 0.8), top = G - 6
  box(g, '#0c1024', 0, 0, W, H); for (let y = 0; y < H; y += 2) box(g, `rgba(44,60,110,${0.4 * Math.min(1, y / G)})`, 0, y, W, 2)
  for (let y = top - 5; y < H; y++) for (let x = 0; x < W; x++) {
    const d = R - Math.hypot(x - X, y - top - R)
    if (d < -4) continue
    const v = noise(x / 13, y / 7) + noise(x / 5, y / 4) * 0.4
    box(g, d < 0 ? (d < -2 ? '#24406a' : '#4f86a8') : d < 2 ? '#a9dcd6' : v > 0.98 ? '#e9eee6' : v > 0.66 ? '#5d8f6a' : v > 0.55 ? '#3f8791' : '#2f6f8e', x, y, 1, 1)
  }
  for (let y = top + 16; y < H; y++) box(g, `rgba(10,14,34,${Math.min(0.72, (y - top - 16) * 0.03)})`, 0, y, W, 1) // darker towards the bottom, so the cards are easy to read
  return { name: 'space', W, H, X, G, head: 70, back, front: null, extra: null, stars: starsFor(W, G, X, 90) }
}
const OPEN = { field, ground, lake, space }
export const makePlace = (name: PlaceName, W: number, H: number, foot: number): Place => {
  if (name in OPEN) return OPEN[name as keyof typeof OPEN](W, H, foot)
  const G = H - foot - DEEP
  return { name, W, H, X: Math.round(W / 2), G, head: 72, extra: null, stars: [], ...BUILT[name as keyof typeof BUILT](W, H, foot, G, DEEP) }
}

const lamp = (g: Ctx, x: number, G: number, up: number, on: number) => {
  const top = G - POLE * up
  box(g, INK, x - 2, top, 5, G - top); box(g, '#7b7468', x - 1, top, 3, G - top); box(g, '#a89f8e', x + 1, top, 1, G - top)
  box(g, INK, x - 9, top - 11, 19, 13); box(g, '#4a4640', x - 8, top - 10, 17, 11)
  for (let i = 0; i < 6; i++) { const a = x - 7 + (i % 3) * 5.5, b = top - 9 + Math.floor(i / 3) * 5; box(g, on > 0 ? '#fff3c9' : '#8b8577', a, b, 4, 4); if (on > 0) box(g, '#ffffff', a + 1, b + 1, 2, 2) }
}
const glow = (g: Ctx, x: number, G: number, dir: number, on: number) => {
  const top = G - POLE - 5
  for (let i = 4; i > 0; i--) box(g, `rgba(255,232,160,${0.09 * on})`, x - 10 - i * 3, top - 6 - i * 3, 21 + i * 6, 13 + i * 6)
  for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,232,170,${0.07 * on})`; g.beginPath(); g.moveTo(x - 6, top + 6); g.lineTo(x + 6, top + 6); g.lineTo(x + dir * 36 + 38 - i * 8, G); g.lineTo(x + dir * 36 - 38 + i * 8, G); g.fill() }
}
const wickets = (g: Ctx, x: number, y: number) => { box(g, INK, x - 1, y - 14, 8, 15); for (const i of [0, 2, 4]) box(g, '#f0dca8', x + i + (i > 2 ? 1 : 0), y - 13, 1, 13); box(g, '#c98f4a', x, y - 14, 6, 1) }

const starry = (g: Ctx, p: Place, much: number, t: number) => { for (const [x, y, a] of p.stars) box(g, `rgba(255,240,205,${much * a * (p.name === 'space' ? 0.75 + 0.25 * Math.sin(t / 700 + x) : 1)})`, x, y, 1, 1) }
export const lampPost = lamp
/** What stands behind the people. */
export function behind(g: Ctx, p: Place, s: State): void {
  const { W, H, X, G } = p, { night, crops, lamps, power, stumps } = s.dials
  g.drawImage(p.back, 0, 0)
  if (p.name === 'space') return starry(g, p, 1, s.still ? 0 : s.t)
  if (p.name === 'lake') { g.drawImage(p.extra!, 0, 0); return }
  if (p.roof === undefined && p.name !== 'stage') birds(g, W, G, s.t)
  if (p.name !== 'ground') return
  if (night > 0) { box(g, `rgba(14,20,48,${night * 0.7})`, 0, 0, W, H); starry(g, p, night, 0) }
  if (crops > 0) { const h = Math.round(26 * crops); g.drawImage(p.extra!, 0, 0, W, h, 0, G - h + 1, W, h) }
  const out = W > 150 ? Math.min(106, W / 2 - 16) : 48, posts = [X - out, X + out], flood = power * lamps
  if (lamps > 0) for (const x of posts) lamp(g, x, G - 9, lamps, power)
  if (flood > 0) { for (const x of posts) glow(g, x, G - 9, x < X ? 1 : -1, flood); box(g, `rgba(255,226,150,${0.2 * flood})`, 0, G - 10, W, 10) }
  if (stumps) wickets(g, X + 38, G - 1)
}
/** The top of the water, in feet it has lost. */
export const waterTop = (p: Place, s: State) => p.G + 3 + Math.round(s.dials.gone * 3)
/** Water: deeper is darker. It is thin enough to see the bottom through it. */
export function water(g: Ctx, p: Place, s: State): void {
  const { W, X, G } = p, t = s.t, top = waterTop(p, s), DEEP = LAKE_DEEP
  const deep = G + DEEP - top
  if (deep > 0) {
    ;['#3f8791b0', '#2f717eb4', '#265f6eb8', '#1d4e5ebc'].forEach((c, i) => { const y = top + Math.round((deep * i) / 4), y2 = i === 3 ? G + DEEP + 4 : top + Math.round((deep * (i + 1)) / 4); box(g, c, X, y, W - X, y2 - y) })
    for (let x = X; x < W; x++) { const w = Math.sin(x * 0.35 + t / 420) + Math.sin(x * 0.13 - t / 700); box(g, w > 0.7 ? '#ffe2a0' : '#8fc4bf', x, top - (w > 1.1 ? 1 : 0), 1, 1); if (hash(x, 9) > 0.72) box(g, '#9fd3cb55', x, top + 3 + ((x * 7) % Math.max(2, deep - 4)), 3, 1) }
  }
}
/** The pumps, their pipes, and the water leaving on the left. */
export function pumping(g: Ctx, p: Place, s: State): void {
  const { X, G } = p, t = s.t, top = waterTop(p, s), DEEP = LAKE_DEEP, { pumps } = s.dials, running = s.dials.running > 0
  if (pumps > 0) for (const i of [0, 1]) {
    const px = Math.round(X - 47 + i * 19 - (1 - pumps) * 60), shake = running ? Math.floor(t / 70 + i) % 2 : 0
    if (pumps >= 1) {
      const pipe = (x: number, y: number, w: number, h: number) => { box(g, INK, x - 1, y - 1, w + 2, h + 2); box(g, '#3f5a54', x, y, w, h); box(g, '#64857b', x, y, h > w ? 1 : w, h > w ? h : 1) }
      if (i) { pipe(px + 21, G - 4, X - px - 18, 2); let y = G - 4; for (let x = X + 3; y < Math.min(G + DEEP - 5, top + 9); x += 1) { pipe(x, y, 2, 4); y += 3 } }
      if (!i) pipe(px + 21, G - 6, 6, 2)
    }
    g.drawImage(pump(), px, G - 20 - shake)
    if (running) for (let q = 0; q < 4; q++) { const u = (t / 1100 + q / 4 + i * 0.4) % 1; box(g, `rgba(60,48,42,${0.75 * (1 - u)})`, px + 15 - u * 9 + Math.sin(u * 8 + q) * 2, G - 21 - u * 20, 2 + u * 4, 2 + u * 4) }
  }
  if (running) for (let i = 0; i < 26; i++) { const u = (t / 420 + hash(i, 1)) % 1; box(g, i % 3 ? '#6fb3b4' : '#dff3e6', X - 47 - u * 34 + hash(i, 2) * 5, G - 9 + u * u * 12 + hash(2, i) * 3, 3, 2) }
}
export function splashes(g: Ctx, p: Place, s: State): void {
  const { X } = p, t = s.t, top = waterTop(p, s)
  for (const o of s.splashes) { const u = (t - o.at) / 700; if (u < 1) for (let i = 0; i < 16 * o.big; i++) { const vx = (hash(i, 1) - 0.5) * 34 * o.big, vy = 14 + hash(1, i) * 22 * o.big, y = vy * u * 1.6 - 46 * u * u; if (y > -2) box(g, i % 3 ? '#a9dcd6' : '#f3fff6', X + o.x + vx * u, top - y, i % 4 ? 1 : 2, i % 4 ? 2 : 2) } }
}
