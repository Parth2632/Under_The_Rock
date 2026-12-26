import { COINS, makeSound, SOUND_NAMES } from './sound'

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
  const s = make(); off = s.attach(); tap()
  for (const name of SOUND_NAMES) {
    started.length = 0
    s.progress(4); s.play(name)
    if (name !== 'hush') expect(started.length, name).toBeGreaterThan(0)
    for (const n of started) expect(n.end!, name).toBeGreaterThan(n.at)
  }
})
test('each right answer rings a higher coin than the one before', () => {
  expect(COINS).toHaveLength(7)
  for (let i = 1; i < 7; i++) expect(COINS[i]).toBeGreaterThan(COINS[i - 1])
})
test('there is no music: nothing plays unless something happened', () => {
  const s = make(); off = s.attach(); tap(); s.progress(5)
  for (let t = 1; t < 120; t++) { contexts[0].currentTime = t; vi.advanceTimersByTime(1000) }
  expect(started).toHaveLength(0)
})
test('every button clicks, a switched-off one and the page itself do not', () => {
  document.body.innerHTML = '<button id="a"><i id="in"></i></button><button id="b" disabled></button><p id="c"></p>'
  const s = make(); off = s.attach()
  const press = (id: string) => { started.length = 0; document.getElementById(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true })); return started.length }
  expect(press('in')).toBeGreaterThan(0) // the very first press clicks too
  expect(press('b')).toBe(0); expect(press('c')).toBe(0)
  s.setMode('off'); expect(press('a')).toBe(0)
  document.body.innerHTML = ''
})
test('a click is short, so fast tapping never piles up', () => {
  const s = make(); off = s.attach(); tap(); s.play('click')
  expect(Math.max(...started.map((n) => n.end!))).toBeLessThan(0.12)
})
test('someone who had turned only the music off still hears the clicks', () => {
  for (const old of ['all', 'effects', 'nonsense']) { localStorage.setItem('utr:sound', old); expect(make().mode()).toBe('on') }
})
test('off means off: no notes, and the choice is remembered', () => {
  const s = make(); off = s.attach(); tap(); s.setMode('off'); started.length = 0
  s.play('crack'); vi.advanceTimersByTime(30000)
  expect(started).toHaveLength(0)
  expect(contexts[0].suspend).toHaveBeenCalled()
  expect(make().mode()).toBe('off')
})
test('sound stops while the page is hidden', () => {
  const s = make(); off = s.attach(); tap()
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  expect(contexts[0].suspend).toHaveBeenCalled()
  vi.restoreAllMocks()
})
test('a browser without sound, or with blocked storage, still plays the game', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } } as unknown as Storage
  const s = makeSound({ Context: undefined, box: blocked }); off = s.attach(); tap()
  expect(() => { s.setMode('off'); s.setMode('on'); s.play('crack'); s.progress(3) }).not.toThrow()
})
test('the everyday ending plays even with nothing solved, and is shorter than the rocket', () => {
  const s = make(); off = s.attach(); tap()
  const lasts = (name: 'home' | 'liftoff', n: number) => { s.progress(n); started.length = 0; s.play(name); return Math.max(...started.map((x) => x.end!)) }
  expect(lasts('home', 0)).toBeGreaterThan(0)
  expect(lasts('home', 6)).toBeLessThan(lasts('liftoff', 7))
})
