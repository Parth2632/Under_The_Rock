import { CaveEngine } from './CaveEngine'
import { rockFace, widen } from './rockFace'
import scene from './scene.svg.txt?raw'

test('the rock is drawn the same every time', () => expect(rockFace()).toBe(rockFace()))
test('the rock leaves the cave open', () => {
  const xs = [...rockFace().matchAll(/[ML ](-?\d+(?:\.\d+)?) -?\d/g)].map((m) => Number(m[1]))
  expect(xs.length).toBeGreaterThan(500)
  expect(xs.filter((x) => x > 25 && x < 365)).toEqual([])
})
test('the wide scene copies only parts that exist, and the engine can run it', () => {
  const root = document.createElement('div')
  root.innerHTML = `${widen(scene)}<div data-slab="1"></div><div data-block="1"></div>`
  const copies = [...root.querySelectorAll('use')].map((u) => u.getAttribute('href')!)
  expect(copies.length).toBeGreaterThan(5)
  for (const id of new Set(copies)) expect(root.querySelectorAll(id)).toHaveLength(1)
  new CaveEngine(root, { reducedMotion: true }).destroy()
})
test('the drawing itself has no copies, so they are added only once', () => expect(scene).not.toContain('<use'))
test('a phone gets rock just past its edges, and far less of it than a big screen', () => {
  const xs = [...rockFace(260).matchAll(/[ML ](-?\d+(?:\.\d+)?) -?\d/g)].map((m) => Number(m[1]))
  expect(Math.min(...xs)).toBeLessThan(-200)
  expect(Math.max(...xs)).toBeGreaterThan(590)
  expect(widen(scene, 260).length).toBeLessThan(scene.length + 25_000)
})
test('sun rays reach the edges of each screen, without a huge sky on phones', () => {
  const reach = (html: string) => {
    const page = document.createElement('div'); page.innerHTML = html
    const path = page.querySelector('[data-rays] path')!, xs = path.getAttribute('d')!.match(/-?[\d.]+ -?[\d.]+/g)!.map((p) => Number(p.split(' ')[0]))
    const size = Number(path.getAttribute('transform')?.match(/scale\(([\d.]+)\)/)?.[1] ?? 1)
    return [300 + (Math.min(...xs) - 300) * size, 300 + (Math.max(...xs) - 300) * size]
  }
  const [left, right] = reach(widen(scene, 260))
  expect(left).toBeLessThanOrEqual(-260); expect(left).toBeGreaterThan(-400)
  expect(right).toBeGreaterThanOrEqual(650); expect(right).toBeLessThan(950)
  expect(reach(widen(scene))[0]).toBeLessThanOrEqual(-1100)
  expect(reach(widen(scene))[1]).toBeGreaterThanOrEqual(1490)
})
