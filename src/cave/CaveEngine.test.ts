import { HIT_STYLES } from '../day/types'
import { CaveEngine, type Throw } from './CaveEngine'
import scene from './scene.svg.txt?raw'

const none = Array(7).fill(false)
const base: Throw = { word: 'petrol', kind: 'right', crack: 0, style: 'smash', points: 100 }

let root: HTMLElement
let e: CaveEngine
const build = (reducedMotion: boolean) => {
  root = document.createElement('div')
  root.innerHTML = `${scene}<div data-slab="1"></div><div data-block="1"></div>`
  return new CaveEngine(root, { reducedMotion })
}
const crackShapes = () => [...root.querySelectorAll('[data-crack]')].map((n) => n.getAttribute('d'))
const openCracks = () => crackShapes().filter((d) => d && d !== 'M0 0').length
const popped = () => [...root.querySelectorAll('[data-poptext]')].map((n) => n.textContent)
/** Runs animation frames until the promise settles, or fails after 20 seconds of game time. */
async function finish(p: Promise<void>) {
  let done = false
  void p.then(() => { done = true })
  for (let i = 0; i < 200 && !done; i++) await vi.advanceTimersByTimeAsync(100)
  expect(done).toBe(true)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  e = build(false)
})
afterEach(() => { e.destroy(); vi.useRealTimers() })

test('starts with every crack closed', () => expect(openCracks()).toBe(0))
test('drawing 3 solved leaves 3 cracks open', () => {
  e.setSolved([true, true, true, false, false, false, false])
  expect(openCracks()).toBe(3)
})
test.each(['right', 'wrong', 'unlisted'] as const)('%s finishes', async (kind) => { await finish(e.throwAnswer({ ...base, kind })) })
test.each(HIT_STYLES)('the %s style opens the crack fully', async (style) => {
  await finish(e.throwAnswer({ ...base, style }))
  await vi.advanceTimersByTimeAsync(1000)
  const thrown = crackShapes()[0]
  e.setSolved([true, ...none.slice(1)])
  expect(thrown).toBe(crackShapes()[0])
})
test('a 40-point answer opens the crack too, and shows its own points', async () => {
  await finish(e.throwAnswer({ ...base, points: 40 }))
  expect(openCracks()).toBe(1)
  expect(popped()).toContain('40')
})
test.each(['wrong', 'unlisted'] as const)('%s leaves the wall closed', async (kind) => {
  await finish(e.throwAnswer({ ...base, kind }))
  expect(openCracks()).toBe(0)
})
test('the sign changes while it is out of sight', async () => {
  const change = vi.fn()
  await finish(e.swapSign(change))
  expect(change).toHaveBeenCalledTimes(1)
})
test('the launch finishes by itself', async () => { await finish(e.launch()) })
test('skipLaunch ends the launch now', async () => { const p = e.launch(); e.skipLaunch(); await p })
test('reduced motion needs no frames', async () => {
  e.destroy(); e = build(true)
  await e.throwAnswer(base)
  expect(openCracks()).toBe(1)
  const change = vi.fn()
  await e.swapSign(change)
  expect(change).toHaveBeenCalled()
  await e.launch()
  expect(vi.getTimerCount()).toBe(0)
})
test('destroy stops the frames', () => { e.destroy(); expect(vi.getTimerCount()).toBe(0) })

test('a slow phone plays at the same speed', async () => {
  e.destroy(); vi.useRealTimers()
  let frame: FrameRequestCallback = () => {}
  let t = 1000
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frame = f; return 1 })
  try {
    const seconds = async (gap: number) => {
      e = build(false)
      let done = false
      void e.throwAnswer(base).then(() => { done = true })
      const from = t
      while (!done && t - from < 30_000) { t += gap; frame(t); await Promise.resolve(); await Promise.resolve() }
      e.destroy()
      return (t - from) / 1000
    }
    const fast = await seconds(16), slow = await seconds(120)
    expect(slow).toBeLessThan(fast * 1.2)
  } finally { vi.unstubAllGlobals() }
})
