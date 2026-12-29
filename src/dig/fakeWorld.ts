import type { Hooks, World } from './world'

/** A world for tests: nothing is drawn, and every move is over at once. */
export function fakeWorld(hooks: Hooks): World {
  const real: Record<string, unknown> = {
    calm: true, S: 3, W: 130, H: 280, mid: 65, depth: 0, stand: 0, shake: 0, kick: 0, stop: 0, fast: 1, digging: false, entering: false,
    hero: { mode: 'home', pose: '', hop: 0, off: 0 }, size: 3, bits: [], rocks: [], pops: [], blow: null, goal: null, wave: null, chain: null, cardColours: ['#000'],
    tween: async (_: number, f: (p: number) => void) => f(1),
    wait: async () => {},
    travel: async (depth: number, stand: number) => { real.depth = depth; real.stand = stand; hooks.depth(Math.round(depth)) },
    soilAt: () => ['#000'],
  }
  return new Proxy(real, { get: (all, name) => (name in all ? all[name as string] : () => {}) }) as unknown as World
}
