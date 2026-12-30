import { box, canvas, hash, type Ctx } from './pixels'
import { cup, cut, INK, paper } from './kit'
import { THINGS } from './library'
import { squares } from './shapes'
import type { Drawing } from './types'

/* The things a story can use. The hand-drawn ones are here; a story may bring its own, made of simple shapes. */
export const pump = (): HTMLCanvasElement => cut('pump', 26, 22, (g) => {
  const b = (c: string, x: number, y: number, w: number, h: number) => box(g, c, x, y, w, h)
  b('#4a4541', 15, 1, 2, 6); b('#a8452f', 5, 7, 14, 8); b('#c96244', 5, 7, 14, 2); b('#7d2f1f', 5, 13, 14, 2)
  b('#7d2f1f', 7, 10, 4, 1); b('#7d2f1f', 7, 12, 4, 1); b('#d9c49a', 13, 9, 4, 4); b('#5b6b72', 18, 9, 4, 5); b('#83929a', 18, 9, 4, 1)
  b('#3b3029', 3, 15, 18, 2); b('#2a221e', 4, 16, 5, 5); b('#2a221e', 15, 16, 5, 5); b('#83766b', 6, 18, 1, 1); b('#83766b', 17, 18, 1, 1)
})
export const phoneArt = (lit: boolean): HTMLCanvasElement => cut(`phone${lit}`, 9, 13, (g) => {
  box(g, '#c9ced0', 1, 1, 7, 11); box(g, lit ? '#8fe0d8' : '#14191c', 2, 2, 5, 9)
  if (lit) { box(g, '#f3fff6', 2, 2, 2, 3); box(g, '#46a5a4', 2, 9, 5, 1) } else box(g, '#3a464c', 5, 3, 1, 3)
})
/** The phone, held close. */
export const bigPhone = (lit: boolean): HTMLCanvasElement => cut(`big${lit}`, 38, 62, (g) => {
  box(g, '#8d989c', 2, 3, 34, 56); box(g, '#8d989c', 3, 2, 32, 58); box(g, '#dde2df', 3, 2, 32, 1); box(g, '#dde2df', 2, 3, 1, 54); box(g, '#5f6d72', 35, 4, 1, 54)
  box(g, lit ? '#59b5b0' : '#0e1214', 5, 5, 28, 52)
  if (lit) { box(g, '#8fe0d8', 5, 5, 28, 16); for (let i = 0; i < 6; i++) box(g, ['#e8a63a', '#f3fff6', '#d2603c'][i % 3], 9 + (i % 3) * 8, 27 + (i > 2 ? 9 : 0), 5, 5); box(g, '#f3fff6', 12, 10, 14, 4) }
  else { for (let i = 0; i < 26; i++) box(g, '#222b2f', 25 - (i >> 1), 7 + i, 4, 1); box(g, '#2f6d78', 6, 50, 26, 6); box(g, '#4d929a', 6, 50, 26, 1); box(g, '#9ad3d2', 11, 53, 1, 1); box(g, '#9ad3d2', 24, 52, 1, 1) }
  box(g, '#14191c', 18, 6, 2, 2)
})

export const speaker = (): HTMLCanvasElement => cut('speaker', 18, 30, (g) => {
  box(g, '#4b3a30', 2, 2, 14, 26); box(g, '#6b5444', 2, 2, 14, 2)
  for (const [y, r] of [[9, 4], [20, 5]] as const) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot(a, b); if (d <= r) box(g, d > r - 1 ? '#8f8272' : d < 1.8 ? '#a49682' : '#241a16', 9 + a, y + b, 1, 1) }
})
const tripod = (): HTMLCanvasElement => cut('tripod', 20, 34, (g) => {
  for (let i = 0; i < 18; i++) { box(g, '#544d46', 9 - i * 0.32, 14 + i, 1, 1); box(g, '#544d46', 11 + i * 0.32, 14 + i, 1, 1) } box(g, '#6f675d', 10, 14, 1, 14)
  box(g, '#2f383d', 5, 5, 12, 8); box(g, '#5d6d75', 5, 5, 12, 2); box(g, '#171d20', 2, 6, 3, 6); box(g, '#8fc7cc', 2, 7, 1, 4); box(g, '#2f383d', 8, 2, 7, 2)
})
export const waves = (g: Ctx, x: number, y: number, t: number, n = 3) => { for (let i = 0; i < n; i++) { const u = (t / 700 + i / n) % 1, r = 5 + u * 17; for (let a = -0.75; a <= 0.75; a += 0.9 / r) box(g, `rgba(255,240,196,${1 - u})`, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, i % 2 ? 1 : 2) } }

interface Art { pic: (on: boolean) => HTMLCanvasElement; /** Squares below its foot, such as an outline. */ sink?: number; /** Drawn over it, from the middle of its foot. */ over?: (g: Ctx, x: number, y: number, on: boolean, t: number) => void; shakes?: true }
const plain = (id: string, w: number, h: number, paint: (g: Ctx) => void) => () => cut(id, w, h, paint)
let sheet: HTMLCanvasElement | undefined, ball: HTMLCanvasElement | undefined
const KNOWN: Record<string, Art> = {
  phone: { pic: phoneArt },
  'big-phone': { pic: bigPhone },
  speaker: { pic: speaker, sink: 2, shakes: true, over: (g, x, y, on, t) => { if (on) waves(g, x + 8, y - 18, t) } },
  camera: { pic: tripod, sink: 1, over: (g, x, y, on, t) => { if (on && Math.floor(t / 450) % 2) box(g, '#ff4a30', x + 4, y - 25, 2, 2) } },
  letter: { pic: () => { if (!sheet) { const [c, g] = canvas(20, 24); paper(g, 1, 1); sheet = c } return sheet } },
  ball: { pic: () => { if (!ball) { const [c, g] = canvas(5, 5); box(g, INK, 0, 1, 5, 3); box(g, INK, 1, 0, 3, 5); box(g, '#f7f1e2', 1, 1, 3, 3); box(g, '#c9bda2', 1, 3, 3, 1); ball = c } return ball } },
  cup: { pic: plain('cup', 14, 17, (g) => cup(g, 2, 2)) },
  pump: { pic: pump, sink: 2 },
  shed: { sink: 1, pic: plain('shed', 76, 62, (g) => {
    for (let x = 2; x < 74; x++) { const top = 20 - Math.floor((1 - Math.abs(x - 38) / 36) * 14); box(g, x % 4 < 2 ? '#8b8f86' : '#777b73', x, top, 1, 61 - top); box(g, '#b4552f', x, top, 1, 4); box(g, '#d9773f', x, top, 1, 1) }
    box(g, '#2b1c17', 19, 27, 38, 34); box(g, '#3d2a21', 21, 29, 34, 32); for (let y = 31; y < 42; y += 3) box(g, '#8d938c', 19, y - 4, 38, 2)
    box(g, '#ffd27a', 36, 33, 4, 3); box(g, '#ffd27a22', 26, 36, 24, 25); box(g, '#5e635c', 8, 32, 7, 7); box(g, '#8fc7cc', 9, 33, 5, 5); box(g, '#5e635c', 61, 32, 7, 7); box(g, '#8fc7cc', 62, 33, 5, 5)
  }) },
}
export const ART_NAMES = [...Object.keys(KNOWN), ...THINGS.map((t) => t.id)]

const puff = (g: Ctx, x: number, y: number, r: number, c: string) => { for (let i = -r; i <= r; i++) { const h = Math.round(Math.sqrt(r * r - i * i)); box(g, c, x + i, y - h, 1, h * 2) } }
/** What a drawing does while it is switched on. */
const WORKS: Record<NonNullable<Drawing['works']>, NonNullable<Art['over']>> = {
  fire: (g, x, y, on, t) => {
    if (!on) return
    for (let i = 0; i < 14; i++) { const u = (t / 900 + i / 14) % 1; puff(g, x + (hash(i, 3) - 0.5) * (8 + u * 26), y + 6 + u * 46, 2 + Math.round(u * 5), i % 3 ? '#cfc3b0' : '#efe6d4') }
    for (let i = 0; i < 14; i++) box(g, i < 5 ? '#fff3c9' : i < 9 ? '#ffc04a' : '#e8662f', x - Math.max(1, 4 - i * 0.28), y + i, Math.max(2, 8 - i * 0.55), 1 + ((Math.floor(t / 60) + i) % 2))
  },
  waves: (g, x, y, on, t) => { if (on) { waves(g, x + 12, y - 16, t); g.save(); g.translate(Math.round(x) * 2, 0); g.scale(-1, 1); waves(g, x + 12, y - 16, t); g.restore() } },
  light: (g, x, y, on) => { if (on) for (let i = 4; i > 0; i--) box(g, 'rgba(255,232,160,.08)', x - 14 - i * 3, y - 30 - i * 3, 28 + i * 6, 28 + i * 6) },
}
/** Turns shapes into a thing. It is painted the first time a story shows it. */
const made = (d: Drawing): Art => {
  let done: HTMLCanvasElement | undefined
  const pic = () => { if (!done) { const { w, h, at } = squares(d.shapes, d.tall); done = cut(`own ${d.id} ${d.tall} ${d.shapes.join()}`, w + 2, h + 2, (g) => at.forEach((c, i) => { if (c) box(g, c, 1 + (i % w), 1 + Math.floor(i / w), 1, 1) })) } return done }
  return { pic, sink: 1, over: d.works && WORKS[d.works] }
}
/** Small things people keep on a table. On the floor of a room they looked dropped, or as if they floated. */
const ON_TABLE = new Set(['laptop', 'book', 'money', 'gold', 'hammer', 'trophy', 'tea', 'cup', 'cake', 'mango', 'samosa', 'cooker', 'phone'])
export const TABLE = 13
export const needsTable = (art: string): boolean => ON_TABLE.has(art)
/** A plain wooden table. (x, y) is the middle of its feet. */
export function drawTable(g: Ctx, x: number, y: number, high = TABLE): void {
  const l = Math.round(x) - 12, t = Math.round(y) - high
  for (const a of [l + 2, l + 19]) { box(g, INK, a - 1, t + 3, 5, high - 3); box(g, '#6b4122', a, t + 3, 3, high - 4); box(g, '#8c5a32', a + 2, t + 3, 1, high - 4) }
  box(g, INK, l - 1, t - 1, 26, 5); box(g, '#8c5a32', l, t, 24, 3); box(g, '#c08a55', l, t, 24, 1)
}
const LIBRARY = new Map(THINGS.map((d): [string, Art] => [d.id, made(d)]))
export type ArtBox = (name: string) => Art | undefined
/** The game's own things and the ones this story brought. */
export function artBox(drawings: Drawing[] = []): ArtBox {
  const own = new Map(drawings.map((d): [string, Art] => [d.id, made(d)]))
  return (name) => own.get(name) ?? (Object.hasOwn(KNOWN, name) ? KNOWN[name] : LIBRARY.get(name))
}
/** Draws a thing with its foot at (x, y). It turns in quarters, so its squares stay straight. */
export function drawThing(g: Ctx, a: Art, x: number, y: number, on: boolean, t: number, turn = 0): void {
  const p = a.pic(on), q = Math.round(turn), foot = y + (a.sink ?? 0) - (a.shakes && on ? Math.floor(t / 110) % 2 : 0)
  if (q % 4) { g.save(); g.translate(Math.round(x), Math.round(foot - p.height / 2)); g.rotate((q * Math.PI) / 2); g.drawImage(p, -(p.width >> 1), -(p.height >> 1)); g.restore() }
  else g.drawImage(p, Math.round(x - p.width / 2), Math.round(foot - p.height))
  a.over?.(g, x, y, on, t)
}
