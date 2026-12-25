import { makeSound, SOUND_NAMES } from './sound'

/** A pretend browser sound engine that writes down what it was asked to do. */
class Param { value = 1; set = (v: number) => { this.value = v; return this }
  setValueAtTime = this.set; linearRampToValueAtTime = this.set; exponentialRampToValueAtTime = (v: number) => { if (v <= 0) throw new Error('needs more than 0'); return this.set(v) }
  steered = false; setTargetAtTime = (v: number) => { this.steered = true; return this.set(v) }; cancelScheduledValues = () => this }
const started: { at: number; end?: number; node: { to: unknown[] } }[] = []
const node = () => {
  const to: unknown[] = []
  const own = { at: NaN, end: undefined as number | undefined, node: { to } }
  return { to, connect: (n: unknown) => { to.push(n); return n }, disconnect() {}, gain: new Param(), frequency: new Param(), Q: new Param(), detune: new Param(), delayTime: new Param(), playbackRate: new Param(),
    threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param(), type: '', buffer: null, loop: false,
    start(at = 0) { own.at = at; started.push(own) }, stop(end = 0) { own.end = end } }
}
let contexts: FakeContext[] = []
class FakeContext {
  state = 'suspended'; currentTime = 0; sampleRate = 8000; destination = node()
  constructor() { contexts.push(this) }
  resume = vi.fn(async () => { this.state = 'running' })
  suspend = vi.fn(async () => { this.state = 'suspended' })
  close = vi.fn(async () => {})
  createGain = node; createOscillator = node; createBiquadFilter = node; createDelay = node; createDynamicsCompressor = node; createBufferSource = node
  createBuffer = (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) })
}
const make = (box: Storage = localStorage) => makeSound({ Context: FakeContext as unknown as typeof AudioContext, box })
const tap = () => document.dispatchEvent(new Event('pointerup'))
let off = () => {}

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); contexts = []; started.length = 0 })
afterEach(() => { off(); off = () => {}; vi.useRealTimers() })

test('makes no sound before the first tap', () => {
  const s = make(); off = s.attach(); s.play('crack')
  expect(contexts).toHaveLength(0)
  tap()
  expect(contexts).toHaveLength(1)
  expect(contexts[0].resume).toHaveBeenCalled()
})
test('every effect plays, and every note it starts also ends', () => {
  const s = make(); off = s.attach(); s.setMode('effects'); tap()
  for (const name of SOUND_NAMES) {
    started.length = 0
    s.progress(4); s.play(name)
    if (name !== 'hush') expect(started.length, name).toBeGreaterThan(0)
    for (const n of started) expect(n.end!, name).toBeGreaterThan(n.at)
  }
})
test('a crack plays a longer tune when more is solved', () => {
  const s = make(); off = s.attach(); s.setMode('effects'); tap()
  const notes = (n: number) => { s.progress(n); started.length = 0; s.play('crack'); return started.length }
  expect(notes(6)).toBeGreaterThan(notes(1))
})
test('off means off: no notes, and the choice is remembered', () => {
  const s = make(); off = s.attach(); tap(); s.setMode('off'); started.length = 0
  s.play('crack'); vi.advanceTimersByTime(30000)
  expect(started).toHaveLength(0)
  expect(contexts[0].suspend).toHaveBeenCalled()
  expect(make().mode()).toBe('off')
})
test('effects only plays no music', () => {
  const s = make(); off = s.attach(); s.setMode('effects'); tap(); started.length = 0
  contexts[0].currentTime = 60; vi.advanceTimersByTime(5000)
  expect(started).toHaveLength(0)
})
test('music plays, and stops while the page is hidden', () => {
  const s = make(); off = s.attach(); tap()
  for (let t = 1; t < 30; t++) { contexts[0].currentTime = t; vi.advanceTimersByTime(1000) }
  expect(started.length).toBeGreaterThan(5)
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  expect(contexts[0].suspend).toHaveBeenCalled()
  vi.restoreAllMocks()
})
test('a browser without sound, or with blocked storage, still plays the game', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } } as unknown as Storage
  const s = makeSound({ Context: undefined, box: blocked }); off = s.attach(); tap()
  expect(() => { s.setMode('off'); s.setMode('all'); s.play('crack'); s.progress(3); s.quiet(true) }).not.toThrow()
})
test('the volume of the music also controls its echo', () => {
  const s = make(); off = s.attach(); tap()
  for (let t = 1; t < 30; t++) { contexts[0].currentTime = t; vi.advanceTimersByTime(1000) }
  type Node = { to: Node[]; gain: Param }
  // Follow every wire from a note to the speaker. All of them have to go through the one volume we turn.
  const escapes = (n: Node, seen = new Set<Node>()): boolean => {
    if (n === (contexts[0].destination as unknown as Node)) return true
    if (seen.has(n) || n.gain?.steered) return false
    seen.add(n)
    return n.to.some((next) => escapes(next, seen))
  }
  expect(started.length).toBeGreaterThan(5)
  expect(started.some((n) => escapes(n.node as unknown as Node))).toBe(false)
})
test('the soft ending plays even with nothing solved, and is shorter than the rocket', () => {
  const s = make(); off = s.attach(); s.setMode('effects'); tap()
  const lasts = (name: 'home' | 'liftoff', n: number) => { s.progress(n); started.length = 0; s.play(name); return Math.max(...started.map((x) => x.end!)) }
  expect(lasts('home', 0)).toBeGreaterThan(0)
  expect(lasts('home', 6)).toBeLessThan(lasts('liftoff', 7))
})
