import { clamp } from './math'

/** Where the torch hangs when nobody leads it. */
export const TORCH_HOME = { x: 195, y: 420 }
export interface Spot { x: number; y: number }
/** One paper fold: its middle, and which way it slopes. */
export interface Fold extends Spot { nx: number; ny: number }

const REACH = 460, STRENGTH = 0.24 // gentle, so no fold looks like a hole or a lamp

/** The middle of each shard is its highest point, so every fold slopes away from it. */
export function readFold(d: string, shardX: number, shardY: number): Fold {
  const n = (d.match(/-?[\d.]+/g) ?? []).map(Number), half = n.length / 2
  let x = 0, y = 0
  n.forEach((v, i) => { if (i % 2) y += v / half; else x += v / half })
  const long = Math.hypot(x - shardX, y - shardY) || 1
  return { x, y, nx: (x - shardX) / long, ny: (y - shardY) / long }
}

/** From -1, turned away from the torch, to 1, facing it. Folds out of reach are 0. */
export function foldLight(f: Fold, torch: Spot): number {
  const dx = torch.x - f.x, dy = torch.y - f.y, far = Math.hypot(dx, dy)
  if (far >= REACH) return 0
  const facing = (f.nx * dx + f.ny * dy) / (far + 40) // right under the torch, slopes matter less
  return facing * STRENGTH * clamp((1 - far / REACH) * 1.6)
}

/** How far a paper shadow lies from its paper. It moves the other way than the torch. */
export const slide = (torch: Spot): Spot => {
  const away = (v: number) => Math.max(-14, Math.min(14, -v * 0.09))
  return { x: 4 + away(torch.x - TORCH_HOME.x), y: 12 + away(torch.y - TORCH_HOME.y) }
}
