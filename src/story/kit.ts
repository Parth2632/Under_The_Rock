import { box, canvas, hash, noise, type Ctx } from '../dig/pixels'
import { drawSky } from '../dig/earth'
import { drawSun } from '../dig/street'

/* Drawings every story can use: sky, hills, trees, ground, birds, paper, and the background for the choice cards. */
export const INK = '#1a0f0b'
const kept = new Map<string, HTMLCanvasElement>()
/** Draws once, adds a dark outline, and keeps the picture. */
export function cut(id: string, w: number, h: number, paint: (g: Ctx) => void): HTMLCanvasElement {
  const seen = kept.get(id)
  if (seen) return seen
  const [raw, r] = canvas(w, h), [c, g] = canvas(w, h), [ink, i] = canvas(w, h)
  paint(r)
  const d = r.getImageData(0, 0, w, h), at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d.data[(y * w + x) * 4 + 3]), src = d.data.slice()
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4
    if (!src[i + 3]) continue
    const lit = !at(x + 1, y) || !at(x, y - 1), dim = !at(x - 1, y) || !at(x, y + 1)
    for (let c = 0; c < 3; c++) d.data[i + c] = lit ? src[i + c] + ([255, 196, 120][c] - src[i + c]) * 0.38 : dim ? src[i + c] * 0.76 : src[i + c]
  }
  r.putImageData(d, 0, 0)
  i.drawImage(raw, 0, 0); i.globalCompositeOperation = 'source-in'; box(i, INK, 0, 0, w, h)
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(ink, x, y)
  g.drawImage(raw, 0, 0)
  kept.set(id, c)
  return c
}
/** Sky, sun and two rows of hills. */
export function land(g: Ctx, W: number, G: number, sunX: number, sunY: number): void {
  g.drawImage(drawSky(W, G + 4), 0, 0); g.drawImage(drawSun(), sunX, sunY)
  for (let x = 0; x < W; x++) {
    const h1 = 15 + noise(x / 31, 4) * 17, h2 = 8 + noise(x / 17, 9) * 10
    box(g, '#a4694a', x, G - h1, 1, h1); box(g, '#c08355', x, G - h1, 1, 1)
    box(g, '#6f5136', x, G - h2, 1, h2); box(g, '#8a6a40', x, G - h2, 1, 1)
  }
}
export function trees(g: Ctx, G: number, at: [x: number, size: number][]): void {
  for (const [tx, s] of at) {
    box(g, '#3b2618', tx - 1, G - 17 * s, 3, 17 * s)
    for (let i = 0; i < 150; i++) { const a = hash(i, tx) * 6.3, r = Math.sqrt(hash(tx, i)) * 11 * s, x = Math.cos(a) * r * 1.15, y = Math.sin(a) * r * 0.75; box(g, y < -3 ? '#7d8a3b' : y < 2 ? '#5a6a2e' : '#3e4b22', tx + x, G - 22 * s + y, 3, 2) }
  }
}
/** The ground cut open. `dip` says how far the surface goes down at each place. */
export function soil(f: Ctx, W: number, H: number, G: number, deep: number, foot: number, dip: (x: number) => number): void {
  for (let x = 0; x < W; x++) {
    const dn = dip(x), top = G + Math.round(dn), wet = dn > 4
    for (let y = top; y < H; y++) {
      const d = y - top, v = noise(x / 5, y / 5) + (hash(x, y) - 0.5) * 0.35
      box(f, d === 0 ? (wet ? '#8c6844' : '#93a04a') : d < 3 && !wet ? (d === 1 ? '#6d7c34' : '#4f5c28') : v > 0.8 ? '#7b4a2b' : v > 0.42 ? '#643a22' : '#52301d', x, y, 1, 1)
    }
    if (dn === 0 && hash(x, 77) > 0.55) box(f, '#a9b65a', x, G - 1 - Math.floor(hash(x, 5) * 2), 1, 2)
  }
  for (let i = 0; i < (W * (foot + 4)) / 90; i++) { const x = hash(i, 3) * W, y = G + deep + 6 + hash(3, i) * foot, w = 2 + Math.floor(hash(i, i) * 4); box(f, '#8a7a68', x, y, w, 2); box(f, '#b5a48c', x, y, w - 1, 1) }
}
export function birds(g: Ctx, W: number, G: number, t: number): void {
  for (let i = 0; i < 3; i++) { const bx = ((t / 60 + i * 11) % (W + 60)) - 20, by = G - 62 - i * 5 + Math.sin(t / 900 + i) * 2, f = Math.floor(t / 210 + i) % 2; box(g, '#3b2a24', bx, by, 1, 1); box(g, '#3b2a24', bx - 2, by - (f ? 1 : -1), 2, 1); box(g, '#3b2a24', bx + 1, by - (f ? 1 : -1), 2, 1) }
}
export function cup(g: Ctx, x: number, y: number): void { box(g, INK, x - 1, y, 12, 14); box(g, '#d7e3dc', x, y, 10, 13); box(g, '#7d6a3c', x + 1, y + 5, 8, 7); box(g, '#a08a52', x + 1, y + 5, 8, 1); box(g, '#4f4326', x + 3, y + 8, 1, 1); box(g, '#4f4326', x + 6, y + 10, 1, 1) }
export function paper(g: Ctx, x: number, y: number): void {
  box(g, INK, x - 1, y - 1, 20, 24); box(g, '#f6ecd2', x, y, 18, 22)
  for (let i = 0; i < 5; i++) box(g, '#8f7c62', x + 3, y + 3 + i * 2, i === 4 ? 7 : 12, 1)
  box(g, '#b3331f', x + 6, y + 14, 9, 6); box(g, '#f6ecd2', x + 8, y + 16, 5, 2)
}
export const url = (w: number, h: number, paint: (g: Ctx) => void) => { const [c, g] = canvas(w, h); paint(g); return c.toDataURL() }
export const PW = 120, PH = 40, SIDE = 20
/** A choice picture. x runs from 0 to PW in the middle, with SIDE more on each edge for wide cards. */
export const card = (paint: (g: Ctx) => void) => url(PW + SIDE * 2, PH, (g) => { g.translate(SIDE, 0); paint(g) })
export const dusk = (g: Ctx, ground = 34) => {
  ;['#5e7370', '#94836a', '#c68a4f', '#dc8f42', '#e79a43', '#edae5a'].forEach((c, i) => box(g, c, -SIDE, i * 6, PW + SIDE * 2, 7))
  for (let x = -SIDE; x < PW + SIDE; x++) { const h = 5 + noise((x + SIDE) / 14, 3) * 9; box(g, '#8a5a40', x, ground - h, 1, h) }
  box(g, '#93a04a', -SIDE, ground, PW + SIDE * 2, 1); box(g, '#5f7030', -SIDE, ground + 1, PW + SIDE * 2, 1); box(g, '#643a22', -SIDE, ground + 2, PW + SIDE * 2, PH - ground)
  for (let i = 0; i < 40; i++) box(g, i % 2 ? '#7b4a2b' : '#8a7a68', hash(i, 1) * (PW + SIDE * 2) - SIDE, ground + 3 + hash(1, i) * 4, 2, 1)
}
