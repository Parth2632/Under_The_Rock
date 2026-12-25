import { layoutFor } from './layout'

const at = (width: number, full: number, big = true, height = full) => layoutFor({ width, full, height, big, keyboard: height < full })

test.each([[1440, 900], [1920, 1080], [1366, 768], [1366, 650], [1280, 720], [1024, 768], [1180, 820], [2560, 1300], [1000, 560], [768, 1024], [820, 1180], [1024, 1366], [600, 960]])('%i x %i fills the window, with everything on the centre line', (w, h) => {
  const l = at(w, h)
  expect(l.view).toBe('roomy')
  expect(l.width).toBe(w)
  expect(l.columnX + l.columnWidth / 2).toBeCloseTo(w / 2, 5)
  expect(l.stageX + (390 * l.scale) / 2).toBeCloseTo(w / 2, 5)
  expect(l.columnX).toBeGreaterThanOrEqual(16)
  expect(l.barTop + 128).toBeLessThanOrEqual(h) // the answer box and buttons fit
  expect(l.signMax).toBeGreaterThan(150)
  expect(22 * l.scale * l.text).toBeGreaterThanOrEqual(19) // the question stays readable
  expect(22 * l.scale * l.text).toBeLessThanOrEqual(30)
})
test.each([[390, 844], [360, 640], [844, 390]])('a %i x %i phone keeps its own layout', (w, h) => {
  const l = at(w, h, false)
  expect(l).toMatchObject({ view: 'phone', stageX: 0, text: 1 })
  expect(l.width).toBe(Math.round(390 * Math.min(w / 390, h / 800)))
})
test('a narrow window on a computer gets the phone layout', () => expect(at(420, 900).view).toBe('phone'))
test('a tablet keyboard moves the answer box up and leaves the cave its size', () => {
  const open = at(1180, 820), typing = at(1180, 820, true, 440)
  expect(typing.scale).toBe(open.scale)
  expect(typing.barTop + 128).toBeLessThanOrEqual(440)
})
