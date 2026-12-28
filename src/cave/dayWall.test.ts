import { CaveEngine } from './CaveEngine'
import { dayWall } from './dayWall'
import scene from './scene.svg.txt?raw'

const wall = (html: string) => html.split('\n').filter((l) => l.startsWith('<g data-shard'))
const points = (html: string) => wall(html).flatMap((l) => [...l.matchAll(/ d="([^"]+)"/g)].flatMap((m) => m[1].match(/-?[\d.]+ -?[\d.]+/g)!))
const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']

test('everyone gets the same wall on one day, and a new one the next day', () => {
  expect(dayWall(scene, days[0])).toBe(dayWall(scene, days[0]))
  expect(new Set(days.map((d) => dayWall(scene, d))).size).toBe(days.length)
})
test.each(days)('the wall of %s has no gaps: folds that met still meet', (date) => {
  const before = points(scene), after = points(dayWall(scene, date)), moved = new Map<string, string>()
  expect(after).toHaveLength(before.length)
  before.forEach((p, i) => { expect(moved.get(p) ?? after[i]).toBe(after[i]); moved.set(p, after[i]) })
  const ends = (list: string[]) => list.map((p) => Number(p.split(' ')[0]))
  expect(Math.min(...ends(after))).toBe(Math.min(...ends(before))) // still reaches both edges
  expect(Math.max(...ends(after))).toBe(Math.max(...ends(before)))
})
test('no fold is turned inside out, which would tear the paper', () => {
  const area = (d: string) => { const n = d.match(/-?[\d.]+/g)!.map(Number); return (n[2] - n[0]) * (n[5] - n[1]) - (n[4] - n[0]) * (n[3] - n[1]) }
  const folds = (html: string) => wall(html).flatMap((l) => [...l.matchAll(/ d="([^"]+)"/g)].map((m) => area(m[1])))
  const before = folds(scene)
  for (const date of days) {
    const after = folds(dayWall(scene, date)), same = Math.sign(after.find((a) => Math.abs(a) > 400)! * before[after.findIndex((a) => Math.abs(a) > 400)])
    after.forEach((a, i) => expect(a * before[i] * same).toBeGreaterThan(0))
  }
})
test('only the wall changes, only with its own colours, and the engine can run it', () => {
  const html = dayWall(scene, days[1]), rest = (h: string) => h.split('\n').filter((l) => !l.startsWith('<g data-shard')).join('\n')
  expect(rest(html)).toBe(rest(scene))
  const colours = (h: string) => new Set(wall(h).join('').match(/#[0-9a-f]{6}/g))
  for (const c of colours(html)) expect(colours(scene)).toContain(c)
  const root = document.createElement('div')
  root.innerHTML = `${html}<div data-slab="1"></div><div data-block="1"></div>`
  new CaveEngine(root, { reducedMotion: true }).destroy()
})
