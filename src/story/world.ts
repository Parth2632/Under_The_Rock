import { box, canvas, hash, type Ctx } from '../dig/pixels'
import { begin, type Body, type State, type Thing } from './act'
import { birds, INK, url } from './kit'
import { diver, figure } from './people'
import { behind, LAKE_DEEP, makePlace, pumping, splashes, water, waterTop, type Place } from './places'
import { artBox, drawThing, type ArtBox } from './things'
import type { Snap } from './types'

/** Paints one moment of any story from its state. */
export function draw(g: Ctx, p: Place, s: State, art: ArtBox): void {
  const { W, H, X, G } = p, { t } = s, { night, siren } = s.dials
  const show = (a: Thing) => drawThing(g, art(a.art)!, X + a.x, G + a.y, a.on && !(s.still && a.art === 'speaker'), t, a.turn)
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
      for (const [x, y, w, h] of [[0, 0, W, p.roof], ...(p.windows ?? [])]) box(g, `rgba(12,18,46,${night * 0.72})`, x, y, w, h)
      for (let i = 0; i < 30; i++) box(g, `rgba(255,240,205,${night * (0.4 + hash(i, 6) * 0.6)})`, hash(i, 4) * W, hash(4, i) * (p.roof - 4), 1, 1)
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

/** A small still picture, cut out of a real scene. x counts from the place's middle, y from the ground. */
export function still(snap: Snap, x: number, y: number, art = artBox()): string {
  const W = 120, H = 200, p = makePlace(snap.place, W, H, 40), [c, g] = canvas(W, H)
  draw(g, p, { ...begin(snap, { left: p.X, right: W - p.X }), t: 900, still: true }, art)
  return url(54, 44, (o) => o.drawImage(c, -(p.X + x), -(p.G + y)))
}
