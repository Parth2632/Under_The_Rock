import { box, canvas, hash } from './pixels'

/* The street behind the digger at sunset: the sun, two rows of houses with their roofs, and an auto-rickshaw. */
const INK = '#1a0f0b'
const AUTO = [
  '......KKKKKKKKKKKKKKK.........',
  '....KKYYYYYYYYYYYYYYYKK.......',
  '...KYYYYYYYYYYYYYYYYYYYK......',
  '..KYyyyyyyyyyyyyyyyyyyyyK.....',
  '..KYyKKKKKKKKKKKKKKKKKKKWK....',
  '..KYyKDDDDDDKDDDDDDDDDKWwK....',
  '..KYyKDDDDDDKDDDhhhDDDKWwwK...',
  '..KYyKDDDDDDKDDDhffDDDDKWwK...',
  '..KYyKDDDDDDKDDDDffDDDDKwwwK..',
  '..KYyKDDDDDDKDDssssDDDDDKwwK..',
  '..KGGKrrrrrrKDDsssfffDDDKGGGK.',
  '..KGGKrrrrrrKDDssssDDKKKGGGGLK',
  '..KGGGGGGGGGKKKKKKKKKGGGGGGGLK',
  '.RKGGGGGGGGGGGGGGGGGGGGGGGGGGK',
  '.RKgggggggggggggggggggggggggK.',
  '..KgggKKKKKgggggggggggKKKKKK..',
  '..KKKKTTTTTKKKKKKKKKKKTTTTTK..',
  '.....KTTtTTK.........KTTtTTK..',
  '.....KTTTTTK.........KTTTTTK..',
  '......KKKKK...........KKKKK...',
]
const PAINT: Record<string, string> = { K: INK, Y: '#e8b03a', y: '#b97f27', G: '#47724a', g: '#305238', W: '#e9d9ae', w: '#a9b7a4', D: '#3a2219', h: '#20130f', f: '#9a5f3e', s: '#c9b48e', r: '#7d3327', L: '#fff2b0', R: '#d8432c', T: '#2b211d', t: '#a2937f' }
export const AUTO_W = 30

/** An auto-rickshaw driving to the right, with its evening light on. */
export function drawAuto(): HTMLCanvasElement {
  const [c, g] = canvas(AUTO_W + 16, AUTO.length)
  AUTO.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (PAINT[row[x]]) box(g, PAINT[row[x]], x, y, 1, 1) })
  for (let i = 0; i < 15; i++) box(g, i < 6 ? '#fff2b03a' : i < 11 ? '#fff2b024' : '#fff2b012', AUTO_W + i, 11 - (i >> 2), 1, 3 + (i >> 1))
  return c
}

export const CITY_H = 84
/** Everything on the street that stands still. The last row touches the grass, and no roof goes higher than `room`, where the words are. */
export function drawCity(W: number, room = CITY_H): HTMLCanvasElement {
  const [c, g] = canvas(W, CITY_H), H = CITY_H
  const r = (i: number, n: number) => hash(i, n)
  // The back row stands in the haze: only shapes and a few lights.
  for (let i = 0, x = -9; x < W; i++) {
    const w = 15 + Math.floor(r(i, 31) * 15), h = Math.min(34 + Math.floor(r(i, 32) * 28), room - 9 - Math.floor(r(i, 32) * 6)), y = H - h
    box(g, i % 2 ? '#b4704c' : '#ab6746', x, y, w, h)
    box(g, '#c98a5e', x, y, 1, h)
    if (i % 3 === 1) { box(g, '#ab6746', x + 5, y - 5, 7, 5); box(g, '#c98a5e', x + 5, y - 5, 1, 5) }
    for (let a = 4; a < w - 4; a += 6) for (let b = 5; b < h - 8; b += 8) box(g, r(i * 9 + a, b + 3) > 0.8 ? '#f0b765' : '#99583b', x + a, y + b, 2, 3)
    x += w
  }
  // The front row: lit on the side of the sun, dark on the other.
  for (let i = 0, x = -7; x < W; i++) {
    const w = 26 + Math.floor(r(i, 11) * 14), h = 21 + Math.min(Math.floor(r(i, 12) * 3), Math.max(0, Math.floor((room - 36) / 9))) * 9, y = H - 3 - h
    const [wall, lit, dark] = [['#84452f', '#a95f3f', '#64321f'], ['#74412f', '#95583d', '#573022'], ['#8d5237', '#b06d48', '#6b3c27']][Math.floor(r(i, 14) * 3)]
    box(g, wall, x, y, w, h); box(g, lit, x, y, 1, h); box(g, dark, x + w - 3, y, 3, h)
    box(g, dark, x, y + 2, w, 1); box(g, lit, x - 1, y, w + 1, 2)
    const top = Math.floor(r(i, 15) * 4)
    if (top === 0) { // a water tank on its stand
      box(g, dark, x + 5, y - 2, 11, 2)
      box(g, INK, x + 6, y - 9, 9, 7); box(g, INK, x + 8, y - 11, 5, 2); box(g, '#4a4541', x + 7, y - 9, 1, 7); box(g, '#36312e', x + 6, y - 6, 9, 1)
    } else if (top === 1) { // washing on a line
      box(g, INK, x + 3, y - 8, 1, 8); box(g, INK, x + 22, y - 8, 1, 8); box(g, INK, x + 3, y - 7, 20, 1)
      ;['#d9c49a', '#a8452f', '#5c7d74', '#d9a03f'].forEach((col, n) => box(g, col, x + 5 + n * 4, y - 6, 3, n % 2 ? 5 : 3))
    } else if (top === 2) { // the stairs up to the roof, and an aerial
      box(g, wall, x + w - 15, y - 9, 12, 9); box(g, lit, x + w - 16, y - 10, 13, 1); box(g, dark, x + w - 5, y - 9, 2, 9); box(g, '#3b2018', x + w - 12, y - 6, 4, 6)
      box(g, INK, x + 6, y - 11, 1, 11); box(g, INK, x + 3, y - 10, 7, 1); box(g, INK, x + 4, y - 7, 5, 1)
    }
    for (let b = 6; b < h - 12; b += 9)
      for (let a = 4; a < w - 7; a += 7) {
        const on = r(i * 7 + a, b) > 0.62
        box(g, dark, x + a - 1, y + b - 1, 5, 6); box(g, on ? '#ffc861' : '#3f2219', x + a, y + b, 3, 4)
        if (on) box(g, '#ffe5a0', x + a, y + b, 1, 2)
        box(g, lit, x + a - 1, y + b + 5, 5, 1)
      }
    // At the bottom a shop with its lights on, or a closed shutter.
    const fy = H - 12, open = r(i, 16) > 0.5
    box(g, INK, x + 4, fy, w - 10, 9)
    box(g, open ? '#e8a548' : '#6f625a', x + 5, fy + 1, w - 12, 8)
    if (open) for (let a = 7; a < w - 9; a += 4) box(g, a % 3 ? '#8a3a28' : '#5e6b45', x + a, fy + 5, 2, 4)
    else for (let b = 2; b < 9; b += 2) box(g, '#544942', x + 5, fy + b, w - 12, 1)
    for (let a = 3; a < w - 5; a += 2) box(g, (a >> 1) % 2 ? '#c9b48e' : ['#9c3b2a', '#47724a', '#b97f27'][i % 3], x + a, fy - 1, 2, 2)
    x += w + (r(i, 13) > 0.6 ? 5 : 0)
  }
  box(g, '#4a372d', 0, H - 3, W, 3); box(g, '#75594a', 0, H - 3, W, 1)
  // Poles and the wires that hang between them.
  for (let x = 38; x < W + 80; x += 82) {
    box(g, INK, x, H - 47, 1, 45); box(g, INK, x - 4, H - 45, 9, 1)
    for (const e of [-4, 4]) for (let q = 0; q < 82; q++) box(g, '#1a0f0baa', x + e - q, H - 44 + Math.round((q * (82 - q)) / 290), 1, 1)
  }
  return c
}

/** The evening sun, with a soft ring of light around it. */
export function drawSun(): HTMLCanvasElement {
  const R = 30, [c, g] = canvas(R * 2, R * 2)
  for (let y = 0; y < R * 2; y++)
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R)
      if (d < 15) box(g, d < 11 ? '#ffe09a' : '#ffcf74', x, y, 1, 1)
      else if (d < R && hash(x, y) > (d - 15) / 15) box(g, '#ffcf742e', x, y, 1, 1)
    }
  return c
}
