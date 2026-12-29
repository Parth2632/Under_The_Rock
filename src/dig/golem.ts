import { canvas, hash } from './pixels'

/* The digger: a rock giant, built from separate stones. Each stone is a shape with a lit edge and a dark edge, so it is drawn sharp at any size. */
const REACH = 10,
  INK = '#1a0f0b',
  ROCKS = ['#4b433b', '#6d6459', '#92887a', '#b9ae9c', '#ddd4c0'],
  DARKER = ['#352e29', '#4b443c', '#675e53', '#857b6d', '#a1978a'],
  MOSS = ['#3d4a22', '#566a2c', '#75893a', '#9aad52', '#b5c56c']
// Pose: hammer in eighths of a turn, hand, lean, body shift, crouch, does the near arm hold too, arc of the swing.
interface Pose { n: number; x: number; y: number; lean?: number; dx?: number; dy?: number; hd?: number; one?: 1; up?: 1; back?: 1; arc?: [number, number] }
const POSES = {
  home: { n: -2, x: 25, y: 13, one: 1 },
  idle: { n: -2, x: 25, y: 13, one: 1 },
  fall: { n: -2, x: 24, y: 4, one: 1, up: 1 },
  happy: { n: -2, x: 24, y: 3, one: 1, up: 1 },
  sad: { n: 2, x: 24.5, y: 7, lean: 0.16, dy: 1, one: 1, hd: 1.2 },
  lift: { n: -3, x: 17, y: 1.5, lean: -0.16, dx: -1, back: 1 },
  fly1: { n: -1, x: 23, y: 5, lean: 0, dx: 0, arc: [-2.5, -0.75] },
  fly2: { n: 0, x: 22, y: 11, lean: 0.14, dx: 1.5, arc: [-1.75, 0.12] },
  hit: { n: 0, x: 22, y: 15, lean: 0.26, dx: 2, dy: 1.6 },
  settle: { n: 0, x: 22, y: 14.4, lean: 0.2, dx: 1.6, dy: 1.2 },
  bounce: { n: -1, x: 22, y: 8, lean: -0.06, dx: -1 },
} satisfies Record<string, Pose>
type PoseName = keyof typeof POSES
type Pt = [number, number]
export interface Sprite { c: HTMLCanvasElement; ox: number; oy: number }
const moved = (how: (p: Pt) => Pt, pts: Pt[]) => pts.map(how)
const drawn = new Map<string, Sprite>()
export const isPose = (name: string): name is PoseName => name in POSES
/** The digger in one pose, at one size. Each is drawn once and kept. */
export function sprite(pose: PoseName, k: number, blink: 0 | 1, rest: 0 | 1): Sprite {
  const id = [pose, k, blink, rest].join()
  const seen = drawn.get(id)
  if (seen) return seen
  const o: Pose = POSES[pose],
    W = 56 * k,
    H = 44 * k,
    OX = 20 * k,
    OY = 32 * k
  const [c, g] = canvas(W, H)
  const px = (x: number, y: number, col: string) => {
      g.fillStyle = col
      g.fillRect(x, y, 1, 1)
    },
    X = (v: number) => (v - 12) * k + OX,
    Y = (v: number) => (v - 21) * k + OY
  // Paints any shape given as a list of points in body units: outline, then five tones by how the nearest edge faces the light.
  function stone(pts: Pt[], tones = ROCKS, seed = 1, soft = 1.5) {
    const P = pts.map(([a, b]) => [X(a), Y(b)]),
      xs = P.map(p => p[0]),
      ys = P.map(p => p[1]),
      x0 = Math.floor(Math.min(...xs)) - 2,
      x1 = Math.ceil(Math.max(...xs)) + 2,
      y0 = Math.floor(Math.min(...ys)) - 2,
      y1 = Math.ceil(Math.max(...ys)) + 2,
      w = x1 - x0 + 1,
      E = P.map((p, i) => {
        const q = P[(i + 1) % P.length],
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          l = Math.hypot(dx, dy) || 1
        return [p[0], p[1], dy / l, -dx / l] as const
      })
    const val = new Float32Array(w * (y1 - y0 + 1)).fill(-1)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        let d = 1e9,
          n: readonly number[] = E[0]
        for (const e of E) {
          const s = -((x + 0.5 - e[0]) * e[2] + (y + 0.5 - e[1]) * e[3])
          if (s < d) {
            d = s
            n = e
          }
        }
        if (d < 0) continue
        const face = -(n[2] * 0.5 + n[3] * 0.87),
          near = Math.max(0, 1 - d / (soft * k)),
          grit = (hash(Math.floor((x - x0) / Math.max(1, k / 1.5)) + seed * 31, Math.floor((y - y0) / Math.max(1, k / 1.5))) - 0.5) * 0.13
        val[(y - y0) * w + x - x0] = Math.max(0, 0.47 + face * 0.42 * near - ((y - y0) / (y1 - y0)) * 0.1 + 0.05 + grit)
      }
    const at = (x: number, y: number) => (x < x0 || x > x1 || y < y0 || y > y1 ? -1 : val[(y - y0) * w + x - x0]),
      rim = k > 2 ? 2 : 1
    for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const v = at(x, y)
        if (v >= 0) px(x, y, tones[Math.min(4, Math.floor(v * 5))])
        else {
          let edge = false
          for (let r = 1; r <= rim; r++) edge ||= at(x - r, y) >= 0 || at(x + r, y) >= 0 || at(x, y - r) >= 0 || at(x, y + r) >= 0
          if (edge) px(x, y, INK)
        }
      }
  }
  const line = (pts: Pt[], col: string, t = 1) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = pts[i],
        [p, q] = pts[i + 1],
        n = Math.ceil(Math.hypot(p - a, q - b) * k * 1.5)
      for (let j = 0; j <= n; j++) {
        g.fillStyle = col
        const z = Math.max(1, Math.round((t * k) / 2))
        g.fillRect(Math.round(X(a + ((p - a) * j) / n)), Math.round(Y(b + ((q - b) * j) / n)), z, z)
      }
    }
  }
  const dx = o.dx || 0,
    dy = (o.dy || 0) + rest * 0.5,
    lean = o.lean || 0,
    hip = [12.5, 17],
    body = (pts: Pt[]) =>
      pts.map(([a, b]): Pt => {
        const u = a - hip[0],
          v = b - hip[1]
        return [hip[0] + dx + u * Math.cos(lean) - v * Math.sin(lean), hip[1] + dy + u * Math.sin(lean) + v * Math.cos(lean)]
      }),
    one = (p: Pt) => body([p])[0]
  // The hammer: a steel block with a face at each end, a wooden handle, a wrapped grip.
  function hammer() {
    const an = (o.n * Math.PI) / 4,
      ca = Math.cos(an),
      sa = Math.sin(an),
      hx = o.x,
      hy = o.y + rest * 0.5,
      q = (r: number, s: number): Pt => [hx + ca * r - sa * s, hy + sa * r + ca * s],
      slab = (r0: number, r1: number, s0: number, s1: number, t: string[], f: number) => stone([q(r0, s0), q(r1, s0), q(r1, s1), q(r0, s1)], t, 3, f)
    const steel = ['#333f43', '#54636a', '#83929a', '#b3c0c2', '#e6ece6'],
      wood = ['#4b2413', '#75401f', '#99602f', '#bd8248', '#d8a567'],
      hide = ['#2c100b', '#4b1d14', '#6d2d1e', '#8a402b', '#a5563b']
    slab(-7, REACH, -1, 1, wood, 1)
    slab(-7, 3.4, -1.25, 1.25, hide, 1)
    for (let r = -5.5; r < 3; r += 2) line([q(r, -1), q(r + 0.8, 1)], '#2c100b', 0.7)
    slab(REACH + 1, REACH + 3.4, -1, 1, wood, 1)
    slab(REACH - 1.9, REACH + 1.9, -4.6, 4.6, steel, 1)
    slab(REACH - 2.6, REACH + 2.6, -6.4, -4.2, ['#5f6d72', '#8b9a9d', '#b6c2c1', '#dde4de', '#f7f8ef'], 1)
    slab(REACH - 2.6, REACH + 2.6, 4.2, 6.4, ['#5f6d72', '#8b9a9d', '#b6c2c1', '#dde4de', '#f7f8ef'], 1)
  }
  function limb(S: Pt, T: Pt, bend: number, tones: string[], seed: number, fat = 1) {
    const L = Math.hypot(T[0] - S[0], T[1] - S[1]),
      a = 6.2,
      b = 6.6,
      m = Math.min(L, a + b - 0.2),
      t = (a * a - b * b + m * m) / (2 * m),
      h = Math.sqrt(Math.max(0, a * a - t * t)) * bend,
      ux = (T[0] - S[0]) / (L || 1),
      uy = (T[1] - S[1]) / (L || 1),
      J: Pt = [S[0] + ux * t - uy * h, S[1] + uy * t + ux * h],
      bone = (A: Pt, B: Pt, w0: number, w1: number, s: number) => {
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
          vx = (B[0] - A[0]) / l,
          vy = (B[1] - A[1]) / l
        stone(
          [
            [A[0] - vy * w0, A[1] + vx * w0],
            [A[0] - vx * w0 * 0.7, A[1] - vy * w0 * 0.7],
            [A[0] + vy * w0, A[1] - vx * w0],
            [B[0] + vy * w1, B[1] - vx * w1],
            [B[0] + vx * w1 * 0.7, B[1] + vy * w1 * 0.7],
            [B[0] - vy * w1, B[1] + vx * w1],
          ],
          tones,
          s,
        )
      }
    bone(S, J, 1.9 * fat, 1.6 * fat, seed)
    bone(J, T, 2 * fat, 2.5 * fat, seed + 1)
  }
  const fist = (p: Pt, tones: string[], seed: number) => {
    const [a, b] = p
    stone(
      [
        [a - 2.6, b - 1.6],
        [a - 1.2, b - 2.8],
        [a + 1.8, b - 2.7],
        [a + 2.8, b - 1],
        [a + 2.6, b + 1.8],
        [a + 1, b + 2.8],
        [a - 1.8, b + 2.6],
        [a - 2.8, b + 1],
      ],
      tones,
      seed,
      1.2,
    )
    if (k > 1) {
      line(
        [
          [a - 0.2, b - 0.9],
          [a + 2, b - 0.9],
        ],
        INK,
        0.8,
      )
      line(
        [
          [a - 0.2, b + 0.7],
          [a + 2, b + 0.7],
        ],
        INK,
        0.8,
      )
    }
  }
  const an = (o.n * Math.PI) / 4,
    H1: Pt = [o.x, o.y + rest * 0.5],
    H2: Pt = [o.x - Math.cos(an) * 4.6, H1[1] - Math.sin(an) * 4.6],
    farS = one([18.6, 9.6]),
    nearS = one([5.6, 10])
  if (o.back) hammer()
  limb(farS, H1, 1, DARKER, 11)
  // Legs: two blocks, planted wide.
  stone(
    [
      [14, 15.5],
      [18.4, 15.5],
      [19.4, 18.6],
      [20, 21],
      [13.8, 21],
      [13.6, 18],
    ],
    DARKER,
    5,
  )
  stone(
    [
      [6.6, 15.5],
      [11.2, 15.5],
      [11.6, 18.4],
      [12, 21],
      [5.4, 21],
      [5.8, 18.4],
    ],
    ROCKS,
    6,
  )
  // Trunk: a chest boulder over a smaller belly stone.
  stone(
    body([
      [8, 13],
      [17, 13],
      [17.6, 16],
      [16, 18.2],
      [9, 18.2],
      [7.2, 16],
    ]),
    DARKER,
    7,
  )
  stone(
    body([
      [6, 7],
      [10, 5.6],
      [16.4, 5.8],
      [19.6, 8],
      [19.4, 11.6],
      [17, 14.6],
      [9, 14.8],
      [5.6, 11.8],
    ]),
    ROCKS,
    8,
    2.4,
  )
  if (k > 1) {
    line(
      moved(one, [
        [14.6, 8.4],
        [13.4, 10.2],
        [14.6, 11.4],
        [13.6, 13.4],
      ]),
      '#3a322c',
      0.7,
    )
    line(
      moved(one, [
        [13.4, 10.2],
        [11.8, 10.8],
      ]),
      '#3a322c',
      0.7,
    )
  }
  // Head: sunk between the shoulders, a brow over two burning eyes, and the rock it lives under.
  const hd = (p: Pt): Pt => {
    const q = one(p)
    return [q[0] + (o.hd || 0) * 0.6, q[1] + (o.hd || 0)]
  }
  stone(
    moved(hd, [
      [9, 2.4],
      [17.2, 2.4],
      [18, 5.4],
      [16.6, 8.6],
      [11.2, 8.9],
      [9.2, 6.6],
    ]),
    ROCKS,
    9,
    1.2,
  )
  stone(
    moved(hd, [
      [10.8, 3.4],
      [17.4, 3.2],
      [17.4, 5.6],
      [11, 5.8],
    ]),
    ['#120906', '#120906', '#120906', '#120906', '#1f110b'],
    2,
  )
  const sad = pose === 'sad',
    fire = sad ? '#b8662a' : '#ffae2b'
  if (!blink)
    for (const a of [11.9, 15.1]) {
      const [x, y] = hd([a, sad ? 4.7 : 4]),
        w = Math.round(1.9 * k),
        h = Math.max(1, Math.round((sad ? 0.7 : 1.5) * k))
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const s = a < 13 ? i / w : 1 - i / w
          if (!sad && j < s * h * 0.55 - 0.2) continue
          px(Math.round(X(x)) + i, Math.round(Y(y)) + j, !sad && j >= h * 0.4 && i > w * 0.3 && i < w * 0.75 ? '#fff3b8' : fire)
        }
    }
  stone(
    moved(hd, [
      [7.6, 2.4],
      [7.2, -0.8],
      [9.2, -3.6],
      [11.6, -3],
      [13.4, -5],
      [16.4, -4.2],
      [18.2, -1.8],
      [19.4, 0.4],
      [18.9, 2.9],
      [14, 3.6],
    ]),
    ROCKS,
    10,
    1.6,
  )
  stone(
    moved(hd, [
      [7.4, -0.6],
      [9.2, -3.5],
      [11.5, -2.9],
      [12.4, -4],
      [12.6, -2],
      [11, -1.4],
      [10.2, 0.6],
      [8.8, -0.2],
    ]),
    MOSS,
    12,
    1,
  )
  if (k > 1)
    line(
      moved(hd, [
        [16, -3.8],
        [15, -1.8],
        [16.4, -0.6],
        [15.6, 1.2],
      ]),
      '#3a322c',
      0.7,
    )
  if (o.arc)
    for (let j = -17 * k; j < 18 * k; j++)
      for (let i = -17 * k; i < 18 * k; i++) {
        const r = Math.hypot(i, j) / k,
          v = (Math.atan2(j, i) - o.arc[0]) / (o.arc[1] - o.arc[0])
        if (v < 0 || v > 1 || r > REACH + 4.4 || r < REACH + 4.4 - 9 * v || (v < 0.3 && (i + j) % 2)) continue
        px(Math.round(X(o.x)) + i, Math.round(Y(o.y)) + j, v > 0.62 ? '#ffffff' : v > 0.34 ? '#cfd9d4' : '#8f9c9a')
      }
  if (!o.back) hammer()
  fist(
    H1,
    DARKER.map((c, i) => (i ? ROCKS[i - 1] : c)),
    13,
  )
  // Near arm: holds the handle too when it works, hangs like a club when it rests.
  if (o.one) {
    const T = o.up ? one([1.6, 14.6]) : one([2.4, 16.6])
    limb(nearS, T, 1, ROCKS, 15, 1.1)
    fist(T, ROCKS, 17)
  } else {
    limb(nearS, H2, 1, ROCKS, 15, 1.05)
    fist(H2, ROCKS, 17)
  }
  stone(
    body([
      [2.6, 8.4],
      [4.6, 6],
      [8, 6],
      [9.4, 8.4],
      [8.6, 11.4],
      [5.6, 12.4],
      [3, 11.2],
    ]),
    ROCKS,
    18,
    1.8,
  )
  const made = { c, ox: OX, oy: OY }
  drawn.set(id, made)
  return made
}
