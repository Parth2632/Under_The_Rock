import { clamp, F, set, smooth } from './math'

/** After this many seconds of falling and flying, the scene stays as it is. */
export const LAUNCH_SECONDS = 11

const SINGLE = ['sky', 'stars', 'shoot', 'earth', 'land', 'skyclouds', 'arm', 'rocket', 'flame', 'sat'] as const
const GROUPS = ['boost', 'jet', 'fair', 'panel', 'puffy', 'exh'] as const
export type LaunchParts = Record<(typeof SINGLE)[number], Element> & Record<(typeof GROUPS)[number], Element[]>

export const findLaunchParts = (first: (name: string) => Element, all: (name: string) => Element[]): LaunchParts =>
  Object.fromEntries([...SINGLE.map((k) => [k, first(k)]), ...GROUPS.map((k) => [k, all(k)])]) as LaunchParts

const SKY: [number, number[]][] = [[0, [143, 220, 240]], [0.35, [106, 150, 232]], [0.65, [84, 62, 160]], [1, [21, 12, 51]]]

/** Sky colour, from day (0) to space (1). */
function skyAt(u: number): string {
  let i = 0
  while (i < SKY.length - 2 && u > SKY[i + 1][0]) i++
  const [a, from] = SKY[i], [b, to] = SKY[i + 1], k = clamp((u - a) / (b - a))
  return `rgb(${from.map((v, n) => Math.round(v + (to[n] - v) * k)).join(',')})`
}

/** Draws the launch `f` seconds after the wall fell. `t` is the clock, for gentle movement. */
export function drawLaunch(p: LaunchParts, f: number, t: number): void {
  const lift = clamp((f - 3.4) / 1.5)       // leaving the ground
  const height = smooth((f - 4.2) / 3)      // sky to space
  const split = clamp((f - 5.9) / 1.6)      // side boosters drop
  const end = smooth((f - 7.2) / 1.5)       // engine off
  const burning = f > 2.9 && end < 1

  set(p.sky, 'fill', skyAt(height))
  set(p.stars, 'opacity', F(clamp((height - 0.5) / 0.4)))
  set(p.stars, 'transform', `translate(0 ${F(height * 40)})`)
  set(p.land, 'transform', `translate(0 ${F(height * 1300)})`)
  set(p.land, 'visibility', height > 0.98 ? 'hidden' : 'visible')
  set(p.earth, 'transform', `translate(0 ${F(700 * (1 - smooth((f - 6.2) / 2)))})`)
  set(p.skyclouds, 'transform', `translate(${F(Math.sin(t * 0.2) * 12)} ${F(height * 2300)})`)
  set(p.arm, 'transform', `translate(${F(34 * smooth((f - 2.2) / 0.7))} 0)`)

  const x = 195 - 88 * end + (burning && lift < 1 ? Math.sin(t * 61) * 1.6 : 0)
  const y = 598 - 90 * lift * lift - 300 * end + (height === 1 ? Math.sin(t * 1.3) * 4 : 0)
  set(p.rocket, 'transform', `translate(${F(x)} ${F(y)}) rotate(${F(34 * end + Math.sin(t * 2) * 1.2 * height)}) scale(${F(1 - 0.42 * end)})`)
  set(p.flame, 'transform', `scale(${F(burning ? 1 + 0.08 * Math.sin(t * 47) : 0)} ${F(burning ? (0.5 + 0.7 * lift + 0.16 * Math.sin(t * 38)) * (1 - end) : 0)})`)
  p.boost.forEach((n, i) => {
    const side = i ? 1 : -1
    set(n, 'transform', `translate(${F(side * 80 * split)} ${F(520 * split * split)}) rotate(${F(side * 80 * split)})`)
    set(n, 'opacity', split >= 1 ? 0 : 1)
    if (p.jet[i]) set(p.jet[i], 'opacity', burning && !split ? 1 : 0)
  })

  // The nose opens and a satellite comes out.
  const nose = smooth((f - 7.9) / 0.9), out = smooth((f - 8.1) / 1.1)
  p.fair.forEach((n, i) => {
    const side = i ? 1 : -1
    set(n, 'transform', `translate(${F(side * 56 * nose)} ${F(-46 * nose)}) rotate(${F(side * 95 * nose)} ${side * 24} -160)`)
    set(n, 'opacity', F(1 - nose))
  })
  set(p.sat, 'opacity', out > 0.02 ? 1 : 0)
  set(p.sat, 'transform', `translate(${F(172 + 116 * out)} ${F(118 - 8 * out + Math.sin(t * 0.9) * 5)}) rotate(${F(-14 + Math.sin(t * 0.5) * 6)}) scale(${F(0.3 + 0.75 * out)})`)
  for (const n of p.panel) set(n, 'transform', `scale(${F(smooth((f - 8.8) / 0.7))} 1)`)

  const smoke = clamp((f - 2.9) / 1.8)
  p.puffy.forEach((n, i) => {
    const side = i % 2 ? 1 : -1, w = clamp(smoke * 1.5 - (i % 6) * 0.08)
    set(n, 'cx', F(195 + side * (12 + ((i * 17) % 120)) * w))
    set(n, 'cy', F(612 - ((i * 23) % 34) * w))
    set(n, 'r', F((16 + ((i * 7) % 26)) * w))
  })
  p.exh.forEach((n, i) => {
    const u = (t * 1.3 + i / p.exh.length) % 1, on = lift > 0.15 && height < 0.8
    set(n, 'opacity', on ? F(0.85 * (1 - u) * (1 - clamp((height - 0.5) / 0.3))) : 0)
    set(n, 'cx', F(x + Math.sin(i * 9 + t) * 10))
    set(n, 'cy', F(y + 60 + u * 260))
    set(n, 'r', F(9 + u * 26))
  })
  const star = ((t % 6) / 6) * 8
  set(p.shoot, 'opacity', height === 1 && star < 1 ? F(Math.sin(Math.PI * star)) : 0)
  set(p.shoot, 'transform', `translate(${F(330 - star * 260)} ${F(40 + star * 90)})`)
}
