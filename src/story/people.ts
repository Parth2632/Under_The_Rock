import { canvas, hex, type Ctx, type Rgb } from './pixels'

/* The people. Each is a small skeleton with round limbs, lit from the right by the evening sun. Poses are joint angles, so a person moves from one to the next instead of jumping. */
export type Who = keyof typeof LOOKS
export type Pose = 'stand' | 'selfie' | 'grab' | 'hold' | 'point' | 'call' | 'sad' | 'talk' | 'camera' | 'mic' | 'walk' | 'sorry' | 'bat' | 'swing' | 'bowl' | 'six' | 'radio' | 'listen' | 'cheer' | 'announce'
type Item = 'phone' | 'dead' | 'mic' | 'camera' | 'bat' | 'radio' | 'none'
/** Angles run from straight down, forwards. near arm, far arm, near leg, far leg: upper then lower part. */
interface Joints { lean: number; head: number; na: number; nb: number; fa: number; fb: number; la: number; lb: number; ra: number; rb: number; dy: number; /** which way the bat points */ it: number }
const REST: Joints = { lean: 0.02, head: 0, na: -0.1, nb: 0.12, fa: 0.06, fb: 0.2, la: -0.13, lb: -0.1, ra: 0.16, rb: 0.04, dy: 0, it: -0.3 }
export const POSES: Record<Pose, Partial<Joints> & { item?: Item; mouth?: 'open' | 'smile' | 'low' | 'laugh'; wide?: 1 }> = {
  stand: {}, walk: {},
  selfie: { na: 1.75, nb: 2.55, fa: -0.35, fb: 0.9, lean: -0.08, head: -0.12, item: 'phone', mouth: 'smile' },
  grab: { na: 1.75, nb: 1.45, fa: 2.05, fb: 1.75, lean: 0.34, head: 0.05, la: -0.35, lb: -0.55, ra: 0.42, rb: 0.05, dy: 1, mouth: 'open', wide: 1 },
  hold: { na: 0.45, nb: 1.95, fa: 0.5, fb: 1.7, lean: 0.08, head: 0.3, item: 'dead', mouth: 'low' },
  point: { na: 1.5, nb: 1.52, lean: 0.06, mouth: 'open' },
  call: { na: 0.75, nb: 2.75, fa: -0.3, fb: 0.9, head: -0.05, item: 'phone', mouth: 'open' },
  sad: { na: 0.06, nb: 0.12, fa: 0.2, fb: 0.26, lean: 0.16, head: 0.42, dy: 0.6, mouth: 'low' },
  talk: { na: 0.55, nb: 1.9, fa: 0.75, fb: 2.0, lean: -0.05, head: -0.05, mouth: 'open' },
  mic: { na: 1.15, nb: 1.75, fa: 0.15, fb: 1.2, lean: 0.08, item: 'mic' },
  camera: { na: 1.3, nb: 2.7, fa: 1.5, fb: 2.6, lean: 0.03, head: 0.02, item: 'camera' },
  bat: { na: 0.4, nb: 0.85, fa: 0.6, fb: 0.7, lean: 0.26, head: 0.05, la: -0.3, lb: -0.12, ra: 0.36, rb: -0.05, dy: 1, it: -0.45, item: 'bat' },
  swing: { na: 1.9, nb: 2.35, fa: 1.7, fb: 2.2, lean: -0.12, head: -0.3, la: -0.42, lb: -0.35, ra: 0.42, rb: 0.1, dy: 0.6, it: 3.7, item: 'bat', mouth: 'open' },
  bowl: { na: 2.9, nb: 3.0, fa: 1.2, fb: 0.9, lean: 0.24, la: -0.5, lb: -0.9, ra: 0.5, rb: 0.1, dy: 0.8 },
  six: { na: -2.85, nb: -3.05, fa: 2.75, fb: 3.0, head: -0.08 },
  radio: { na: 0.95, nb: 2.55, fa: -0.25, fb: 0.6, head: 0.04, item: 'radio', mouth: 'open' },
  listen: { na: 0.75, nb: 2.75, fa: -0.2, fb: 0.3, head: 0.08, item: 'radio' },
  cheer: { na: -2.1, nb: -2.75, fa: 2.05, fb: 2.6, head: -0.1, mouth: 'laugh' },
  announce: { na: 0.85, nb: 2.35, fa: 1.2, fb: 1.9, lean: 0.03, item: 'mic', mouth: 'open' },
  sorry: { na: 0.5, nb: 2.2, fa: 0.62, fb: 2.3, lean: 0.14, head: 0.34, mouth: 'low' },
}
interface Look { skin: string; hair: string; top: string; under: string; legs: string; shoe: string; chest: number; belly: number; tall: number; sleeve: 'half' | 'long'; extra: 'pen' | 'vest' | 'kurta' | 'gear' | 'coat' | 'jersey' | 'plain'; face: 'tache' | 'grey' | 'woman' | 'beard' | 'bare'; trim?: string; hat?: ['helmet' | 'back' | 'front' | 'round', string] }
const crew = (skin: string, face: Look['face'], tall: number, chest = 4.3): Omit<Look, 'top' | 'under' | 'legs' | 'extra'> => ({ skin, hair: '#1f1511', shoe: '#e2d9c6', chest, belly: chest - 0.1, tall, sleeve: 'half', face })
const cloth = (top: string, legs: string, extra: Look['extra'], trim?: string) => ({ top, under: top, legs, extra, trim })
export const LOOKS = {
  me: { skin: '#a96a40', hair: '#231712', top: '#efe3c8', under: '#efe3c8', legs: '#5a5f66', shoe: '#2a1a14', chest: 4.6, belly: 5.6, tall: 0, sleeve: 'half', extra: 'pen', face: 'tache' },
  water: { skin: '#8a5433', hair: '#8f8a83', top: '#4d7f91', under: '#4d7f91', legs: '#4a3c33', shoe: '#1f1713', chest: 4.2, belly: 4.1, tall: 1.5, sleeve: 'long', extra: 'vest', face: 'grey', hat: ['helmet', '#f0b83c'] },
  press1: { skin: '#b5764a', hair: '#1d1210', top: '#c04a34', under: '#c04a34', legs: '#e0cfa6', shoe: '#6a2f22', chest: 3.7, belly: 3.8, tall: -1.5, sleeve: 'long', extra: 'kurta', face: 'woman' },
  press2: { skin: '#7d4b2e', hair: '#1a1210', top: '#6f7d3f', under: '#6f7d3f', legs: '#37424e', shoe: '#d6cdbb', chest: 4.9, belly: 5, tall: -0.5, sleeve: 'half', extra: 'gear', face: 'beard', hat: ['back', '#a8432f'] },
  // The cricket story. Villagers and players are the same people before and after a change of shirt.
  host: { ...crew('#a86a42', 'bare', 0, 4.4), ...cloth('#3f8a80', '#3d3c48', 'plain'), shoe: '#2a1d18' },
  v1: { ...crew('#8a5636', 'tache', 0), ...cloth('#b9a47c', '#6b5a48', 'plain') }, v2: { ...crew('#a5683f', 'bare', 1), ...cloth('#8c6b57', '#4d5358', 'plain') },
  v3: { ...crew('#7c4a2e', 'beard', -1, 4.7), ...cloth('#7e8a72', '#5d4a3c', 'plain') }, v4: { ...crew('#9a6040', 'bare', -2, 4), ...cloth('#c2b196', '#55606a', 'plain') },
  p1: { ...crew('#8a5636', 'tache', 0), ...cloth('#2f6ea3', '#2b5580', 'jersey', '#f0c04c'), hat: ['front', '#24507a'] }, p2: { ...crew('#a5683f', 'bare', 1), ...cloth('#d9722e', '#a8501f', 'jersey', '#2b2f3a'), hat: ['helmet', '#8c3f1c'] },
  p3: { ...crew('#7c4a2e', 'beard', -1, 4.7), ...cloth('#2f6ea3', '#2b5580', 'jersey', '#f0c04c') }, p4: { ...crew('#9a6040', 'bare', -2, 4), ...cloth('#2f6ea3', '#2b5580', 'jersey', '#f0c04c'), hat: ['front', '#24507a'] },
  ump: { ...crew('#8f5a3a', 'grey', 1), hair: '#9b948b', ...cloth('#efe6d0', '#33343c', 'coat'), shoe: '#efe6d0', sleeve: 'long', hat: ['round', '#f3ebd6'] },
  voice: { ...crew('#a86d47', 'tache', 0.5, 4.6), ...cloth('#8a3f55', '#3a3f4a', 'plain'), shoe: '#2a1d18', sleeve: 'long' },
  pol1: { ...crew('#9a6040', 'tache', 2, 4.8), ...cloth('#b0915c', '#a08250', 'plain'), shoe: '#3a2116', hat: ['front', '#6e5432'] }, pol2: { ...crew('#7f4e32', 'tache', 1, 4.5), ...cloth('#b0915c', '#a08250', 'plain'), shoe: '#3a2116', hat: ['front', '#6e5432'] },
  // The satellite story, in the clothes of 1981.
  engineer: { ...crew('#9a6040', 'tache', 1, 4.4), ...cloth('#e9e2cf', '#7a5a3c', 'pen'), shoe: '#2a1d18' }, engineer2: { ...crew('#b5764a', 'woman', -1.5, 3.7), ...cloth('#2f7f79', '#e0cfa6', 'kurta'), shoe: '#6a2f22', sleeve: 'long' },
  // People any story can use.
  doctor: { ...crew('#a86a42', 'woman', -1, 3.8), ...cloth('#efe9dc', '#4d5a63', 'coat'), shoe: '#2a1d18', sleeve: 'long' }, 'doctor-man': { ...crew('#8f5a3a', 'bare', 0.5, 4.4), ...cloth('#efe9dc', '#4d5a63', 'coat'), shoe: '#2a1d18', sleeve: 'long' },
  teacher: { ...crew('#9a6040', 'woman', -1.5, 3.9), ...cloth('#a8513f', '#7d3a2e', 'kurta'), shoe: '#4a2a1c', sleeve: 'half' }, scientist: { ...crew('#b5764a', 'woman', -0.5, 3.7), ...cloth('#4d7f91', '#33434c', 'pen'), shoe: '#2a1d18', sleeve: 'long' },
  lawyer: { ...crew('#9a6040', 'tache', 1, 4.5), ...cloth('#2d2a30', '#26242a', 'coat'), shoe: '#1c1512', sleeve: 'long' }, 'lawyer-woman': { ...crew('#a86a42', 'woman', -1, 3.8), ...cloth('#2d2a30', '#26242a', 'coat'), shoe: '#1c1512', sleeve: 'long' },
  boss: { ...crew('#a5683f', 'grey', 0.5, 4.9), hair: '#a8a29a', ...cloth('#3a4658', '#2c3543', 'coat'), shoe: '#1c1512', sleeve: 'long' }, office: { ...crew('#a86d47', 'bare', 0, 4.3), ...cloth('#8fb0b8', '#3d444c', 'pen'), shoe: '#2a1d18' }, 'office-woman': { ...crew('#a86a42', 'woman', -1.5, 3.7), ...cloth('#c98a3a', '#4a3c4a', 'plain'), shoe: '#3a2116', sleeve: 'long' },
  farmer: { ...crew('#7f4a2c', 'tache', 0, 4.1), ...cloth('#e6dcc4', '#d8ccb0', 'plain'), shoe: '#6b4122', hat: ['back', '#c04a34'] }, 'farmer-woman': { ...crew('#8a5433', 'woman', -2, 3.8), ...cloth('#3f7a45', '#8f3a2b', 'kurta'), shoe: '#6b4122' },
  shopkeeper: { ...crew('#9a6040', 'tache', -0.5, 4.8), belly: 5.6, ...cloth('#b9853f', '#4a3c33', 'plain'), shoe: '#2a1d18' }, driver: { ...crew('#8a5636', 'beard', 0, 4.4), ...cloth('#b59a62', '#8f7747', 'plain'), shoe: '#2a1d18' },
  'police-woman': { ...crew('#a86a42', 'woman', 0, 4), ...cloth('#b0915c', '#a08250', 'plain'), shoe: '#3a2116', hat: ['front', '#6e5432'] }, student: { ...crew('#8f5a3a', 'bare', -1.5, 3.8), ...cloth('#d9d3c3', '#34486a', 'plain'), shoe: '#2a1d18' }, 'student-girl': { ...crew('#a5683f', 'woman', -2, 3.5), ...cloth('#d9d3c3', '#34486a', 'plain'), shoe: '#2a1d18' },
  boy: { ...crew('#9a6040', 'bare', -6, 3.2), ...cloth('#d9722e', '#3d5670', 'plain') }, girl: { ...crew('#a86a42', 'woman', -6, 3.1), ...cloth('#c9a13a', '#8a3f55', 'plain') },
  grandmother: { ...crew('#a5683f', 'woman', -3, 4.2), hair: '#b8b2a8', ...cloth('#8a6f9a', '#6a5478', 'kurta'), shoe: '#6b4122' }, grandfather: { ...crew('#8f5a3a', 'grey', -1.5, 4.1), hair: '#b8b2a8', ...cloth('#e9e2cf', '#d8ccb0', 'plain'), shoe: '#6b4122', sleeve: 'long' },
  actor: { ...crew('#b5764a', 'beard', 1.5, 4.7), ...cloth('#7a2f3c', '#26242a', 'coat'), shoe: '#1c1512', sleeve: 'long' }, actress: { ...crew('#c08a5c', 'woman', 0, 3.7), ...cloth('#b03a48', '#b03a48', 'kurta'), shoe: '#e8b93f' }, singer: { ...crew('#a86a42', 'bare', 0, 4), ...cloth('#2f6f6a', '#26242a', 'jersey', '#f0c04c'), shoe: '#e2d9c6', sleeve: 'long' },
  athlete: { ...crew('#8f5a3a', 'woman', 0, 3.9), ...cloth('#2f6ea3', '#26303f', 'jersey', '#f0a040') }, 'athlete-man': { ...crew('#7c4a2e', 'bare', 1.5, 4.6), ...cloth('#2f6ea3', '#26303f', 'jersey', '#f0a040') }, cook: { ...crew('#a86d47', 'tache', 0, 4.8), belly: 5.4, ...cloth('#f0eadc', '#5a5f66', 'coat'), shoe: '#2a1d18', hat: ['round', '#fffaf0'] },
} satisfies Record<string, Look>
/** What the writer is told about each person. People from the first three stories are left out: they belong to those stories. */
export const PEOPLE_FOR_WRITERS: Partial<Record<Who, string>> = {
  me: 'a government officer, man', doctor: 'a doctor, woman', 'doctor-man': 'a doctor, man', teacher: 'a teacher, woman', scientist: 'a scientist or engineer, woman', engineer: 'an engineer, man', lawyer: 'a lawyer or judge, man', 'lawyer-woman': 'a lawyer or judge, woman',
  boss: 'a rich or powerful older man in a suit', office: 'an office worker, man', 'office-woman': 'an office worker, woman', farmer: 'a farmer, man', 'farmer-woman': 'a farmer or village woman', shopkeeper: 'a shopkeeper, man', driver: 'a driver, man', pol1: 'a police officer, man', 'police-woman': 'a police officer, woman',
  student: 'a student, boy', 'student-girl': 'a student, girl', boy: 'a small boy', girl: 'a small girl', grandmother: 'an old woman', grandfather: 'an old man', actor: 'an actor or star, man', actress: 'an actress or star, woman', singer: 'a singer or host, man', athlete: 'a sportsperson, woman', 'athlete-man': 'a sportsperson, man', cook: 'a cook, man',
  press1: 'a reporter, woman', press2: 'a reporter with a camera bag, man', water: 'a worker in a helmet, man', host: 'a young man', v1: 'a villager, man', v2: 'another villager, man', p1: 'a cricketer in blue', p2: 'a cricketer in orange', ump: 'a cricket umpire',
}
const N = 76, FX = 38, FY = 70, INK: Rgb = [26, 15, 11], SUN: Rgb = [255, 214, 150]
const mix = (a: Rgb, b: Rgb, u: number): Rgb => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const shades = new Map<string, Rgb[]>()
const tones = (c: string, far = 0): Rgb[] => {
  const id = c + far, seen = shades.get(id)
  if (seen) return seen
  const b = mix(hex(c), [38, 24, 30], far), made = [mix(b, [44, 20, 26], 0.55), mix(b, [60, 30, 30], 0.27), b, mix(b, SUN, 0.06 + 0.4 * (b[0] + b[1] + b[2]) / 765)]
  shades.set(id, made)
  return made
}
/** A little sheet of paper to paint one figure on. Turning left mirrors the shape, but the light always comes from the right. */
class Sheet {
  px = new Uint8ClampedArray(N * N * 4)
  constructor(readonly face: 1 | -1) {}
  set(x: number, y: number, c: Rgb) { x = Math.round(x); y = Math.round(y); if (x < 1 || y < 1 || x > N - 2 || y > N - 2) return; const i = (y * N + x) * 4; this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2]; this.px[i + 3] = 255 }
  has(x: number, y: number) { return this.px[(y * N + x) * 4 + 3] > 0 }
  X(x: number) { return FX + this.face * x }
  /** A limb: round at both ends, thicker where it should be. `edge` darkens what lies behind it, so limbs stand apart from the body. */
  limb(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, t: Rgb[], edge = true, only?: (u: number, x: number, y: number) => boolean) {
    const ax = this.X(x0), ay = FY + y0, bx = this.X(x1), by = FY + y1, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, R = Math.max(r0, r1) + 2
    for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++)
      for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), nx = x - ax - dx * u, ny = y - ay - dy * u, r = r0 + (r1 - r0) * u, d = Math.hypot(nx, ny)
        if (only && !only(u, (x - FX) * this.face, y - FY)) continue
        if (d <= r) { const v = (nx * 0.72 - ny * 0.69) / r; this.set(x, y, t[v > 0.5 ? 3 : v > -0.3 ? 2 : v > -0.72 ? 1 : 0]) }
        else if (edge && d <= r + 0.95 && x > 0 && y > 0 && x < N && y < N && this.has(x, y)) { const i = (y * N + x) * 4; for (let c = 0; c < 3; c++) this.px[i + c] = this.px[i + c] * 0.5 + INK[c] * 0.3 }
      }
  }
  /** Straight pieces: phones, belts, eyes. */
  bit(x: number, y: number, w: number, h: number, c: string) { const k = hex(c); for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) this.set(this.X(Math.round(x) + a), FY + Math.round(y) + b, k) }
  done(): HTMLCanvasElement {
    const [c, g] = canvas(N, N), out = this.px.slice()
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (!this.has(x, y) && (this.has(x + 1, y) || this.has(x - 1, y) || this.has(x, y + 1) || this.has(x, y - 1))) { const i = (y * N + x) * 4; out[i] = INK[0]; out[i + 1] = INK[1]; out[i + 2] = INK[2]; out[i + 3] = 255 }
    g.putImageData(new ImageData(out, N, N), 0, 0)
    return c
  }
}
const paint = (...a: Parameters<typeof sketch>): HTMLCanvasElement => sketch(...a).done()
function sketch(who: Who, pose: Pose, j: Joints, face: 1 | -1, t: number, shut: boolean): Sheet {
  const s = new Sheet(face), L: Look = LOOKS[who], P = POSES[pose], skin = tones(L.skin), top = tones(L.top)
  const long = L.extra === 'kurta' || L.extra === 'coat'
  const hip = -16.5 - L.tall * 0.6 + j.dy, len = (16.5 + L.tall * 0.6 - 2) / 2
  const at = (x: number, y: number, a: number, n: number): [number, number] => [x + Math.sin(a) * n, y + Math.cos(a) * n]
  const body = (x: number, y: number): [number, number] => [x * Math.cos(j.lean) - y * Math.sin(j.lean), hip + x * Math.sin(j.lean) + y * Math.cos(j.lean)]
  const leg = (x: number, a: number, b: number, far: number) => {
    const c = tones(L.legs, far), k = at(x, hip + 0.5, a, len), f = at(k[0], k[1], b, len)
    f[1] = Math.min(f[1], -1.6)
    s.limb(x, hip + 0.5, 3.1, k[0], k[1], 2.5, c); s.limb(k[0], k[1], 2.5, f[0], f[1], 2, c)
    s.limb(f[0] + 0.3, f[1] + 0.4, 1.7, f[0] + 4.2, f[1] + 0.8, 1.3, tones(L.shoe, far * 0.5))
  }
  const hands: [number, number][] = []
  const arm = (x: number, a: number, b: number, far: number) => {
    const sh = body(x, -11.4 - L.tall * 0.4), e = at(sh[0], sh[1], a, 6.6), h = at(e[0], e[1], b, 6), cloth = tones(L.top, far), bare = tones(L.skin, far)
    if (L.sleeve === 'half') { s.limb(e[0], e[1], 1.8, h[0], h[1], 1.6, bare); s.limb(sh[0], sh[1], 2.6, e[0] + (sh[0] - e[0]) * 0.15, e[1] + (sh[1] - e[1]) * 0.15, 2.35, cloth) }
    else { s.limb(sh[0], sh[1], 2.4, e[0], e[1], 2.1, cloth); s.limb(e[0], e[1], 2.1, h[0], h[1], 1.7, cloth) }
    const p = at(h[0], h[1], b, 1.2)
    s.limb(p[0], p[1], 1.6, p[0] + Math.sin(b) * 0.7, p[1] + Math.cos(b) * 0.7, 1.45, bare)
    if (pose === 'point' && !far) s.limb(p[0], p[1] - 0.5, 0.8, p[0] + 3.4, p[1] - 0.6, 0.6, bare, false)
    hands.push(p)
  }
  arm(1.6, j.fa, j.fb, 0.3)
  leg(1.3, j.ra, j.rb, 0.3); leg(-1.2, j.la, j.lb, 0)
  // Body: chest, then belly, then what this person wears.
  const c0 = body(0, -10.2 - L.tall * 0.4), c1 = body(L.belly > 5 ? 0.9 : 0.2, -3)
  if (long) { const k = body(0.2, 6.2); s.limb(c1[0], c1[1], 3.9, k[0], k[1], 4.7, top, true, (_, __, y) => y < hip + 8) }
  s.limb(c0[0], c0[1], L.chest, c1[0], c1[1], L.belly, top, true, (_, __, y) => long || y < hip + 1.6)
  if (!long) { const b = body(-4, 0.6); s.bit(b[0] - (L.belly > 5 ? 0 : -0.6), b[1], L.belly > 5 ? 10 : 8, 2, '#3a2116'); s.bit(b[0] + (L.belly > 5 ? 7 : 6), b[1], 2, 2, '#d9a441') }
  if (L.extra === 'pen') { const p = body(1.2, -9.5); s.bit(p[0], p[1], 3, 3, '#d8c8a4'); s.bit(p[0] + 1, p[1] - 1, 1, 3, '#2f5f8f'); for (let i = 0; i < 4; i++) { const q = body(3.8 + (i > 1 ? 0.8 : 0), -10.5 + i * 3); s.bit(q[0], q[1], 1, 1, '#a8946c') } }
  if (L.extra === 'vest') { const o = tones('#e58a2c'); s.limb(c0[0] - 0.6, c0[1] + 0.6, L.chest - 0.3, c1[0] - 0.4, c1[1], L.belly - 0.2, o, false, (_, x, y) => y < hip + 1 && (x < 1.2 || x > 3)); for (const y of [-7.5, -3]) { const q = body(-3.6, y); s.bit(q[0], q[1], 7, 1, '#f3ecc8') } }
  if (L.extra === 'kurta') { const o = tones('#e8b93f'); const a = body(-1.6, -13), b = body(2.2, -2); s.limb(a[0], a[1], 1.4, b[0], b[1], 1.2, o); const d = body(-3.4, 3); s.limb(a[0] - 1, a[1], 1.3, d[0], d[1], 1.2, o) }
  if (L.extra === 'coat') for (let i = 0; i < 5; i++) { const q = body(3, -11 + i * 3.4); s.bit(q[0], q[1], 1, 1, '#a89a80') }
  if (L.extra === 'jersey') { const a = body(-1.2, -12.6), b = body(3.4, -12.4); s.bit(a[0], a[1], 5, 1, L.trim!); for (let i = 0; i < 9; i++) { const q = body(2.6 + (i > 4 ? 0.6 : 0), -10 + i); s.bit(q[0], q[1], 1, 1, L.trim!) } s.bit(b[0], b[1], 1, 1, L.trim!) }
  if (L.extra === 'gear') { const a = body(-2.6, -13), b = body(3, -1); s.limb(a[0], a[1], 0.8, b[0], b[1], 0.8, tones('#2b2320')); const p = body(-5, 0); s.limb(p[0], p[1], 2.6, p[0] + 0.4, p[1] + 2.6, 2.6, tones('#4a3a30')) }
  // Neck and head. The head tips from the neck.
  const nk = body(0.5, -15.2 - L.tall * 0.4), h = j.head + j.lean * 0.4
  s.limb(nk[0] - 0.4, nk[1] + 1.2, 2, nk[0], nk[1] - 1.4, 1.9, tones(L.skin, 0.18), false)
  const H = (x: number, y: number): [number, number] => [nk[0] + x * Math.cos(h) - y * Math.sin(h), nk[1] + x * Math.sin(h) + y * Math.cos(h)]
  const back = (x: number, y: number): [number, number] => { const a = x - nk[0], b = y - nk[1]; return [a * Math.cos(h) + b * Math.sin(h), -a * Math.sin(h) + b * Math.cos(h)] }
  const skull = H(-0.1, -7.2), jaw = H(1.1, -4.2), hair = tones(L.hair)
  if (L.face === 'woman') { const a = H(-3, -7), b = H(-5, -1), e = H(-4.6, 4.5); s.limb(a[0], a[1], 3.6, b[0], b[1], 2.8, hair); s.limb(b[0], b[1], 2.7, e[0], e[1], 1.5, hair) }
  s.limb(skull[0], skull[1], 5.1, jaw[0], jaw[1], 3.9, skin)
  const no = H(5.3, -4.9), tip = H(6, -4.3); s.limb(no[0], no[1], 0.8, tip[0], tip[1], 0.8, skin, false) // the nose shows which way somebody looks
  const dot = (x: number, y: number, w: number, k: number, c: string) => { const p = H(x, y); s.bit(p[0], p[1], w, k, c) }
  // Hair sits on the skull: the crown, and down the back of the head.
  s.limb(skull[0] - 0.3, skull[1] - 0.5, 5.5, skull[0] - 0.4, skull[1] - 0.2, 5.5, hair, false, (_, x, y) => { const [a, b] = back(x, y); return L.face === 'woman' ? b < -9.4 + Math.max(0, a) * 0.25 || a < -2 : b < -9.6 + (a > 1 ? 0.6 : 0) || (a < -2.2 && b < -3.4) })
  if (L.face === 'tache') { const q = H(2.2, -12.2); s.limb(q[0] - 2, q[1], 1.5, q[0] + 1.8, q[1] + 0.8, 1.2, hair, false) }
  const ear = H(-2, -5.6); s.limb(ear[0], ear[1], 1.2, ear[0] + 0.1, ear[1] + 0.8, 1.1, tones(L.skin, 0.12))
  // Eyes are placed once and then counted in whole squares. Placed one by one, a pupil could slip off when the head tips, and the eye went blank.
  const [ex, ey] = H(2.1, -7).map(Math.round), eye = (x: number, y: number, w: number, k: number, c: string) => s.bit(ex + x, ey + y, w, k, c)
  if (shut) { eye(0, 1, 2, 1, '#4a271a'); eye(3, 1, 1, 1, '#4a271a') }
  else { if (P.wide) eye(0, -1, 2, 1, '#fbf1dc'); eye(0, 0, 1, 2, '#f1e2c6'); eye(1, 0, 1, 2, '#1a0f0b'); eye(3, 0, 1, 2, '#1a0f0b') }
  const brow = L.face === 'grey' ? '#8f8a83' : L.hair, up = P.wide ? 1 : 0
  eye(0, -2 - up, L.face === 'woman' ? 2 : 3, 1, brow); if (L.face !== 'woman') eye(4, -2 - up, 1, 1, brow)
  const speak = P.mouth === 'open' && ((pose !== 'talk' && pose !== 'announce') || Math.floor(t / 140) % 3 > 0)
  if (L.face === 'tache' || L.face === 'grey') { dot(2, -3.2, 4, 1, L.face === 'grey' ? '#77716b' : L.hair); dot(1.7, -2.6, 2, 1, L.face === 'grey' ? '#77716b' : L.hair) }
  if (L.face === 'beard') { s.limb(jaw[0] - 0.4, jaw[1] + 1.1, 3.7, jaw[0] + 0.7, jaw[1] + 1.2, 3.2, hair, false, (_, x, y) => { const [a, b] = back(x, y); return b > -3.6 + (a > 1.5 && a < 5 ? 0.6 : 0) }); dot(2.6, -1.9, 2, 1, '#8a4a36') }
  else if (speak) { dot(2.8, -1.8, 2, P.wide ? 2 : 1, '#5a1f18') } else if (P.mouth === 'laugh') { dot(2, -2.2, 3, 2, '#5a1f18'); dot(2, -2.2, 3, 1, '#fbf1dc') } else if (P.mouth === 'smile') { dot(2.2, -1.9, 3, 1, '#fbf1dc') } else dot(2.8, -1.7, 2, 1, L.face === 'woman' ? '#a83a30' : '#6d3a26')
  if (L.face === 'woman') { dot(2.6, -9.8, 1, 1, '#a82a20'); dot(-1.8, -4, 1, 2, '#e8b93f') }
  const hat = L.hat?.[0]
  if (hat === 'helmet') { const y = tones(L.hat![1]), a = H(-0.4, -9.4); s.limb(a[0], a[1], 6, a[0], a[1], 6, y, false, (_, x, yy) => back(x, yy)[1] < -9); const b = H(-5.2, -9.2), e = H(9, -8.8); s.limb(b[0], b[1], 0.9, e[0], e[1], 0.9, y); const r = H(-1, -15.4), q = H(1.6, -15.2); s.limb(r[0], r[1], 0.8, q[0], q[1], 0.8, y, false) }
  if (hat === 'round') { const y = tones(L.hat![1]), a = H(-0.4, -10), b = H(-6.6, -8.8), e = H(9.2, -8.6); s.limb(a[0], a[1], 5.2, a[0], a[1], 5.2, y, false, (_, x, yy) => back(x, yy)[1] < -9); s.limb(b[0], b[1], 0.9, e[0], e[1], 0.9, y) }
  if (hat === 'back' || hat === 'front') { const y = tones(L.hat![1]), a = H(-0.5, -9); s.limb(a[0], a[1], 5.8, a[0], a[1], 5.8, y, false, (_, x, yy) => back(x, yy)[1] < -9.2); const b = hat === 'front' ? H(9.4, -8.7) : H(-6.4, -8.4), e = hat === 'front' ? H(4, -9.4) : H(-4, -9.4); s.limb(b[0], b[1], 1, e[0], e[1], 1.1, y) }
  // What is in the hand, then the near arm over it.
  if (P.item === 'camera') { const [x, y] = H(3, -9).map(Math.round); s.bit(x, y, 9, 7, '#2c3439'); s.bit(x, y, 9, 2, '#56656d'); s.bit(x + 2, y - 2, 4, 2, '#2c3439'); s.bit(x + 9, y + 1, 3, 5, '#171d20'); s.bit(x + 12, y + 2, 1, 3, '#8fc7cc'); s.bit(x + 7, y - 1, 1, 1, Math.floor(t / 400) % 2 ? '#ff5a3c' : '#6d1f16') } // held at the eye, so the face behind it still shows
  arm(-2.2, j.na, j.nb, 0)
  const [hx, hy] = hands[1]
  if (P.item === 'phone') { const ear2 = pose === 'call'; s.bit(hx - 1, hy - (ear2 ? 5 : 8), ear2 ? 3 : 5, 8, '#20272b'); if (!ear2) { s.bit(hx, hy - 7, 3, 6, '#8fe0d8'); s.bit(hx, hy - 7, 1, 3, '#f3fff6') } }
  if (P.item === 'dead') { s.bit(hx - 1, hy - 6, 5, 7, '#aab3b5'); s.bit(hx, hy - 5, 3, 5, '#14191c') }
  if (P.item === 'mic') { s.limb(hx, hy + 2, 0.9, hx + 1.6, hy - 4, 0.9, tones('#39434a')); s.limb(hx + 2, hy - 6.4, 2.1, hx + 2.2, hy - 7, 2.1, tones('#d8cfbc')); s.bit(hx - 0.6, hy - 3, 5, 2, '#c04a34') }
  if (P.item === 'bat') { const q = at(hx, hy, j.it, 5), e = at(hx, hy, j.it, 17), h2 = at(hx, hy, j.it, -2.5); s.limb(q[0], q[1], 1.9, e[0], e[1], 2.1, tones('#dcb67a')); s.limb(h2[0], h2[1], 0.9, q[0], q[1], 0.9, tones('#7a3226')) }
  if (P.item === 'radio') { s.bit(hx - 1, hy - 6, 4, 7, '#20272b'); s.bit(hx, hy - 5, 2, 2, '#8fa59a'); s.bit(hx - 1, hy - 11, 1, 5, '#20272b'); s.bit(hx + 2, hy - 6, 1, 1, Math.floor(t / 200) % 2 ? '#ff5a3c' : '#6d1f16') }
  if (P.item !== 'none') s.limb(hx, hy, 1.8, hx + 0.4, hy - 0.3, 1.7, skin, false, (_, x, y) => (P.item === 'phone' || P.item === 'dead') ? y > hy - 0.6 : P.item !== 'camera' || x < 99)
  if (who === 'me') { const e = hands[1]; const w = [e[0] - Math.sin(j.nb) * 2.6, e[1] - Math.cos(j.nb) * 2.6]; s.bit(w[0] - 1, w[1] - 0.5, 3, 1, '#d9a441') }
  return s
}
const goal = (pose: Pose, t: number): Joints => {
  const j = { ...REST, ...POSES[pose] } as Joints
  if (pose === 'walk') { const p = t / 105, a = Math.sin(p) * 0.55, c = Math.cos(p); j.la = a; j.lb = a - Math.max(0, c) * 0.75; j.ra = -a; j.rb = -a - Math.max(0, -c) * 0.75; j.na = -a * 0.8; j.nb = j.na + 0.45; j.fa = a * 0.8; j.fb = j.fa + 0.45; j.dy = Math.abs(c) * 0.7 - 0.2; j.lean = 0.07 }
  if (pose === 'talk') { j.nb += Math.sin(t / 150) * 0.35; j.fb += Math.cos(t / 170) * 0.3; j.head += Math.sin(t / 210) * 0.06 }
  return j
}
const live = new Map<Who, { j: Joints; t: number }>()
/** Draws a person with their feet at (x, y). With `moving`, they ease from the last pose into this one. */
export function figure(g: Ctx, who: Who, pose: Pose, face: 1 | -1, x: number, y: number, t: number, moving = true): void {
  const n = Object.keys(LOOKS).indexOf(who), to = goal(pose, t), was = live.get(who), shut = moving && (t + n * 1700) % 3900 < 120
  let j = to, far = 0
  if (moving && was && t - was.t < 200 && t >= was.t) { const u = 1 - Math.exp(-(t - was.t) / (pose === 'walk' ? 45 : 75)); j = { ...to }; for (const k of Object.keys(to) as (keyof Joints)[]) if (typeof to[k] === 'number') { j[k] = was.j[k] + (to[k] - was.j[k]) * u; far = Math.max(far, Math.abs(to[k] - j[k])) } }
  // Someone standing still is one kept picture. Redrawing them with tiny changes made their edges crawl.
  const rest = pose !== 'walk' && pose !== 'talk' && far < 0.05
  if (rest) j = to
  if (moving) live.set(who, { j, t })
  let art: HTMLCanvasElement
  if (rest) {
    const id = [who, pose, face, shut, pose === 'announce' && Math.floor(t / 140) % 3 > 0, (pose === 'radio' || pose === 'listen') && Math.floor(t / 200) % 2, pose === 'camera' && Math.floor(t / 400) % 2].join()
    art = still.get(id) ?? paint(who, pose, j, face, t, shut); still.set(id, art)
  } else art = paint(who, pose, j, face, t, shut)
  g.drawImage(art, Math.round(x) - FX, Math.round(y) - FY)
}
const still = new Map<string, HTMLCanvasElement>(), sizes = new Map<string, { top: number; left: number; right: number }>()
/** How far a person reaches from their feet in this pose: up, left and right. Pictures are framed with it, so no head or hat is cut off. */
export function reach(who: Who, pose: Pose, face: 1 | -1): { top: number; left: number; right: number } {
  const id = `${who} ${pose} ${face}`, seen = sizes.get(id)
  if (seen) return seen
  const { px } = sketch(who, pose, goal(pose, 150), face, 150, false), out = { top: 0, left: 0, right: 0 }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (px[(y * N + x) * 4 + 3]) { out.top = Math.max(out.top, FY - y); out.left = Math.max(out.left, FX - x); out.right = Math.max(out.right, x - FX) }
  out.top++; out.left++; out.right++ // the dark outline
  sizes.set(id, out)
  return out
}
/** A diver, swimming at any angle. (x, y) is the middle of the body. */
export function diver(g: Ctx, face: 1 | -1, x: number, y: number, t: number, turn = 0): void {
  const s = new Sheet(face), suit = tones('#3f5a68'), kick = Math.sin(t / 130) * 0.5
  const R = (a: number, b: number): [number, number] => [a * Math.cos(turn) - b * Math.sin(turn), -32 + a * Math.sin(turn) + b * Math.cos(turn)]
  const go = (a: [number, number], r0: number, b: [number, number], r1: number, c: Rgb[], e = true) => s.limb(...a, r0, ...b, r1, c, e)
  const leg = (k: number, far: number) => { const a = R(-4, 0.4), b = R(-9.5, 0.4 + k * 6), c = R(-14.5, 0.4 + k * 12), f = R(-21.5, 0.4 + k * 15 - Math.sign(k) * 1.5); go(a, 2.5, b, 2, tones('#3f5a68', far)); go(b, 2, c, 1.4, tones('#3f5a68', far)); go(c, 1.1, f, 2, tones('#e8a63a', far)) }
  const reach = Math.sin(t / 330) * 0.5
  const arm = (k: number, far: number) => { const a = R(5, 1.5), b = R(9.5, 5 + k * 3), c = R(15.5, 4 + k * 4); go(a, 2.1, b, 1.8, tones('#3f5a68', far)); go(b, 1.8, c, 1.5, tones('#3f5a68', far)); go(c, 1.6, R(16.5, 4 + k * 4), 1.5, tones('#a96a40', far)) }
  const spread = kick + (kick < 0 ? -0.12 : 0.12)
  arm(-reach, 0.3); leg(-spread, 0.3); leg(spread, 0)
  go(R(6, 0), 4, R(-5, 0.5), 3.3, suit); go(R(3.5, 0.3), 0.7, R(3.5, 3.5), 0.7, tones('#e8a63a'), false)
  go(R(4, -4.6), 2.5, R(-4, -4.4), 2.5, tones('#d9c27a')); go(R(5.6, -4.4), 1.1, R(7.4, -3), 0.9, tones('#2b2320'))
  go(R(11, -1.2), 4.1, R(11.6, -0.6), 3.8, tones('#a96a40')); s.limb(...R(10.4, -1.8), 4.3, ...R(10.4, -1.6), 4.2, tones('#2b3a42'), false, (_, a, b) => { const p = (a * Math.cos(turn) + (b + 32) * Math.sin(turn)), q = -a * Math.sin(turn) + (b + 32) * Math.cos(turn); return p < 10.4 || q < -3.4 })
  go(R(13, -1.8), 2, R(14, -1.4), 1.9, tones('#8fd8dc')); go(R(14, 1.8), 1, R(12.4, 2), 1, tones('#2b2320'), false)
  arm(reach, 0)
  g.drawImage(s.done(), Math.round(x) - FX, Math.round(y) - FY + 32)
}
