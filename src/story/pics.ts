import { box, canvas, hash, noise, type Ctx } from './pixels'
import { card, dusk, INK, PH, PW, SIDE } from './kit'
import { diver, figure, reach } from './people'
import { lampPost, makePlace } from './places'
import { BUILT } from './rooms'
import { bigPhone, drawTable, drawThing, needsTable, phoneArt, pump, speaker, type ArtBox } from './things'
import type { Card, Moment } from './types'

/* The two pictures you choose from. A back is painted here; people and things are put on it by the story. */
const sea = (g: Ctx, top: number) => { ;['#3f8791', '#2f717e', '#265f6e', '#1d4e5e'].forEach((c, i) => box(g, c, -SIDE, top + ((PH - top) * i) / 4, PW + SIDE * 2, Math.ceil((PH - top) / 4) + 1)); box(g, '#ffe2a0', -SIDE, top, PW + SIDE * 2, 1); for (let i = 0; i < 26; i++) box(g, '#8fc4bf66', hash(i, 5) * (PW + SIDE * 2) - SIDE, top + 3 + hash(5, i) * (PH - top - 5), 4, 1) }
/** The lake cut open: how much water is left, and whether the phone is still under it. */
const level = (g: Ctx, top: number) => {
  dusk(g, 7)
  for (let y = 8; y < PH; y++) for (let x = 0; x < PW; x++) box(g, noise(x / 6, y / 3) > 0.5 ? '#7d5a3b' : '#6c4c32', x, y, 1, 1)
  sea(g, top)
  for (let x = 24; x < 98; x += 5) box(g, '#e9d9ae', x, 12, 3, 1)
  g.drawImage(phoneArt(top < 30), 55, 25)
  if (top < 30) box(g, '#2f717e66', 55, 25, 11, 15)
  for (let y = 8; y < PH; y++) { const l = 24 + (y - 8) * 0.36 + noise(y / 3, 2) * 2, r = 97 - (y - 8) * 0.36 - noise(y / 3, 8) * 2; box(g, '#643a22', -SIDE, y, l + SIDE, 1); box(g, '#643a22', r, y, PW - r + SIDE, 1); box(g, '#4a2a1a', l - 1, y, 1, 1); box(g, '#4a2a1a', r, y, 1, 1) }
  for (let i = 0; i < 30; i++) box(g, '#7b4a2b', (i % 2 ? 0 : 100) + hash(i, 1) * 18, 11 + hash(1, i) * 27, 2, 1)
  for (const [x, w] of [[-SIDE, 24 + SIDE], [97, 23 + SIDE]]) { box(g, '#93a04a', x, 7, w, 1); box(g, '#5f7030', x, 8, w, 1) }
}
const close = (g: Ctx, lit: boolean) => {
  box(g, lit ? '#1f4a4d' : '#2a1a13', -SIDE, 0, PW + SIDE * 2, PH)
  for (let i = 5; i > 0; i--) if (lit) box(g, '#8fe0d81f', 60 - 16 - i * 5, 2 - i * 2, 32 + i * 10, 44)
  g.drawImage(bigPhone(lit), 41, 5)
  if (!lit) for (let i = 0; i < 9; i++) box(g, '#8fd0d2', 34 + hash(i, 2) * 52, 4 + hash(2, i) * 32, 1, 3)
}
const night = (g: Ctx) => { dusk(g); box(g, 'rgba(14,20,48,.62)', -SIDE, 0, PW + SIDE * 2, PH) }
const lamps = (...at: number[]) => (g: Ctx) => { night(g); for (const x of at) { for (let i = 4; i > 0; i--) box(g, 'rgba(255,232,160,.1)', x - 9 - i * 3, 3 - i * 3, 19 + i * 6, 12 + i * 6); lampPost(g, x, 74, 1, 1) } }
/** `over` goes in front of the people. */
const BACKS: Record<string, { paint: (g: Ctx) => void; over?: (g: Ctx) => void }> = {
  dusk: { paint: (g) => dusk(g) },
  night: { paint: night },
  'night-lamps': { paint: lamps(32, 88) }, 'night-lamp-left': { paint: lamps(34) }, 'night-lamp-right': { paint: lamps(86) },
  underwater: { paint: (g) => { dusk(g, 5); sea(g, 6) }, over: (g) => { for (const [x, y] of [[80, 14], [82, 9], [79, 18]]) box(g, '#dff3e6', x, y, 2, 2) } },
  pumping: { paint: (g) => { dusk(g); box(g, '#2f717e', 80, 34, 40 + SIDE, 6); box(g, '#8fc4bf', 80, 34, 40 + SIDE, 1); box(g, INK, 65, 24, 20, 4); box(g, '#3f5a54', 65, 25, 19, 2); box(g, INK, 82, 24, 4, 14); box(g, '#3f5a54', 83, 25, 2, 12); g.drawImage(pump(), 44, 13); for (let i = 0; i < 24; i++) box(g, i % 3 ? '#6fb3b4' : '#dff3e6', 44 - hash(i, 1) * 16, 25 + hash(i, 1) ** 2 * 10 + hash(1, i) * 2, 3, 2); for (let i = 0; i < 4; i++) box(g, '#4d3d35cc', 58 - i * 3, 9 - i * 3, 3 + i, 3) } },
  'home-at-night': { paint: (g) => { dusk(g); box(g, '#1a1a3a66', -SIDE, 0, PW + SIDE * 2, PH); box(g, INK, 44, 15, 34, 20); box(g, '#a95f3f', 45, 16, 32, 18); box(g, '#84452f', 45, 16, 4, 18); for (let i = 0; i < 9; i++) box(g, i ? '#7a3522' : INK, 59 - i * 2.4, 5 + i, 4 + i * 4.8, 1); box(g, '#3f2219', 50, 22, 8, 12); box(g, '#ffc861', 64, 21, 8, 7); box(g, '#ffe5a0', 64, 21, 3, 3); box(g, INK, 67, 21, 1, 7); for (let i = 1; i < 4; i++) box(g, '#ffc86118', 64 - i * 3, 21 - i * 2, 8 + i * 6, 7 + i * 4) } },
  'lake-high': { paint: (g) => level(g, 20) }, 'lake-low': { paint: (g) => level(g, 36) },
  'phone-on': { paint: (g) => close(g, true) }, 'phone-off': { paint: (g) => close(g, false) },
  'dirty-water': { paint: (g) => { dusk(g, 36); box(g, INK, 48, 5, 25, 32); box(g, '#d7e3dc', 49, 5, 23, 31); box(g, '#7d6a3c', 51, 14, 19, 20); box(g, '#a08a52', 51, 14, 19, 2); for (const [x, y] of [[54, 19], [63, 22], [58, 27], [66, 17], [65, 29]]) box(g, '#4f4326', x, y, 2, 2); box(g, '#f3fff6', 50, 7, 1, 26) } },
  wheat: { paint: (g) => dusk(g), over: (g) => { const [w, c] = canvas(PW + SIDE * 2, 26); for (let r = 0; r < 4; r++) for (let x = r % 3; x < PW + SIDE * 2; x += 4) { const h = 9 + noise(x / 7, r) * 6, y = 14 + r * 4; box(c, '#8c7a2e', x, y - h, 1, h); box(c, r > 1 ? '#e0b24a' : '#c4963d', x - 1, y - h - 2, 2, 5) } g.drawImage(w, -SIDE, 20) } },
  loud: { paint: (g) => { night(g); for (const f of [1, -1]) for (let i = 1; i < 4; i++) for (let a = -0.8; a <= 0.8; a += 0.06) box(g, '#ffd27a', 60 + f * (9 + Math.cos(a) * i * 7), 20 + Math.sin(a) * i * 7, 2, 1); g.drawImage(speaker(), 51, 6) } },
  'ball-coming': { paint: night, over: (g) => { box(g, INK, 34, 16, 7, 5); box(g, INK, 35, 15, 5, 7); box(g, '#f7f1e2', 35, 16, 5, 5); for (let i = 1; i < 4; i++) box(g, `rgba(255,240,200,${0.7 - i * 0.18})`, 34 - i * 5, 17, 4, 2) } },
  radio: { paint: night, over: (g) => { for (let i = 0; i < 3; i++) for (let a = -0.7; a <= 0.7; a += 0.08) box(g, '#ffd27a', 66 + Math.cos(a) * (4 + i * 5), 14 + Math.sin(a) * (4 + i * 5), 1, 1) } },
  trophy: { paint: (g) => { lamps(30, 90)(g); box(g, INK, 50, 7, 20, 14); box(g, '#f0c04c', 51, 8, 18, 9); box(g, '#ffe6a0', 53, 8, 3, 9); box(g, INK, 46, 9, 5, 7); box(g, '#f0c04c', 47, 10, 4, 5); box(g, INK, 48, 11, 3, 3); box(g, INK, 69, 9, 5, 7); box(g, '#f0c04c', 69, 10, 4, 5); box(g, INK, 69, 11, 3, 3); box(g, INK, 53, 17, 14, 5); box(g, '#d99f35', 54, 17, 12, 3); box(g, INK, 57, 20, 6, 8); box(g, '#d99f35', 58, 20, 4, 8); box(g, INK, 51, 27, 18, 7); box(g, '#7a4a2c', 52, 28, 16, 5) } },
  'police-lights': { paint: (g) => { night(g); box(g, 'rgba(230,60,40,.28)', -SIDE, 0, 60 + SIDE, PH); box(g, 'rgba(70,120,240,.28)', 60, 0, 60 + SIDE, PH) } },
  space: { paint: (g) => { box(g, '#0c1024', -SIDE, 0, PW + SIDE * 2, PH); for (let i = 0; i < 40; i++) box(g, i % 4 ? '#ffe9b8' : '#8fb4d8', hash(i, 1) * (PW + SIDE * 2) - SIDE, hash(1, i) * PH, 1, 1) } },
}
for (const name of Object.keys(BUILT) as (keyof typeof BUILT)[]) BACKS[name] = { paint: (g) => { const p = makePlace(name, PW + SIDE * 2, 160, 40); for (const c of [p.back, p.front!]) g.drawImage(c, -SIDE, 34 - p.G) } }
export const BACK_NAMES = Object.keys(BACKS)

/** People stand with their feet at 48, or lower when their head, hat or hands would not fit, unless the story says otherwise. Small things in a room lie on a table. */
export const paintCard = (c: Card, art: ArtBox): string => card((g) => {
  const back = BACKS[c.back]
  back.paint(g)
  // A phone shows only the middle of a card, from about 31 to 89. A person and a thing side by side move in until both fit.
  const beside = (o: { art: string; x: number; on?: boolean }) => (c.people?.length && o.x > 60 ? Math.max(66, Math.min(o.x, 88 - art(o.art)!.pic(o.on ?? false).width / 2)) : o.x)
  for (const o of c.things ?? []) { const x = beside(o), table = c.back in BUILT && needsTable(o.art) && o.y < 34; if (table) drawTable(g, x, 39, 14); drawThing(g, art(o.art)!, x, table ? 25 : o.y, o.on ?? false, 60) }
  c.people?.forEach((p) => { if (p.pose === 'swim') diver(g, p.face, p.x, p.y ?? 20, 60, 0.12); else figure(g, p.who, p.pose, p.face, c.things?.length && c.people!.length === 1 && p.x < 44 ? Math.max(p.x, Math.min(46, 32 + reach(p.who, p.pose, p.face).left)) : p.x, p.y ?? Math.max(48, reach(p.who, p.pose, p.face).top + 2), 150, false) })
  back.over?.(g)
})
export const cardPics = (moments: Moment[], art: ArtBox): [string, string][] => moments.map(({ cards: [a, b] }) => [paintCard(a, art), paintCard(b, art)])
