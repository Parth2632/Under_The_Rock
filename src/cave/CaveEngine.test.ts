import { HIT_STYLES, PICTURES } from '../day/types'
import { CaveEngine, type Throw } from './CaveEngine'
import scene from './scene.svg.txt?raw'

const none = Array(7).fill(false)
const base: Throw = { word: 'petrol', crack: 0, style: 'smash', points: 100 }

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
test('a throw finishes', async () => { await finish(e.throwAnswer(base)) })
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
test('a miss leaves the wall closed, and the sign stays where the player reads it', async () => {
  const slab = root.querySelector('[data-slab]')
  e.setSolved(none); await vi.advanceTimersByTimeAsync(4000)
  const before = slab?.getAttribute('style')
  e.tryWord({ right: false, crack: 0, points: 0 })
  await vi.advanceTimersByTimeAsync(1500)
  expect(openCracks()).toBe(0)
  expect(slab?.getAttribute('style')).toBe(before)
})
test('a kept answer opens the crack halfway, and the last throw opens it fully', async () => {
  e.tryWord({ right: true, crack: 0, points: 40 })
  await vi.advanceTimersByTimeAsync(1500)
  const half = crackShapes()[0]
  expect(openCracks()).toBe(1)
  expect(popped()).toContain('40')
  await finish(e.throwAnswer({ ...base, points: 40 })); await vi.advanceTimersByTimeAsync(1000)
  expect(crackShapes()[0]).not.toBe(half)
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

const looks = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ picture: PICTURES[i], light: '#ff9d5c' }))
const paintings = () => [...root.querySelectorAll('[data-painting]')]
const opacity = (i: number) => Number(paintings()[i].getAttribute('opacity'))
const size = (i: number) => Number(paintings()[i].getAttribute('transform')!.match(/scale\(([\d.]+)/)![1])
const dust = () => [...root.querySelectorAll('[data-puff]')].filter((n) => Number(n.getAttribute('opacity')) > 0).length

test('only the current question has its painting on the wall', () => {
  e.setPaintings(looks, 0); e.setSolved(none)
  expect(paintings()).toHaveLength(7)
  expect(paintings()[0].innerHTML).toContain('<path')
  expect(opacity(0)).toBeGreaterThan(0.5)
  expect(opacity(1)).toBe(0)
})
test('the old painting shrinks into the mural when the next one comes', async () => {
  e.setPaintings(looks, 0); e.setSolved(none)
  const before = size(0)
  e.lookAt(1)
  await vi.advanceTimersByTimeAsync(2500)
  expect(size(0)).toBeLessThan(before * 0.6)
  expect(opacity(0)).toBeGreaterThan(0)
  expect(size(1)).toBeCloseTo(before, 1)
})
test('a cracked question lights its painting in colour', async () => {
  e.setPaintings(looks, 0); e.setSolved(none)
  const chalk = paintings()[0].getAttribute('color')
  await finish(e.throwAnswer(base))
  expect(paintings()[0].getAttribute('color')).toBe('#ff9d5c')
  expect(chalk).not.toBe('#ff9d5c')
})
test('knocking on the wall makes dust', async () => {
  e.knock(195, 450)
  await vi.advanceTimersByTimeAsync(60)
  expect(dust()).toBeGreaterThan(0)
})
test('knocking does nothing while an answer is flying', async () => {
  const p = e.throwAnswer(base)
  await vi.advanceTimersByTimeAsync(100)
  e.knock(195, 450)
  await vi.advanceTimersByTimeAsync(60)
  expect(dust()).toBe(0)
  await finish(p)
})
test('reduced motion shows the paintings, but knocking stays quiet', () => {
  e.destroy(); e = build(true)
  e.setPaintings(looks, 0); e.setSolved(none)
  e.lookAt(1); e.knock(195, 450)
  expect(opacity(1)).toBeGreaterThan(0.5)
  expect(dust()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

test('a tall sign leaves the screen completely', async () => {
  const slab = root.querySelector<HTMLElement>('[data-slab]')!
  Object.defineProperty(slab, 'offsetHeight', { value: 640 })
  e.hideSign()
  await vi.advanceTimersByTimeAsync(2000)
  expect(parseFloat(slab.style.transform.replace('translateY(', ''))).toBeLessThan(-700)
})

test('parts nobody can see are left out of the drawing', async () => {
  const shown = (name: string) => [...root.querySelectorAll(`[data-${name}]`)].filter((n) => n.getAttribute('display') !== 'none').length
  const behind = root.querySelector<HTMLElement>('[data-behind]')!
  await vi.advanceTimersByTimeAsync(100)
  expect([shown('chip'), shown('puff'), shown('trail'), behind.style.visibility]).toEqual([0, 0, 0, 'hidden'])
  await finish(e.launch())
  expect(behind.style.visibility).toBe('visible')
})
/** Seconds of game time until the promise settles. */
async function lasts(p: Promise<void>) {
  const from = performance.now()
  let done = 0
  void p.then(() => { done = performance.now() })
  while (!done) await vi.advanceTimersByTimeAsync(16)
  return (done - from) / 1000
}
test('a throw takes about a second, whatever its style and result', async () => {
  for (const style of HIT_STYLES) expect(await lasts(e.throwAnswer({ ...base, style })), style).toBeLessThan(1.15)
  expect(await lasts(e.swapSign(() => {}))).toBeLessThan(0.35)
})
test('the cave stops drawing when nothing moves, and wakes for everything the app asks', async () => {
  const still = async () => { await vi.advanceTimersByTimeAsync(8000); expect(vi.getTimerCount()).toBe(0) }
  e.setPaintings(looks, 0); e.setSolved(none); await still()
  const wakes: [string, () => unknown][] = [
    ['throw', () => e.throwAnswer(base)], ['swap', () => e.swapSign(() => {})], ['walk', () => e.walkOn(() => {})], ['look', () => e.lookAt(1)], ['knock', () => e.knock(195, 450)], ['try', () => e.tryWord({ right: false, crack: 0, points: 0 })],
    ['torch', () => e.torch(100, 300)], ['hide', () => e.hideSign()], ['launch', () => e.launch()],
  ]
  for (const [name, wake] of wakes) {
    wake()
    expect(vi.getTimerCount(), name).toBe(1)
    await vi.advanceTimersByTimeAsync(name === 'launch' ? 12000 : 0)
    await still()
  }
})
test.each(HIT_STYLES)('the cave rests again after a %s throw', async (style) => {
  await finish(e.throwAnswer({ ...base, style }))
  await vi.advanceTimersByTimeAsync(8000)
  expect(vi.getTimerCount()).toBe(0)
})
/** How many different pictures a part showed in a second of moving. */
async function pictures(find: () => Element, name: string) {
  const seen = new Set<string>()
  for (let i = 0; i < 60; i++) { await vi.advanceTimersByTimeAsync(16); seen.add(name === 'style' ? find().getAttribute('style')! : find().getAttribute(name)!) }
  return seen.size
}
const folds = () => [...root.querySelectorAll('[data-fold]')].map((n) => `${n.getAttribute('class')} ${n.getAttribute('opacity')}`).join()

test('the torch changes which folds are lit, and the light comes back home', async () => {
  e.setPaintings(looks, 0); e.setSolved(none); await vi.advanceTimersByTimeAsync(8000)
  const home = folds()
  expect(home).toMatch(/lit 0\.[1-9]/); expect(home).toMatch(/shade 0\.[1-9]/)
  e.torch(80, 250); await vi.advanceTimersByTimeAsync(1000)
  expect(folds()).not.toBe(home)
  await vi.advanceTimersByTimeAsync(8000)
  expect(folds()).toBe(home)
})
test('the torch follows a flying answer', async () => {
  e.setPaintings(looks, 0); e.setSolved(none); await vi.advanceTimersByTimeAsync(8000)
  const home = folds(), p = e.throwAnswer(base)
  await vi.advanceTimersByTimeAsync(400)
  expect(folds()).not.toBe(home)
  await finish(p)
})
test('paper moves in 12 pictures a second, while the camera stays smooth', async () => {
  e.setPaintings(looks, 0); e.setSolved(none); await vi.advanceTimersByTimeAsync(8000)
  e.lookAt(1); void e.throwAnswer({ ...base, crack: 1 })
  const [paper, camera] = await Promise.all([pictures(() => paintings()[1], 'transform'), (async () => {
    const seen = new Set<string>(), cam = root.querySelector('[data-cam]')!
    for (let i = 0; i < 60; i++) { seen.add(cam.getAttribute('style')!); await Promise.resolve(); await new Promise<void>((r) => requestAnimationFrame(() => r())) }
    return seen.size
  })()])
  expect(paper).toBeGreaterThan(3); expect(paper).toBeLessThan(15)
  expect(camera).toBeGreaterThan(30)
})
test('no scrap of paper is left hanging when the cave rests', async () => {
  for (const style of HIT_STYLES) {
    await finish(e.throwAnswer({ ...base, style })); await vi.advanceTimersByTimeAsync(8000)
    for (const name of ['chip', 'puff', 'trail']) expect([...root.querySelectorAll(`[data-${name}]`)].every((n) => n.getAttribute('display') === 'none'), `${style} ${name}`).toBe(true)
  }
})
test('with reduced motion the folds are lit once, and nothing follows the finger', () => {
  e.destroy(); e = build(true); e.setPaintings(looks, 0)
  const home = folds()
  expect(home).toMatch(/lit 0\.[1-9]/)
  e.torch(80, 250)
  expect(folds()).toBe(home); expect(vi.getTimerCount()).toBe(0)
})
const glints = () => [...root.querySelectorAll('[data-glint]')].filter((n) => n.getAttribute('display') !== 'none').length
/** How many frames in a row a bright flash stood still during a throw, and how many crystals shone. */
async function longestHold(points: number, style = base.style) {
  const flash = root.querySelector<HTMLElement>('[data-flash]')!, p = e.throwAnswer({ ...base, style, points })
  let most = 0, same = 0, was = '', shone = 0
  for (let i = 0; i < 75; i++) {
    await vi.advanceTimersByTimeAsync(16)
    const now = flash.style.opacity
    same = now === was && Number(now) > 0.12 ? same + 1 : 0
    was = now; most = Math.max(most, same); shone = Math.max(shone, glints())
  }
  await finish(p)
  await vi.advanceTimersByTimeAsync(8000)
  return { most, shone }
}
test.each(HIT_STYLES)('a Rare answer stops the world for a blink and shines, and the others do not (%s)', async (style) => {
  const common = await longestHold(40, style)
  expect(common.most).toBeLessThan(2); expect(common.shone).toBe(0)
  const rare = await longestHold(100, style)
  expect(rare.most).toBeGreaterThanOrEqual(3); expect(rare.most).toBeLessThan(8)
  expect(rare.shone).toBeGreaterThan(0); expect(glints()).toBe(0)
})
test('waking up starts where the cave stopped, without a jump', async () => {
  e.setPaintings(looks, 0); e.setSolved(none)
  await vi.advanceTimersByTimeAsync(8000)
  const bat = () => root.querySelector('[data-bat]')!.getAttribute('transform')!
  const angle = (t: string) => Number(t.match(/rotate\(([-\d.]+)/)![1])
  const before = angle(bat())
  await vi.advanceTimersByTimeAsync(60_000)
  e.torch(100, 300); await vi.advanceTimersByTimeAsync(32)
  expect(Math.abs(angle(bat()) - before)).toBeLessThan(1)
})
test.each(HIT_STYLES)('the %s style sounds like one hit and one crack, and nothing else', async (style) => {
  const heard: string[] = []
  e.onSound = (name) => heard.push(name)
  await finish(e.throwAnswer({ ...base, style }))
  expect(heard).toEqual(['hit', 'crack'])
})
test('a kept answer sounds different from a miss', () => {
  const heard: string[] = []
  e.onSound = (n) => heard.push(n)
  e.tryWord({ right: true, crack: 0, points: 40 }); e.tryWord({ right: false, crack: 0, points: 0 })
  expect(heard).toEqual(['keep', 'miss'])
})
test('with reduced motion there is still one sound for the result', async () => {
  e.destroy(); e = build(true)
  const heard: string[] = []
  e.onSound = (n) => heard.push(n)
  await e.throwAnswer(base); e.tryWord({ right: false, crack: 0, points: 0 })
  expect(heard).toEqual(['crack', 'miss'])
})
test('skipping the launch cuts its sound', async () => {
  const heard: string[] = []
  e.onSound = (n) => heard.push(n)
  const done = e.launch()
  await vi.advanceTimersByTimeAsync(5000)
  e.skipLaunch(); await done
  expect(heard).toContain('rumble')
  expect(heard.at(-1)).toBe('hush')
})

test('the next question is one room further: the camera goes in, and the room changes at the deepest point', async () => {
  const cam = () => Number(root.querySelector('[data-cam]')!.getAttribute('style')!.match(/scale\(([\d.]+)\)/)![1])
  let deepest = 0
  const change = vi.fn(() => { deepest = cam() })
  expect(await lasts(e.walkOn(change))).toBeLessThan(0.6) // seen six times a day, so it stays short
  expect(change).toHaveBeenCalledTimes(1)
  expect(deepest).toBeGreaterThan(1.4)
  await vi.advanceTimersByTimeAsync(300)
  expect(cam()).toBe(1)
})
test('with reduced motion, the next room is simply there', async () => {
  e.destroy(); e = build(true)
  const change = vi.fn()
  await e.walkOn(change)
  expect(change).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
})
