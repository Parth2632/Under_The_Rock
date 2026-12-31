import { box, canvas, hash, type Ctx } from './pixels'
import { begin, type Body, type State, type Thing } from './act'
import { birds, INK, url } from './kit'
import { diver, figure, reach } from './people'
import { behind, LAKE_DEEP, makePlace, pumping, splashes, water, waterTop, type Place } from './places'
import { artBox, drawTable, drawThing, needsTable, TABLE, type ArtBox } from './things'
import type { Snap } from './types'

/** Where the table under a small thing stands: where the thing first came down. It stays there when the thing is carried away. A thing that slides in from the side has none. */
const tables = new WeakMap<Thing, number | null>()
/** Paints one moment of any story from its state. */
export function draw(g: Ctx, p: Place, s: State, art: ArtBox): void {
  const { W, H, X, G } = p, { t } = s, { night, siren } = s.dials
  const table = (a: Thing): number | null => { if (p.roof === undefined || !needsTable(a.art) || a.front) return null; if (!tables.has(a)) tables.set(a, Math.abs(a.x) < X ? a.x : null); return tables.get(a)! }
  const show = (a: Thing) => drawThing(g, art(a.art)!, X + a.x, G + a.y - (table(a) === null ? 0 : TABLE), a.on && !(s.still && a.art === 'speaker'), t, a.turn)
  const one = (b: Body, i: number) => { if (b.pose === 'swim') diver(g, b.face, X + b.x, G + b.y, t + i * 300, b.turn); else figure(g, b.who, b.pose, b.face, X + b.x, G + b.y - b.hop, t, !s.still) }
  const wet = (o: { x: number; y: number }) => p.name === 'lake' && o.x > 0 && o.y > 6
  behind(g, p, s)
  if (p.name === 'lake') {
    water(g, p, s)
    const full = G + LAKE_DEEP > waterTop(p, s) && s.dials.gone < 10
    for (const a of s.things) if (wet(a)) {
      if (a.art === 'phone' && a.on && full) for (let i = 1; i < 4; i++) box(g, '#9ff0e41c', X + a.x - 4 - i * 3, G + a.y - 12 - i * 3, 9 + i * 6, 12 + i * 6)
      g.globalAlpha = full ? 0.8 : 1; show(a); g.globalAlpha = 1
    }
    s.people.forEach((b, i) => {
      if (!wet(b)) return
      g.globalAlpha = 0.92; one(b, i); g.globalAlpha = 1
      for (let k = 0; k < 3; k++) { const u = (t / 900 + k / 3 + b.x) % 1; box(g, '#c9ebe4', X + b.x + b.face * 12 + Math.sin(u * 9 + k) * 2, G + b.y - 6 - u * (b.y - 6), k ? 1 : 2, k ? 1 : 2) }
    })
    g.drawImage(p.front!, 0, 0)
    splashes(g, p, s); pumping(g, p, s); birds(g, W, G, t)
  }
  for (const a of s.things) { const at = table(a); if (at !== null) drawTable(g, X + at, G) }
  for (const a of s.things) if (!a.front && !wet(a)) show(a)
  s.people.forEach((b, i) => { if (!wet(b)) one(b, i) })
  for (const a of s.things) if (a.front && !wet(a)) show(a)
  const at = (id: string) => s.people.find((b) => b.id === id)!
  if (s.signal) { const a = at(s.signal.from).x + 8, b = at(s.signal.to).x; for (let i = 0; i < 7; i++) { const u = i / 6; if (u <= s.signal.u) box(g, Math.floor(t / 90 + i) % 3 ? '#ffd27a' : '#fff7dd', X + a + (b - a) * u, G - 44 - Math.sin(u * Math.PI) * 13, 2, 2) } }
  if (s.think) { const b = at(s.think.who), x = Math.max(4, Math.min(W - 31, Math.round(X + b.x - b.face * 33 - 13))), y = G - 47; box(g, INK, x - 1, y, 28, 24); box(g, '#f3e6c4', x, y + 1, 26, 22); box(g, '#f3e6c4', b.face < 0 ? x - 3 : x + 25, y + 16, 4, 3); drawThing(g, art(s.think.art)!, x + 13, y + 20, false, 0) }
  if (p.front && p.name !== 'lake') g.drawImage(p.front, 0, 0)
  if (night > 0) {
    if (p.name === 'ground') box(g, `rgba(14,16,34,${night * 0.35})`, 0, G + 3, W, H)
    else if (p.roof !== undefined) {
      box(g, `rgba(12,18,46,${night * 0.3})`, 0, 0, W, G)
      for (const [x, y, w, h] of p.windows ?? []) box(g, `rgba(12,18,46,${night * 0.6})`, x, y, w, h)
    } else if (p.name !== 'space') {
      box(g, `rgba(12,18,46,${night * 0.62})`, 0, 0, W, H)
      for (let i = 0; i < 40; i++) box(g, `rgba(255,240,205,${night * (0.4 + hash(i, 6) * 0.6)})`, hash(i, 4) * W, hash(4, i) * (G - 74), 1, 1)
      if (s.dials.running) for (let i = 1; i < 6; i++) box(g, `rgba(255,190,90,${0.07 * night})`, X - 34 - i * 6, G - 16 - i * 4, i * 12, 16 + i * 4)
    }
  }
  if (siren && !s.still) box(g, Math.floor(t / 260) % 2 ? 'rgba(230,60,40,.17)' : 'rgba(60,110,230,.17)', 0, 0, W, G)
  if (s.close) {
    const { u, tap } = s.close, pic = art(s.close.art)!.pic(false), x = Math.round(W / 2 - pic.width / 2), y = Math.round(G - 20 + (1 - u) * 60) - (p.name === 'lake' ? 0 : 24)
    box(g, `rgba(20,11,7,${0.72 * u})`, 0, 0, W, H); g.drawImage(pic, x, y)
    for (let i = 0; i < 5; i++) { const v = (t / 900 + hash(i, 8)) % 1; box(g, '#8fd0d2', x + 5 + i * 7, y + 60 + v * 14, 1, 2) }
    if (tap > 0) { const q = Math.round((1 - Math.abs(tap * 2 - 1)) * 5); box(g, INK, x + 40 - q, y + 17, 15, 8); box(g, '#a8683f', x + 41 - q, y + 18, 14, 6); box(g, '#d9a07a', x + 41 - q, y + 19, 3, 3) }
  }
  if (s.flash > 0) box(g, `rgba(255,250,235,${s.flash})`, 0, 0, W, H)
}

/** The tallest person and the ground under them, in art pixels. */
const TALL = 56
/** A still scene that fills the screen. `low` is the height, in screen pixels, of what stands on its ground. */
export function backdrop(view: HTMLCanvasElement, snap: Snap, low: number): void {
  const w = innerWidth, h = innerHeight, k = Math.max(2, Math.min(5, Math.floor(w / 106), Math.floor((h - low) / 90))), W = Math.ceil(w / k), H = Math.ceil(h / k), g = view.getContext('2d', { alpha: false })
  if (!g) return
  view.width = W; view.height = H; view.style.width = `${W * k}px`; view.style.height = `${H * k}px`; g.imageSmoothingEnabled = false
  const p = makePlace(snap.place, W, H, Math.max(0, Math.ceil(low / k) - 4))
  // A strip too short for whole people shows only the street: nobody may lose their head. On a phone the title and the buttons need the top 70 pixels
  const seen = h - low < TALL * k + (w < 700 ? 70 : 0) ? { ...snap, people: [] } : snap
  draw(g, p, { ...begin(seen, { left: p.X, right: W - p.X }), t: 900, still: true }, artBox())
}

type Box = [left: number, top: number, right: number, low: number]
/** The part of a scene a small picture shows: left, top, width and height. `alone` means only people, who are shown from the waist up. */
export function frameFor(all: Box[], alone: boolean, widest: number): Box {
  const left = Math.min(...all.map((b) => b[0])), top = Math.min(...all.map((b) => b[1])), right = Math.max(...all.map((b) => b[2])), low = Math.max(...all.map((b) => b[3]))
  const h = Math.min(Math.ceil(Math.max(alone ? 36 : 32, alone ? 0 : low - top + 9, ((right - left + 6) * 44) / 54)), Math.floor((widest * 44) / 54)), w = Math.round((h * 54) / 44)
  return [Math.round((left + right - w) / 2), Math.round(alone ? top - 3 : low + 5 - h), w, h]
}

/**
 * A small still picture, cut out of a real scene. The frame fits what is in it: one person is shown from the waist up, with the whole head, and a thing fills most of the picture.
 * `x` and `y` are only for a picture with nobody and nothing in it. x counts from the place's middle, y from the ground.
 */
export function still(snap: Snap, x = -27, y = -42, art = artBox()): string {
  const W = 160, H = 200, p = makePlace(snap.place, W, H, 40), [c, g] = canvas(W, H), s = begin(snap, { left: p.X, right: W - p.X })
  draw(g, p, { ...s, t: 900, still: true }, art)
  const up = p.roof !== undefined ? TABLE : 0, folk = s.people.map((b): Box => { if (b.pose === 'swim') return [b.x - 24, b.y - 12, b.x + 24, b.y + 12]; const r = reach(b.who, b.pose, b.face); return [b.x - r.left, b.y - r.top, b.x + r.right, b.y] })
  const goods = s.things.map((a): Box => { const o = art(a.art)!.pic(a.on), at = a.y - (needsTable(a.art) ? up : 0); return [a.x - o.width / 2, at - o.height, a.x + o.width / 2, needsTable(a.art) ? a.y : at] })
  const all = [...folk, ...goods]
  const [l, t, w, h] = all.length ? frameFor(all, !goods.length && !s.people.some((b) => b.pose === 'swim'), W) : [x, y, 54, 44]
  const sx = Math.max(0, Math.min(W - w, p.X + l)), sy = Math.max(0, Math.min(H - h, p.G + t))
  return url(w, h, (o) => o.drawImage(c, -sx, -sy))
}
