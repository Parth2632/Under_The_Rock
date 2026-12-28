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
