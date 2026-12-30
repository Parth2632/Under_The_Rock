import { box, canvas, hash, noise, type Ctx } from './pixels'
import { INK, land, soil, trees } from './kit'

/* Places people built: rooms cut open so we can look inside, a street, a beach and a stage. Each is drawn once for this screen. */
interface Drawn { back: HTMLCanvasElement; front: HTMLCanvasElement; windows?: number[][]; roof?: number }
type Paint = (g: Ctx, X: number, top: number, G: number, W: number, wide: boolean) => void
/** How high a room is inside. A person is about 44. */
const TALL = 64

/** The ground, with a floor on top instead of grass. */
const floorOn = (W: number, H: number, G: number, deep: number, foot: number, colors: string[], plank = 0): HTMLCanvasElement => {
  const [front, f] = canvas(W, H)
  soil(f, W, H, G, deep, foot, () => 0)
  f.clearRect(0, 0, W, G)
  colors.forEach((c, i) => box(f, c, 0, G + i, W, 1)); box(f, INK, 0, G + colors.length, W, 1)
  if (plank) for (let x = Math.floor(W / 2) % plank; x < W; x += plank) box(f, INK + '66', x, G + 1, 1, colors.length - 1)
  return front
}
/** A box with a dark edge, a light top and a shaded side. */
const block = (g: Ctx, c: string, x: number, y: number, w: number, h: number, lit = '', dim = '') => { box(g, INK, x - 1, y - 1, w + 2, h + 2); box(g, c, x, y, w, h); if (dim) box(g, dim, x, y + h - 1, w, 1); if (lit) box(g, lit, x, y, w, 1) }
/** A window onto the evening. */
const pane = (g: Ctx, x: number, y: number, w: number, h: number, frame = '#8c5a32') => {
  block(g, frame, x - 2, y - 2, w + 4, h + 4, '#b87f4c')
  ;['#5e7370', '#94836a', '#c68a4f', '#dc8f42', '#e79a43', '#edae5a'].forEach((c, i) => box(g, c, x, y + Math.round((h * i) / 6), w, Math.ceil(h / 6)))
  for (let i = 0; i < w; i++) { const t = 3 + noise((x + i) / 7, 5) * 5; box(g, '#6f5136', x + i, y + h - t, 1, t) }
  box(g, frame, x + Math.floor(w / 2) - 1, y, 2, h); box(g, frame, x, y + Math.floor(h / 2), w, 1)
}
interface Room { wall: string; low: string; line: string; roof: string; floor: string[]; plank?: number; windows?: (X: number, G: number, wide: boolean) => number[][]; paint: Paint }
const room = (r: Room) => (W: number, H: number, foot: number, G: number, deep: number): Drawn => {
  const X = Math.round(W / 2), wide = W >= 180, top = G - TALL, [back, g] = canvas(W, H)
  // The wall goes all the way up, darker away from the lamps. An evening sky over a courtroom looked like a mistake.
  box(g, r.wall, 0, 0, W, G); for (let y = 0; y < top; y += 4) box(g, `rgba(26,15,11,${0.62 - 0.3 * (y / top)})`, 0, y, W, Math.min(4, top - y))
  for (let x = (X % 36) - 36; x < W; x += 36) { box(g, INK + '40', x, 0, 4, top); box(g, '#ffffff12', x + 4, 0, 1, top) }
  for (let i = 0; i < W * 1.4; i++) box(g, hash(i, 3) > 0.5 ? '#ffffff10' : '#00000012', hash(i, 1) * W, top + hash(1, i) * TALL, 2, 1)
  for (let i = 0; i < 5; i++) box(g, `rgba(26,15,11,${0.2 - i * 0.04})`, 0, top + i, W, 1) // the shade under the roof
  box(g, r.low, 0, G - 14, W, 14); box(g, r.line, 0, G - 15, W, 1); box(g, INK + '55', 0, G - 1, W, 1)
  box(g, INK, 0, top - 6, W, 7); box(g, r.roof, 0, top - 5, W, 4); box(g, '#ffffff33', 0, top - 5, W, 1)
  const windows = r.windows?.(X, G, wide) ?? []
  for (const [x, y, w, h] of windows) pane(g, x, y, w, h)
  r.paint(g, X, top, G, W, wide)
  return { back, front: floorOn(W, H, G, deep, foot, r.floor, r.plank), windows, roof: top - 6 }
}
const lampOn = (g: Ctx, x: number, top: number) => { box(g, INK, x, top, 1, 6); block(g, '#d99f35', x - 4, top + 6, 9, 3, '#ffe6a0'); for (let i = 3; i > 0; i--) box(g, 'rgba(255,226,150,.09)', x - 5 - i * 5, top + 9, 11 + i * 10, 6 + i * 6) }
const clock = (g: Ctx, x: number, y: number) => { block(g, '#f6ecd2', x - 4, y - 4, 9, 9); box(g, INK, x, y - 3, 1, 4); box(g, INK, x, y, 3, 1) }
const lines = (g: Ctx, c: string, x: number, y: number, w: number, many: number, gap = 3) => { for (let i = 0; i < many; i++) box(g, c, x, y + i * gap, Math.round(w * (0.55 + hash(i, x) * 0.45)), 1) }
const plant = (g: Ctx, x: number, G: number) => { for (let i = 0; i < 26; i++) { const a = hash(i, x) * 6.3, r = hash(x, i) * 7; box(g, i % 3 ? '#5a6a2e' : '#8a9a42', x + Math.cos(a) * r, G - 17 + Math.sin(a) * r, 2, 2) } block(g, '#b4552f', x - 3, G - 9, 8, 9, '#d9773f') }

const home = room({
  wall: '#b98a5e', low: '#a2724a', line: '#8c5a32', roof: '#8f3a2b', floor: ['#b9764a', '#9a5a38', '#9a5a38', '#7d452c'], plank: 13,
  windows: (X, G, wide) => (wide ? [[X - 96, G - 48, 26, 26], [X + 64, G - 48, 26, 26]] : [[X - 48, G - 48, 22, 24]]),
  paint: (g, X, top, G, W, wide) => {
    for (const [x, w] of wide ? [[X - 96, 26], [X + 64, 26]] : [[X - 48, 22]]) { box(g, INK, x - 6, G - 53, w + 12, 2); for (const s of [0, 1]) for (let i = 0; i < 5; i++) box(g, i % 2 ? '#a8513f' : '#c96a4f', s ? x + w - 1 + i : x - 4 + i, G - 51, 1, 31) }
    // A sofa against the wall.
    block(g, '#2f7f79', X - 14, G - 22, 44, 12, '#57a59c'); block(g, '#266a65', X - 14, G - 12, 44, 8, '#3f8f88'); block(g, '#2f7f79', X - 19, G - 17, 6, 14, '#57a59c'); block(g, '#2f7f79', X + 29, G - 17, 6, 14, '#57a59c'); box(g, INK, X - 16, G - 3, 3, 3); box(g, INK, X + 29, G - 3, 3, 3); block(g, '#e8b93f', X - 9, G - 18, 8, 7, '#ffe6a0'); box(g, '#1d5753', X + 8, G - 21, 1, 16)
    // Family pictures and a calendar.
    block(g, '#6b4122', X - 6, top + 12, 13, 11, '#a87143'); box(g, '#e8d3ad', X - 4, top + 14, 9, 7); box(g, '#6d4630', X - 2, top + 16, 2, 5); box(g, '#a8513f', X + 1, top + 17, 2, 4)
    block(g, '#f6ecd2', X + 12, top + 11, 11, 13); box(g, '#b3331f', X + 12, top + 11, 11, 4); for (let i = 0; i < 9; i++) box(g, '#8f7c62', X + 14 + (i % 3) * 3, top + 17 + Math.floor(i / 3) * 2, 1, 1)
    if (wide) { block(g, '#7a4a2b', X - 134, G - 44, 24, 44, '#a87143'); block(g, '#8c5a32', X - 131, G - 41, 18, 41); box(g, '#e8b93f', X - 116, G - 22, 2, 2); block(g, '#7a4a2b', X + 104, G - 36, 32, 36, '#a87143'); for (let r = 0; r < 3; r++) { box(g, '#3b2212', X + 106, G - 34 + r * 12, 28, 9); for (let i = 0; i < 8; i++) box(g, ['#c04a34', '#3f8a80', '#e8b93f', '#efe6d0'][Math.floor(hash(i, r) * 4)], X + 107 + i * 3, G - 32 + r * 12 + Math.floor(hash(r, i) * 2), 2, 7) } plant(g, X + 52, G); lampOn(g, X - 50, top) } else plant(g, X + 50, G)
    void W
  },
})
const office = room({
  wall: '#8f9a8c', low: '#74806f', line: '#5c6757', roof: '#4d5a63', floor: ['#8b8577', '#6b665a', '#6b665a', '#514d44'], plank: 16,
  windows: (X, G, wide) => (wide ? [[X - 116, G - 50, 34, 30], [X - 72, G - 50, 34, 30], [X + 66, G - 50, 34, 30]] : [[X - 50, G - 50, 32, 28]]),
  paint: (g, X, top, G, _W, wide) => {
    // City roofs and blinds in the windows.
    for (const [x, w, h] of wide ? [[X - 116, 34, 30], [X - 72, 34, 30], [X + 66, 34, 30]] : [[X - 50, 32, 28]]) { for (let i = 0; i < w - 3; i += 6) { const t = 6 + Math.floor(hash(i, x) * 11); box(g, i % 4 ? '#4d5a63' : '#5e6d70', x + i, G - 50 + h - t, 6, t); box(g, '#ffd27a', x + i + 2, G - 48 + h - t, 1, 1); box(g, '#ffd27a', x + i + 4, G - 45 + h - t, 1, 1) } for (let i = 0; i < 4; i++) box(g, '#d9d3c3', x, G - 50 + i * 2, w, 1) }
    clock(g, X, top + 12)
    // A board full of notes.
    block(g, '#b98d58', X + 12, top + 11, 32, 20, '#d3aa74'); for (const [x, y, c] of [[14, 13, '#f6ecd2'], [23, 14, '#ffe6a0'], [33, 13, '#a9d3d6'], [16, 22, '#e8a68c'], [28, 22, '#f6ecd2']] as [number, number, string][]) { box(g, c, X + x, top + y, 7, 7); box(g, '#5c6757', X + x + 1, top + y + 2, 4, 1); box(g, '#5c6757', X + x + 1, top + y + 4, 5, 1) }
    // Drawers with files on top.
    block(g, '#6d7a7e', X - 12, G - 26, 18, 26, '#a9b5b8'); for (let i = 0; i < 3; i++) { box(g, INK, X - 12, G - 18 + i * 9, 18, 1); box(g, '#d3dcdc', X - 6, G - 22 + i * 9, 6, 1) } for (let i = 0; i < 4; i++) box(g, ['#c04a34', '#efe6d0', '#3f8a80', '#e8b93f'][i], X - 11 + i * 4, G - 34, 3, 7)
    if (wide) { block(g, '#a9d3d6', X + 112, G - 34, 10, 12, '#dff3e6'); block(g, '#e6e0d2', X + 111, G - 21, 12, 21, '#fffaf0'); box(g, '#c04a34', X + 114, G - 18, 2, 2); box(g, '#3b5a78', X + 118, G - 18, 2, 2); plant(g, X - 126, G) } else plant(g, X + 50, G)
  },
})
const court = room({
  wall: '#7a4a2b', low: '#5f3820', line: '#a87143', roof: '#4a2b1a', floor: ['#8f3a2b', '#7a2f24', '#7a2f24', '#5a2119'],
  paint: (g, X, top, G, W, wide) => {
    // Wooden panels.
    for (let x = (X % 18) - 18; x < W; x += 18) { box(g, '#5f3820', x, top, 1, TALL); box(g, '#94603a', x + 1, top, 1, TALL); box(g, '#6b4025', x + 4, top + 8, 11, 36); box(g, '#8a5633', x + 4, top + 44, 11, 1) }
    // The scales, over the judge's seat.
    const J = X + (wide ? 74 : 30)
    block(g, '#3b2212', J - 14, top + 5, 28, 21, '#a87143'); box(g, '#e8b93f', J, top + 8, 1, 14); box(g, '#e8b93f', J - 4, top + 22, 9, 1); box(g, '#e8b93f', J - 8, top + 10, 17, 1); for (const s of [-8, 8]) { box(g, '#c98f2f', J + s, top + 11, 1, 5); box(g, '#ffe6a0', J + s - 3, top + 16, 7, 2) }
    // A high chair, and the bench in front of it.
    block(g, '#8f2f2a', J - 7, G - 38, 14, 18, '#c0564a'); block(g, '#8c5a32', J - 24, G - 24, 48, 24, '#c9905c'); box(g, '#a87143', J - 24, G - 23, 48, 2); for (const x of [-20, -5, 10]) { box(g, '#6b4025', J + x, G - 17, 11, 13); box(g, '#a87143', J + x, G - 4, 11, 1) } block(g, '#f6ecd2', J - 18, G - 28, 8, 3)
    // The rail on the other side, and shelves of law books.
    const R = X - (wide ? 76 : 50)
    for (let i = 0; i < 6; i++) block(g, '#a87143', R + i * 6, G - 16, 2, 16); block(g, '#8c5a32', R - 3, G - 19, 38, 3, '#c9905c')
    const B = X - (wide ? 132 : 48); block(g, '#4a2b1a', B, top + 7, 28, 26, '#a87143'); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) box(g, ['#8f3a2b', '#3f5a54', '#c98a3a', '#d9c49a'][Math.floor(hash(i, r + 9) * 4)], B + 1 + i * 3, top + 9 + r * 12, 2, 10)
    if (wide) { lampOn(g, X - 30, top); lampOn(g, X + 20, top) }
  },
})
const school = room({
  wall: '#c9a86a', low: '#5f8a7a', line: '#3f6a5c', roof: '#a4694a', floor: ['#a39d92', '#7d786f', '#7d786f', '#5e5a52'], plank: 20,
  windows: (X, G, wide) => (wide ? [[X - 112, G - 48, 26, 26], [X + 78, G - 48, 26, 26]] : []),
  paint: (g, X, top, G, _W, wide) => {
    // The blackboard, with sums and a drawing on it.
    const w = wide ? 88 : 62, x = X - (wide ? 44 : 38)
    block(g, '#8c5a32', x - 2, top + 9, w + 4, 32, '#b87f4c'); box(g, '#2f5548', x, top + 11, w, 28); for (let i = 0; i < 18; i++) box(g, '#ffffff12', x + hash(i, 2) * (w - 12), top + 12 + hash(2, i) * 25, 12, 1)
    lines(g, '#e9efe2', x + 5, top + 16, 22, 4, 5); box(g, '#ffe6a0', x + 5, top + 34, 14, 1)
    const c = x + w - 16; for (let a = 0; a < 6.3; a += 0.2) box(g, '#e9efe2', c + Math.cos(a) * 8, top + 24 + Math.sin(a) * 8, 1, 1); for (let a = 0; a < 6.3; a += 0.8) box(g, '#ffd27a', c + Math.cos(a) * 11, top + 24 + Math.sin(a) * 11, 1, 1)
    box(g, '#a87143', x + 4, top + 41, w - 8, 1); box(g, '#fff', x + 10, top + 40, 4, 1); box(g, '#ffb0a0', x + 17, top + 40, 3, 1)
    // Desks with benches.
    for (const d of wide ? [X - 132, X - 74, X + 46, X + 104] : [X + 32]) { block(g, '#a87143', d, G - 15, 24, 3, '#c9905c'); block(g, '#7a4a2b', d + 2, G - 11, 3, 11); block(g, '#7a4a2b', d + 19, G - 11, 3, 11); block(g, '#c04a34', d + 5, G - 18, 7, 2, '#e07a5f') }
    // A row of paper flags.
    if (!wide) { block(g, '#f6ecd2', X + 34, top + 11, 14, 18); for (let i = 0; i < 6; i++) box(g, ['#c04a34', '#3f8a80', '#e8b93f'][i % 3], X + 36 + (i % 2) * 6, top + 13 + Math.floor(i / 2) * 5, 4, 3) }
  },
})
/** Small shops, a pole full of wires, and a road. */
const street = (W: number, H: number, foot: number, G: number, deep: number): Drawn => {
  const X = Math.round(W / 2), [back, g] = canvas(W, H)
  land(g, W, G, X + (W < 180 ? 14 : 76), G - 66); trees(g, G, W < 180 ? [[X + 6, 1.15]] : [[X - 28, 1.2], [X + 44, 1.1]])
  const shop = (x: number, w: number, h: number, wall: string, cloth: string, open: boolean) => {
    block(g, wall, x, G - h, w, h, '#ffffff44'); for (let i = 0; i < w; i += 5) box(g, '#00000014', x + i, G - h + 2, 1, h - 2)
    if (h > 46) for (let i = 0; i < 2; i++) { block(g, '#5a4636', x + 5 + i * (w - 18), G - h + 5, 8, 9); box(g, i ? '#ffd27a' : '#8fc7cc', x + 5 + i * (w - 18), G - h + 5, 8, 9); box(g, INK, x + 9 + i * (w - 18), G - h + 5, 1, 9) }
    block(g, cloth, x + 2, G - 37, w - 4, 7, '#ffffff55'); lines(g, '#fff4d8', x + 7, G - 35, w - 14, 2, 3)
    block(g, open ? '#4a2b1a' : '#8d938c', x + 4, G - 24, w - 8, 24)
    if (open) { for (let r = 0; r < 2; r++) { box(g, '#8c5a32', x + 5, G - 17 + r * 7, w - 10, 1); for (let i = 0; i < (w - 12) / 4; i++) box(g, ['#c04a34', '#e8b93f', '#3f8a80', '#efe6d0', '#d9773f'][Math.floor(hash(i + x, r) * 5)], x + 6 + i * 4, G - 21 + r * 7, 3, 4) } block(g, '#a87143', x + 4, G - 8, w - 8, 8, '#c9905c') } else for (let y = 0; y < 23; y += 3) box(g, '#6b706a', x + 4, G - 23 + y, w - 8, 1)
    for (let i = 0; i < w + 4; i++) { const c = Math.floor(i / 4) % 2; box(g, c ? '#f1e4c2' : cloth, x - 2 + i, G - 29, 1, 5 + (i % 4 === 1 || i % 4 === 2 ? 1 : 0)) }
    box(g, INK, x - 2, G - 30, w + 4, 1)
  }
  if (W < 180) { shop(X - 58, 40, 56, '#b9785a', '#a8513f', true); shop(X + 24, 40, 46, '#7f9a92', '#c98a3a', false) }
  else { shop(X - 146, 42, 46, '#7f9a92', '#c98a3a', false); shop(X - 98, 46, 58, '#b9785a', '#a8513f', true); shop(X + 62, 42, 48, '#c9a86a', '#2f7f79', true); shop(X + 110, 44, 58, '#9a7f8a', '#8f3a2b', false); shop(X - 200, 48, 58, '#c9a86a', '#2f7f79', true); shop(X + 160, 46, 46, '#b9785a', '#5a7a34', true) }
  for (const p of W < 180 ? [X + 14] : [X - 44, X + 54]) { block(g, '#6b6459', p, G - 62, 2, 62); block(g, '#6b6459', p - 7, G - 58, 16, 1); block(g, '#4a4640', p + 3, G - 50, 5, 7, '#8d938c') }
  for (const [dy, sag] of [[-59, 5], [-58, 9], [-55, 4]]) for (let x = 0; x < W; x++) box(g, '#2a1d18', x, G + dy + Math.sin((((x - X) / 98 + 10.55) % 1) * Math.PI) * sag, 1, 1)
  return { back, front: floorOn(W, H, G, deep, foot, ['#b5a48c', '#8a7a68', '#4d4a46', '#4d4a46', '#d9c49a', '#45423e', '#45423e'], 9) }
}
/** Sand, with the sea behind it. The sun goes down into the water. */
const sea = (W: number, H: number, foot: number, G: number, deep: number): Drawn => {
  const X = Math.round(W / 2), [back, g] = canvas(W, H), S = G - 26
  land(g, W, S + 14, X + (W < 180 ? 8 : 60), S - 30)
  ;['#3f8791', '#377a87', '#2f717e', '#2f717e', '#3f8791'].forEach((c, i) => box(g, c, 0, S + i * 4, W, 5)); box(g, '#ffe2a0', 0, S, W, 1)
  for (let i = 0; i < W / 2; i++) box(g, i % 3 ? '#8fc4bf77' : '#ffe2a0aa', hash(i, 5) * W, S + 2 + hash(5, i) * 16, 3 + hash(i, 1) * 5, 1)
  for (let i = 0; i < 9; i++) box(g, '#ffd27a88', X + (W < 180 ? 14 : 66) + hash(i, 8) * 12, S + 1 + i * 2, 10 - i / 2, 1)
  for (let x = 0; x < W; x++) { const e = S + 19 + Math.round(noise(x / 11, 3) * 3); box(g, '#f3fff6', x, e, 1, 1); box(g, '#a98a5c', x, e + 1, 1, 2); box(g, '#d2ac73', x, e + 3, 1, G - e); if (hash(x, 2) > 0.7) box(g, '#e8c98f', x, e + 3 + hash(2, x) * 4, 2, 1) }
  // A fishing boat far out, and palm trees.
  const b = X - (W < 180 ? 30 : 84); box(g, INK, b, S - 9, 1, 9); for (let i = 0; i < 7; i++) box(g, '#efe6d0', b + 1, S - 9 + i, i, 1); block(g, '#8f3a2b', b - 6, S - 1, 15, 3, '#c0564a')
  for (const [x, lean] of W < 180 ? [[X + 50, -1]] : [[X - 128, 1], [X + 112, -1], [X + 136, 1]]) {
    for (let i = 0; i < 44; i++) { const px = x + lean * Math.round((i / 44) ** 2 * 9); box(g, INK, px - 1, G - 2 - i, 5, 1); box(g, i % 5 ? '#8a6440' : '#5f4229', px, G - 2 - i, 3, 1) }
    const px = x + lean * 9 + 1, py = G - 46
    for (const [dx, dy] of [[-1, -0.5], [1, -0.5], [-0.9, 0.35], [0.9, 0.35], [-0.35, -0.9], [0.45, -0.85]]) for (let i = 0; i < 15; i++) { const y = py + dy * i + (i * i) / 26; box(g, INK + '88', px + dx * i, y + 2, 2, 1); box(g, i % 3 ? '#5f7a34' : '#86a045', px + dx * i, y, 2, 2) }
    box(g, '#6b4122', px - 2, py + 2, 3, 3); box(g, '#6b4122', px + 2, py + 3, 3, 3)
  }
  return { back, front: floorOn(W, H, G, deep, foot, ['#e8c98f', '#d2ac73', '#c39a63', '#b58c58', '#a37c4d']) }
}
/** An open stage at a show, with the crowd's heads in front. */
const stage = (W: number, H: number, foot: number, G: number, deep: number): Drawn => {
  const X = Math.round(W / 2), out = Math.min(108, X - 5), top = G - TALL, [back, g] = canvas(W, H)
  land(g, W, G, X + 90, G - 76)
  for (let x = X - out; x < X + out; x++) { const f = Math.sin(x / 2.6) + noise(x / 5, 1) - 0.5; box(g, f > 0.5 ? '#8f2f2a' : f > -0.4 ? '#742421' : '#5a1a19', x, top + 4, 1, TALL - 4) }
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const x = s < 0 ? X - out + i : X + out - 1 - i, f = Math.sin(i / 1.5); box(g, f > 0.3 ? '#c0483c' : f > -0.5 ? '#a13a31' : '#7d2925', x, top + 4, 1, TALL - 4 - Math.max(0, i - 9)); box(g, '#e8b93f', x, G - 1 - Math.max(0, i - 9), 1, 1) }
  for (let x = X - out; x < X + out; x++) { const h = 6 + Math.abs(Math.sin((x - X) / 7)) * 4; box(g, x % 3 ? '#a13a31' : '#c0483c', x, top + 3, 1, h); box(g, '#e8b93f', x, top + 3 + h, 1, 1) }
  // The bar with the lights.
  box(g, INK, X - out - 4, top - 4, out * 2 + 8, 7); box(g, '#8d938c', X - out - 3, top - 3, out * 2 + 6, 1); box(g, '#5e635c', X - out - 3, top + 1, out * 2 + 6, 1); for (let x = X - out; x < X + out; x += 6) { box(g, '#8d938c', x, top - 2, 2, 1); box(g, '#5e635c', x + 2, top - 1, 2, 1); box(g, '#8d938c', x + 4, top, 1, 1) }
  for (const s of [-1, 1]) block(g, '#5e635c', s < 0 ? X - out - 4 : X + out + 1, top - 3, 3, TALL + 3, '#8d938c')
  const spots = W < 180 ? [-32, 0, 32] : [-76, -38, 0, 38, 76]
  for (const s of spots) { const x = X + s; block(g, '#3d3833', x - 3, top + 3, 7, 5, '#8d938c'); box(g, '#fff3c9', x - 2, top + 8, 5, 1); for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(255,232,170,.09)'; g.beginPath(); g.moveTo(x - 2, top + 9); g.lineTo(x + 3, top + 9); g.lineTo(x - s * 0.3 + 17 - i * 6, G); g.lineTo(x - s * 0.3 - 17 + i * 6, G); g.fill() } }
  const front = floorOn(W, H, G, deep, foot, ['#c9905c', '#a87143', '#8c5a32', '#6b4122'], 11), f = front.getContext('2d')!
  for (let x = 2, i = 0; x < W; x += 9 + hash(i, 4) * 4, i++) { const y = G + 6 + Math.floor(hash(4, i) * 3); box(f, '#160c08', x, y, 6, 7); box(f, '#160c08', x + 1, y - 1, 4, 1); box(f, '#160c08', x - 2, y + 6, 10, 8); box(f, '#c98a4a', x + 1, y - 1, 3, 1); if (hash(i, 7) > 0.8) { box(f, '#160c08', x + 7, y - 5, 2, 9); box(f, '#8fe0d8', x + 6, y - 8, 4, 3) } }
  return { back, front }
}
export const BUILT = { street, home, office, court, school, sea, stage }
/** What the writer is told about each of these. */
export const BUILT_FOR_WRITERS: Record<keyof typeof BUILT, string> = {
  street: 'a street with small shops', home: 'a living room with a sofa', office: 'an office with files and a notice board', court: 'a courtroom', school: 'a classroom with a blackboard', sea: 'a beach by the sea', stage: 'a stage at a show, with a crowd',
}
