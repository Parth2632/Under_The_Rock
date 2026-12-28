import { KEEPS, NOTES, makeSound, SOUND_NAMES } from './sound'

/** A pretend browser sound engine that writes down what it was asked to do. */
class Param { value = 1; set = (v: number) => { this.value = v; return this }
  setValueAtTime = this.set; linearRampToValueAtTime = this.set; exponentialRampToValueAtTime = (v: number) => { if (v <= 0) throw new Error('needs more than 0'); return this.set(v) }
  steered = false; setTargetAtTime = (v: number) => { this.steered = true; return this.set(v) }; cancelScheduledValues = () => this }
const started: { at: number; end?: number; node: { to: unknown[] } }[] = []
const node = () => {
  const to: unknown[] = []
  const own = { at: NaN, end: undefined as number | undefined, node: { to } }
  const made = { to, stopped: false, onended: null, connect: (n: unknown) => { to.push(n); return n }, disconnect() {}, gain: new Param(), frequency: new Param(), Q: new Param(), detune: new Param(), delayTime: new Param(), playbackRate: new Param(),
    threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param(), type: '', buffer: null, loop: false,
    start(at = 0) { own.at = at; started.push(own); live.push(made) }, stop(end = 0) { own.end = end; made.stopped = true } }
  return made
}
const live: { buffer: unknown; stopped: boolean }[] = []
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

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); contexts = []; started.length = 0; live.length = 0 })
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
test('each right answer rings a higher note than the one before', () => {
  expect(NOTES).toHaveLength(7)
  for (let i = 1; i < 7; i++) expect(NOTES[i]).toBeGreaterThan(NOTES[i - 1])
})
/** Stands in for the browser drawing a part of the music ahead of time. */
class FakeOffline extends FakeContext {
  startRendering = async () => ({ music: true })
}
const withMusic = (box: Storage = localStorage) => makeSound({ Context: FakeContext as unknown as typeof AudioContext, Offline: FakeOffline as unknown as typeof OfflineAudioContext, box })
const playing = () => live.filter((n) => (n.buffer as { music?: boolean } | null)?.music && !n.stopped)
const settle = () => vi.advanceTimersByTimeAsync(50)

test('music starts with the first tap, not before, and keeps going', async () => {
  const s = withMusic(); off = s.attach(); await settle()
  expect(playing()).toHaveLength(0)
  tap(); await settle()
  expect(playing()).toHaveLength(1)
  for (let t = 1; t <= 60; t++) { contexts[0].currentTime = t; await vi.advanceTimersByTimeAsync(1000) }
  expect(playing().length).toBeGreaterThanOrEqual(3)
})
test('the music button stops only the music, and the choice is remembered', async () => {
  const s = withMusic(); off = s.attach(); tap(); await settle()
  s.setMusic(false)
  expect(playing()).toHaveLength(0)
  started.length = 0; s.play('hit'); expect(started.length).toBeGreaterThan(0)
  for (let t = 1; t <= 60; t++) { contexts[0].currentTime = t; await vi.advanceTimersByTimeAsync(1000) }
  expect(playing()).toHaveLength(0)
  expect(withMusic().music()).toBe(false)
  s.setMusic(true); await settle()
  expect(playing()).toHaveLength(1)
})
test('mute stops music and effects, and no music comes back by itself', async () => {
  const s = withMusic(); off = s.attach(); tap(); await settle()
  s.setMode('off')
  for (let t = 1; t <= 60; t++) { contexts[0].currentTime = t; await vi.advanceTimersByTimeAsync(1000) }
  expect(playing()).toHaveLength(0)
  tap(); await settle()
  expect(playing()).toHaveLength(0)
  s.setMode('on'); await settle()
  expect(playing()).toHaveLength(1)
})
test('a phone that never wakes its sound gets a fresh one on the next tap', async () => {
  const s = withMusic(); off = s.attach()
  tap(); await settle()
  contexts[0].state = 'interrupted'; contexts[0].resume = vi.fn(() => new Promise<undefined>(() => {})) as never
  tap(); await vi.advanceTimersByTimeAsync(2000); tap(); await settle()
  expect(contexts.filter((c) => !(c instanceof FakeOffline))).toHaveLength(2)
  expect(contexts[0].close).toHaveBeenCalled()
  expect(playing().length).toBeGreaterThan(0)
})
test('without music support the effects still work', () => {
  const s = make(); off = s.attach(); tap()
  expect(() => s.setMusic(true)).not.toThrow()
  started.length = 0; s.play('hit'); expect(started.length).toBeGreaterThan(0)
})
test('only the main buttons tap: not Skip or Crack it, which have their own sound, nor links and small buttons', () => {
  document.body.innerHTML = '<button class="main" id="a"><i id="in"></i></button><button class="main" type="submit" id="crack"></button><button class="quiet" id="skip"></button><button id="small"></button><a id="link"></a><button class="main" id="off" disabled></button>'
  const s = make(); off = s.attach()
  const press = (id: string) => { started.length = 0; document.getElementById(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true })); return started.length }
  expect(press('in')).toBeGreaterThan(0) // the very first press too
  for (const id of ['crack', 'skip', 'small', 'link', 'off']) expect(press(id), id).toBe(0)
  s.setMode('off'); expect(press('a')).toBe(0)
  document.body.innerHTML = ''
})
test('everyday sounds are over quickly', () => {
  const s = make(); off = s.attach(); tap()
  const most = { click: 0.08, skip: 0.25, hit: 0.15, crack: 0.75, miss: 0.25, knock: 0.1 } as const
  for (const [name, limit] of Object.entries(most)) { started.length = 0; s.play(name as keyof typeof most); expect(Math.max(...started.map((n) => n.end!)), name).toBeLessThan(limit) }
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

test('a rarer answer sounds bigger, both when it is kept and when the wall cracks', () => {
  const s = make(); off = s.attach(); tap()
  for (const name of ['keep', 'crack'] as const) {
    const notes = (['Common', 'Uncommon', 'Rare'] as const).map((category) => { s.progress(1, { category, nth: 1 }); started.length = 0; s.play(name); return started.length })
    expect(notes[1], name).toBeGreaterThan(notes[0]); expect(notes[2], name).toBeGreaterThan(notes[1])
  }
})
test('each extra answer in one question climbs a note, in the same key as the music', () => {
  for (let i = 1; i < KEEPS.length; i++) expect(KEEPS[i]).toBeGreaterThan(KEEPS[i - 1])
  for (const n of [...KEEPS, ...NOTES]) expect([0, 2, 4, 7, 9]).toContain(n % 12) // C D E G A
  const s = make(); off = s.attach(); tap()
  s.progress(1, { category: 'Rare', nth: 99 }); expect(() => s.play('keep')).not.toThrow()
})
test('the reward you hear most stays short', () => {
  const s = make(); off = s.attach(); tap()
  for (const [category, limit] of [['Common', 0.45], ['Uncommon', 0.6], ['Rare', 0.85]] as const) {
    s.progress(1, { category, nth: 1 }); started.length = 0; s.play('keep')
    expect(Math.max(...started.map((n) => n.end!)), category).toBeLessThanOrEqual(limit)
  }
})
