/** Drawing helpers. Everything is drawn small and shown big, so every pixel is chunky. */
/** The same "random" number for the same place every time, so the ground never changes. */
export const hash = (x: number, y: number): number => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Smooth hills between random points. */
export const noise = (x: number, y: number): number => {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b,
    s = u * u * (3 - 2 * u),
    t = v * v * (3 - 2 * v)
  return (hash(a, b) * (1 - s) + hash(a + 1, b) * s) * (1 - t) + (hash(a, b + 1) * (1 - s) + hash(a + 1, b + 1) * s) * t
}
export type Rgb = [number, number, number]
export type Ctx = CanvasRenderingContext2D
export const hex = (c: string): Rgb => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
export const box = (c: Ctx, col: string, x: number, y: number, w: number, h: number): void => {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
/** A small drawing given as rows of letters. */
export function map(c: Ctx, rows: string[], pal: Record<string, string>, x: number, y: number, k = 1): void {
  for (let r = 0; r < rows.length; r++)
    for (let i = 0; i < rows[r].length; i++) {
      const p = pal[rows[r][i]]
      if (p) box(c, p, x + i * k, y + r * k, k, k)
    }
}

export const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!]
}
