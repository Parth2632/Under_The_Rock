import { box, canvas, hash } from './pixels'

export function drawSky(W: number, H: number): HTMLCanvasElement {
  const [sky, s] = canvas(W, H)
  const hues = ['#27424f', '#3a5a62', '#5e7370', '#94836a', '#c68a4f', '#dc8f42', '#e79a43']
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x += 1) {
      const v = (y / H) * 8.4 + (hash(x, y) - 0.5) * 0.5
      box(s, hues[Math.max(0, Math.min(6, Math.floor(v)))], x, y, 1, 1)
    }
  return sky
}

/** The evening sun, with a soft ring of light around it. */
export function drawSun(): HTMLCanvasElement {
  const R = 30, [c, g] = canvas(R * 2, R * 2)
  for (let y = 0; y < R * 2; y++)
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R)
      if (d < 15) box(g, d < 11 ? '#ffe09a' : '#ffcf74', x, y, 1, 1)
      else if (d < R && hash(x, y) > (d - 15) / 15) box(g, '#ffcf742e', x, y, 1, 1)
    }
  return c
}
