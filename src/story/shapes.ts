/** Turns a list of simple shapes into squares. The canvas they are written for is 48 by 36, standing on y 35. */
export const WIDE = 48, HIGH = 36
const NEED: Record<string, number> = { rect: 4, oval: 4, line: 5, tri: 6 }
const HEX = /^#[0-9a-f]{6}$/i
export interface Shape { kind: string; n: number[]; color: string }

/** null when the line isn't a shape the game can draw. */
export function readShape(line: string): Shape | null {
  const [kind, ...rest] = line.trim().split(/\s+/), color = rest.pop() ?? '', n = rest.map(Number)
  if (!Object.hasOwn(NEED, kind) || n.length !== NEED[kind] || !HEX.test(color) || n.some((v) => !Number.isFinite(v) || Math.abs(v) > 60)) return null
  return { kind, n, color }
}
const covers = ({ kind, n: [a, b, c, d, e, f] }: Shape, x: number, y: number, k: number): boolean => {
  if (kind === 'rect') return x >= a && x < a + c && y >= b && y < b + d
  if (kind === 'oval') return ((x - a) / (c + 0.35)) ** 2 + ((y - b) / (d + 0.35)) ** 2 <= 1
  if (kind === 'line') {
    const l = (c - a) ** 2 + (d - b) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l))
    return Math.hypot(x - a - (c - a) * u, y - b - (d - b) * u) <= Math.max(0.55 / k, e / 2)
  }
  const side = (p: number, q: number, s: number, t: number) => (x - s) * (q - t) - (p - s) * (y - t), i = side(a, b, c, d), j = side(c, d, e, f), m = side(e, f, a, b)
  return !((i < 0 || j < 0 || m < 0) && (i > 0 || j > 0 || m > 0))
}
export interface Squares { w: number; h: number; at: (string | null)[] }
/** Draws them `tall` squares high. The shapes themselves are scaled, not the finished picture, so every square stays the same size. */
export function squares(lines: string[], tall: number): Squares {
  const shapes = lines.map(readShape).filter((s) => s !== null)
  const paint = (k: number) => {
    const w = Math.ceil((WIDE + 8) * k), h = Math.ceil((HIGH + 8) * k), at: (string | null)[] = Array(w * h).fill(null)
    let l = w, t = h, r = -1, b = -1
    for (const s of shapes) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (covers(s, x / k - 4, y / k - 4, k)) { at[y * w + x] = s.color; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    const W = Math.max(0, r - l + 1), H = Math.max(0, b - t + 1)
    return { w: W, h: H, at: Array.from({ length: W * H }, (_, i) => at[(t + Math.floor(i / W)) * w + l + (i % W)]) }
  }
  const first = paint(1)
  return !first.h || first.h === tall ? first : paint(tall / first.h)
}
