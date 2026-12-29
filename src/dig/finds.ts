import { box, canvas, hash } from './pixels'

type Find = [depth: number, name: string, phrase: string]
/** What lies in the rock: how news reached people, older and older the deeper you dig. [metres in a day of 3 stories, name, name in a sentence] */
const FINDS: Find[] = [
  [14, 'Phone', 'a phone'],
  [38, 'TV', 'a TV'],
  [64, 'Radio', 'a radio'],
  [92, 'Newspaper', 'a newspaper'],
  [124, 'Telegram', 'a telegram'],
  [158, 'Letter block', 'a printing block'],
  [192, 'News drum', 'a news drum'],
  [228, 'Pigeon post', 'a pigeon with a letter'],
  [264, 'Stone tablet', 'a stone tablet'],
  [292, 'Cave art', 'a cave painting'],
]

/** A longer day goes deeper, and the same ten finds lie further apart, so the last one is always near the bottom. */
export const findsOf = (stories: number): Find[] => FINDS.map(([at, ...names]) => [Math.round((at * stories) / 3), ...names])

type Brush = (col: string, x: number, y: number, w: number, h: number) => void
export const PIC: ((b: Brush) => void)[] = [
  // each find, drawn in a box 20 wide and 16 high
  b => {
    b('#1c1512', 5, 0, 10, 16)
    b('#6fc7d8', 6, 2, 8, 11)
    b('#fff8e4', 7, 5, 6, 2)
    b('#fff8e4', 7, 9, 4, 2)
    b('#fff8e4', 9, 14, 2, 1)
    b('#e2402c', 12, -1, 5, 5)
    b('#fff', 14, 0, 1, 3)
  },
  b => {
    for (let i = 0; i < 4; i++) {
      b('#c9c2b4', 9 - i, 2 - i, 1, 1)
      b('#c9c2b4', 10 + i, 2 - i, 1, 1)
    }
    b('#5a2f18', 0, 3, 20, 12)
    b('#8d5128', 1, 4, 18, 10)
    b('#1f3a3b', 2, 5, 12, 8)
    b('#8fd0c4', 3, 6, 10, 6)
    b('#e6fff6', 4, 7, 3, 1)
    b('#ffc545', 16, 6, 2, 2)
    b('#ffc545', 16, 10, 2, 2)
    b('#3a1d0f', 3, 15, 2, 1)
    b('#3a1d0f', 15, 15, 2, 1)
  },
  b => {
    for (let i = 0; i < 6; i++) b('#c9c2b4', 15 + (i >> 1), 4 - i, 1, 1)
    b('#7c2417', 0, 5, 20, 11)
    b('#d1492f', 1, 6, 18, 9)
    b('#33130c', 2, 8, 7, 6)
    for (let i = 0; i < 3; i++) b('#a8735a', 3, 9 + i * 2, 5, 1)
    b('#f3dcab', 10, 8, 8, 3)
    b('#2a150c', 15, 8, 1, 3)
    b('#ffc545', 11, 12, 2, 2)
    b('#ffc545', 15, 12, 2, 2)
  },
  b => {
    b('#a98f63', 2, 1, 17, 15)
    b('#f1e4c3', 1, 0, 16, 15)
    b('#2a150c', 3, 2, 12, 2)
    b('#7a6a52', 3, 6, 6, 5)
    for (let i = 0; i < 4; i++) b('#9a8a6c', 10, 6 + i * 2, 5, 1)
    b('#9a8a6c', 3, 13, 9, 1)
  },
  b => {
    b('#9c7a34', 1, 3, 19, 13)
    b('#f4dc93', 0, 2, 19, 13)
    b('#b8392a', 0, 2, 19, 2)
    b('#5a4320', 3, 6, 5, 1)
    b('#5a4320', 9, 6, 2, 1)
    b('#5a4320', 12, 6, 4, 1)
    b('#5a4320', 3, 9, 2, 1)
    b('#5a4320', 6, 9, 6, 1)
    b('#5a4320', 3, 12, 4, 1)
    b('#3f7f8c', 13, 9, 4, 4)
  },
  b => {
    b('#4b5553', 3, 2, 15, 14)
    b('#aab6b1', 2, 1, 14, 13)
    b('#d7e0db', 2, 1, 14, 2)
    const c = '#1c2a2b'
    b(c, 8, 4, 2, 2)
    b(c, 7, 5, 1, 7)
    b(c, 10, 5, 1, 7)
    b(c, 6, 8, 1, 4)
    b(c, 11, 8, 1, 4)
    b(c, 8, 8, 2, 1)
  },
  b => {
    b('#5c1a10', 2, 4, 16, 11)
    b('#c23f27', 3, 4, 14, 10)
    for (let i = 0; i < 14; i++) b('#ffd57c', 3 + i, 6 + Math.abs((i % 6) - 3) * 2, 1, 1)
    b('#f6e8c6', 2, 2, 16, 3)
    b('#fffaf0', 4, 1, 12, 2)
    b('#b08040', 0, -2, 1, 1)
    for (let i = 0; i < 6; i++) {
      b('#c98f52', 1 + i, -1 + (i >> 1), 1, 1)
      b('#c98f52', 19 - i, -1 + (i >> 1), 1, 1)
    }
  },
  b => {
    b('#7d8a94', 3, 6, 11, 6)
    b('#7d8a94', 1, 5, 4, 3)
    b('#55616b', 5, 7, 7, 3)
    b('#a9b6bf', 12, 3, 5, 6)
    b('#a9b6bf', 11, 7, 4, 4)
    b('#4f9c86', 12, 7, 3, 1)
    b('#1c1512', 14, 4, 1, 1)
    b('#f0a23c', 17, 5, 2, 1)
    b('#e0704a', 8, 12, 1, 3)
    b('#e0704a', 11, 12, 1, 3)
    b('#fff8e4', 5, 12, 5, 3)
    b('#b8392a', 7, 13, 1, 1)
  },
  b => {
    b('#4d5b58', 4, 0, 12, 16)
    b('#4d5b58', 3, 2, 14, 14)
    b('#9aa9a2', 5, 1, 10, 14)
    b('#9aa9a2', 4, 3, 12, 12)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b('#3a4744', 5 + j * 3 - (i % 2), 4 + i * 2, 1 + ((i + j) % 2), 1)
  },
  b => {
    b('#8a5a3c', 0, 1, 20, 14)
    b('#a9714a', 1, 2, 18, 12)
    const c = '#4a160c'
    b(c, 3, 5, 2, 2)
    b(c, 3, 7, 1, 4)
    b(c, 2, 8, 4, 1)
    b(c, 2, 11, 1, 2)
    b(c, 4, 11, 1, 2)
    b(c, 6, 5, 1, 7)
    b(c, 10, 7, 6, 3)
    b(c, 10, 10, 1, 3)
    b(c, 15, 10, 1, 3)
    b(c, 16, 5, 2, 2)
    b(c, 16, 3, 1, 2)
    b(c, 18, 3, 1, 2)
  },
]

const kept = new Map<number, string>()
/** A find as a small picture for the end page: stained and chipped by its time in the ground. */
export function relic(i: number): string {
  const seen = kept.get(i)
  if (seen) return seen
  const [c, g] = canvas(22, 20)
  PIC[i]((col, a, b, w, h) => box(g, col, a + 1, b + 3, w, h))
  g.globalCompositeOperation = 'source-atop'
  g.fillStyle = '#4a2c1a4d'
  g.fillRect(0, 0, 22, 20)
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 22; x++) {
      const n = hash(x + i * 31, y) + y / 400
      if (n > 0.975) box(g, '#3a2114', x, y, 1, 1)
      else if (n < 0.03) box(g, '#a98660', x, y, 1, 1)
    }
  const url = c.toDataURL()
  kept.set(i, url)
  return url
}
