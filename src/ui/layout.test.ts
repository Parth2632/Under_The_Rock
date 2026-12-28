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
test.each([[390, 844], [360, 640], [412, 774], [320, 568], [430, 740], [540, 700]])('a %i x %i phone is filled to both edges, with the cave in the middle', (w, h) => {
  const l = at(w, h, false)
  expect(l).toMatchObject({ view: 'phone', text: 1, width: w })
  expect(l.stageX + (390 * l.scale) / 2).toBeCloseTo(w / 2, 5)
  expect(l.columnX + l.columnWidth / 2).toBeCloseTo(w / 2, 5)
  expect(l.stageX / l.scale).toBeLessThan(260) // the drawing has rock this far past its edges
})
test.each([[844, 390], [932, 430], [740, 360], [640, 360], [568, 320]])('a %i x %i phone on its side puts the question beside the cave', (w, h) => {
  const l = at(w, h, false)
  expect(l.view).toBe('side')
  expect(l.width).toBe(w)
  expect(l.columnX).toBeGreaterThanOrEqual(l.stageX + 390 * l.scale) // beside, not on top
  expect(l.columnX + l.columnWidth).toBeLessThanOrEqual(w - 24)
  expect(l.columnWidth).toBeGreaterThanOrEqual(300) // room for the answer box and its button
  expect(l.signMax * l.scale * l.text).toBeGreaterThanOrEqual(120)
  expect(22 * l.scale * l.text).toBeCloseTo(18, 5)
})
test('on a big screen the answer box grows with the question, and still fits', () => {
  expect(at(1366, 650).barSize).toBe(1)
  expect(at(1920, 950).barSize).toBeGreaterThan(1.25)
  expect(at(390, 844, false).barSize).toBe(1)
  for (const [w, h] of [[1366, 650], [1440, 900], [1920, 950], [2560, 1300], [1024, 1366]]) {
    const l = at(w, h)
    expect(l.barTop + 128 * l.barSize).toBeLessThanOrEqual(h)
  }
})
test('with the keyboard up on its side, some of the question still shows', () => {
  const l = at(844, 390, false, 170)
  expect(l.view).toBe('side')
  expect(l.signMax * l.scale * l.text).toBeGreaterThanOrEqual(75)
})
test('a narrow window on a computer gets the phone layout', () => expect(at(420, 900).view).toBe('phone'))
test('a tablet keyboard moves the answer box up and leaves the cave its size', () => {
  const open = at(1180, 820), typing = at(1180, 820, true, 440)
  expect(typing.scale).toBe(open.scale)
  expect(typing.barTop + 128).toBeLessThanOrEqual(440)
})
