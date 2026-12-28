/**
 * A new cave wall for each day, made from the date, so everyone sees the same one.
 * It moves the corners of the paper folds, mixes their shades, and mirrors the wall on some days.
 * This runs once, before the cave is drawn, so it costs nothing while playing.
 */

type Point = [number, number]
const WIDTH = 390, SWAY = 17
const EDGES = [-12, 402], ENDS = [60, 740] // these corners stay, so the wall still reaches its sides

/** A "random" number from 0 to 1 that is always the same for the same words. */
function chance(words: string): number {
  let h = 2166136261
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const area = ([a, b, c]: Point[]): number => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
const light = (hex: string): number => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0)

export function dayWall(scene: string, date: string): string {
  const lines = scene.split('\n'), isShard = (l: string) => l.startsWith('<g data-shard')
  const wall = lines.filter(isShard).join('\n')
  const folds: string[][] = [...wall.matchAll(/ d="([^"]+)"/g)].map((m) => m[1].match(/-?[\d.]+ -?[\d.]+/g)!)

  // Every fold that touches a corner moves with it, so no gap opens.
  const corners = new Map<string, Point>(), touching = new Map<string, string[][]>()
  for (const fold of folds) for (const key of fold) {
    corners.set(key, key.split(' ').map(Number) as Point)
    touching.set(key, [...(touching.get(key) ?? []), fold])
  }
  const size = (fold: string[]) => area(fold.map((key) => corners.get(key)!))
  const first = new Map(folds.map((fold) => [fold, size(fold)]))
  for (const [key, [x, y]] of corners) {
    if (EDGES.includes(x) || ENDS.includes(y)) continue
    const turn = chance(`${date} turn ${key}`) * 2 * Math.PI
    // A move that would crush or flip a fold is made smaller until it doesn't.
    for (let far = SWAY * (.5 + chance(`${date} far ${key}`) / 2); far > 1; far /= 2) {
      corners.set(key, [x + Math.cos(turn) * far, y + Math.sin(turn) * far])
      if (touching.get(key)!.every((fold) => size(fold) / first.get(fold)! > .35)) break
      corners.set(key, [x, y])
    }
  }

  const mirror = chance(`${date} mirror`) < .5
  const across = (x: number) => String(Number((mirror ? WIDTH - x : x).toFixed(1)))
  const shades = [...new Set(wall.match(/#[0-9a-f]{6}/g))].sort((a, b) => light(a) - light(b))
  const shade = (hex: string, spot: string) => {
    const step = Math.round((chance(`${date} shade ${spot}`) - .5) * 5)
    return shades[Math.min(shades.length - 1, Math.max(0, shades.indexOf(hex) + step))]
  }
  return lines.map((line) => !isShard(line) ? line : line
    .replace(/data-shard="([-\d.]+),/, (_, x: string) => `data-shard="${across(Number(x))},`)
    .replace(/ d="([^"]+)" fill="(#[0-9a-f]{6})" stroke="#[0-9a-f]{6}"/g, (_, d: string, hex: string) => {
      const colour = shade(hex, d)
      const moved = d.replace(/-?[\d.]+ -?[\d.]+/g, (key) => { const [x, y] = corners.get(key)!; return `${across(x)} ${Number(y.toFixed(1))}` })
      return ` d="${moved}" fill="${colour}" stroke="${colour}"`
    })).join('\n')
}
