import type { Topic } from '../day/types'
import { TOPIC_LOOKS } from '../ui/topics'

/**
 * Each kind of news has its own room in the cave: its own colour of paper rock, and a few paper things standing in it.
 * The rock is recoloured once, between two questions. Nothing here runs while the cave moves.
 */

/** Hue, and how strong the colour is next to the purple. */
const ROOMS: Record<Topic, [hue: number, strength: number]> = {
  Fun: [14, 1.15], India: [172, 1.05], 'Money and you': [98, 0.85], World: [212, 1.15],
  'Politics and civics': [334, 1], 'Science and tech': [252, 1.2], 'This day in history': [34, 1.05],
}

const parse = (hex: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const top = Math.max(r, g, b), low = Math.min(r, g, b), gap = top - low, l = (top + low) / 2
  if (!gap) return [0, 0, l]
  const h = top === r ? ((g - b) / gap + 6) % 6 : top === g ? (b - r) / gap + 2 : (r - g) / gap + 4
  return [h * 60, gap / (1 - Math.abs(2 * l - 1)), l]
}
const toHex = (h: number, s: number, l: number): string => {
  const part = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${part(0)}${part(8)}${part(4)}`
}

/** Purple paper takes the room's colour and keeps how light it is. Every other colour stays. */
export function recolour(hex: string, topic: Topic): string {
  const [h, s, l] = parse(hex)
  if (h < 250 || h > 275 || s > 0.7) return hex
  const [hue, strength] = ROOMS[topic]
  return toHex(hue, Math.min(1, s * strength), l)
}

/** The scene's own parts, then the parts big screens repeat with <use>: a copy only knows what is inside it. The sky is left alone. */
const PAPER = ['.scene svg:not([data-behind]) ', ':is(#boulder-a,#boulder-b,#boulder-c) ', '#floor']

/** One small style sheet that recolours the whole drawing at once. */
export function roomCss(scene: string, topic: Topic | null): string {
  if (!topic) return ''
  const rule = (kind: string, from: string, to: string) => `${PAPER.map((part) => `${part}[${kind}="${from}"]`).join()}{${kind}:${to}}`
  return [...new Set(scene.match(/#[0-9a-f]{6}\b/gi))].map((from) => {
    const to = recolour(from.toLowerCase(), topic)
    return to === from.toLowerCase() ? '' : rule('fill', from, to) + rule('stroke', from, to)
  }).join('')
}

/** Colours for the header, floor and buttons, so they belong to the same room. */
export function roomLook(topic: Topic | null) {
  const tint = (hex: string) => (topic ? recolour(hex, topic) : hex)
  return { '--deep': tint('#1a0f30'), '--ground': tint('#241640'), '--button': topic ? TOPIC_LOOKS[topic].band : '#54358a', '--low': tint('#120828') }
}

// ---- Paper things. Each stands on (0, 0), about 60 wide and 65 tall, in three tones of its topic. ----
// No party symbols: no lamps, clocks, kites, flowers, boats, bicycles, books, hands or animals.

const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const line = (d: string, colour: string, width = 2.5) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

type Tones = { band: string; card: string; light: string }
const THINGS: Record<Topic, (t: Tones) => [string, string]> = {
  Fun: ({ band, card, light }) => [
    // a party hat
    p('M-22 0 L0 -58 L2 0 Z', light) + p('M2 0 L0 -58 L23 -2 Z', band) + p('M-16 -16 L10 -30 L13 -23 L-19 -7 Z', card) + dot(0, -60, 7, card),
    // a present
    p('M-26 0 L-25 -32 L2 -31 L1 1 Z', light) + p('M1 1 L2 -31 L27 -33 L26 -1 Z', band) + p('M-29 -31 L-28 -42 L30 -43 L29 -32 Z', card) + p('M-5 0 L-4 -42 L5 -42 L4 0 Z', card) + p('M0 -42 L-18 -57 L-20 -45 Z M0 -42 L17 -58 L20 -46 Z', light),
  ],
  India: ({ band, card, light }) => [
    // a highway milestone
    p('M-22 0 L-21 -44 L-12 -60 L4 -64 L3 1 Z', card) + p('M3 1 L4 -64 L15 -58 L22 -42 L23 -1 Z', '#a9d8cc') + p('M-21 -44 L-12 -60 L4 -64 L15 -58 L22 -42 L3 -40 Z', '#ffd257') + line('M-13 -28 H13 M-9 -18 H9', band, 3.5),
    // a steel lunch box with three floors
    line('M-21 -4 V-54 C-21 -66 21 -66 21 -54 V-4', light, 3.5) + p('M-23 0 L-22 -16 L22 -17 L23 -1 Z', card) + p('M-22 -18 L-21 -33 L21 -34 L22 -19 Z', light) + p('M-21 -35 L-20 -49 L20 -50 L21 -36 Z', card) + p('M5 0 L5 -16 L22 -17 L23 -1 Z M5 -35 L5 -49 L20 -50 L21 -36 Z', '#a9d8cc') + p('M5 -18 L5 -33 L21 -34 L22 -19 Z', band),
  ],
  'Money and you': ({ band, card, light }) => [
    // piles of coins
    [[-20, 4], [2, 7], [23, 3]].map(([x, n]) => Array.from({ length: n }, (_, i) => p(`M${x - 11} ${-i * 7.5} L${x - 10} ${-i * 7.5 - 6.5} L${x + 11} ${-i * 7.5 - 7} L${x + 10} ${-i * 7.5 - 0.5} Z`, i % 2 ? '#ffd257' : '#e0a93a')).join('')).join(''),
    // a clay money pot
    p('M-28 -22 L-20 -42 L-6 -50 L4 -50 L2 1 L-18 -1 Z', light) + p('M2 1 L4 -50 L18 -43 L28 -24 L18 -2 Z', band) + p('M-6 -49 L-5 -58 L6 -59 L6 -49 Z', card) + line('M-11 -34 L9 -36', '#241640', 4.5) + line('M-23 -18 L-12 -14 L0 -18 L12 -14 L23 -18', card),
  ],
  World: ({ band, card, light }) => [
    // a globe on its stand
    dot(0, -36, 23, light) + p('M0 -59 A23 23 0 0 1 0 -13 L5 -36 Z', '#4a94da') + p('M-17 -46 L-5 -53 L2 -44 L-6 -36 L-14 -36 Z M4 -33 L15 -36 L13 -22 L5 -19 Z', '#8ed5b2') + line('M-12 -61 C-36 -44 -26 -10 2 -9 C12 -9 20 -13 24 -19', card, 3.5) + p('M-14 0 L-3 -10 L6 -10 L16 0 Z', card),
    // a suitcase that has been around
    line('M-9 -42 V-53 H9 V-42', card, 4) + p('M-29 0 L-28 -41 L3 -42 L2 1 Z', light) + p('M2 1 L3 -42 L29 -43 L30 -1 Z', '#4a94da') + p('M-19 -30 L-7 -33 L-4 -22 L-16 -19 Z', '#ffd257') + dot(15, -14, 7, card) + p('M8 -36 L21 -35 L20 -28 L9 -28 Z', '#ff8f6b') + line('M-16 -9 H-4', band, 3.5),
  ],
  'Politics and civics': ({ band, card, light }) => [
    // a voting box
    p('M-8 -40 L-6 -62 L11 -60 L9 -40 Z', '#ffffff') + line('M-2 -53 L1 -49 L7 -56', band, 3) + p('M-28 0 L-27 -38 L3 -39 L2 1 Z', light) + p('M2 1 L3 -39 L28 -40 L29 -1 Z', band) + p('M-31 -37 L-30 -45 L31 -46 L30 -38 Z', card) + line('M-10 -41.500 H12', '#241640', 3.5),
    // office files tied with string
    [['#f3c98b', -29, 28, 0], [card, -25, 30, -11], [light, -30, 25, -22], ['#f3c98b', -26, 29, -33]].map(([c, a, b, y]) => p(`M${a} ${y} L${Number(a) + 1} ${Number(y) - 10} L${b} ${Number(y) - 11} L${b} ${Number(y) - 1} Z`, String(c))).join('') + line('M-8 1 V-45 M-8 -45 L-16 -53 M-8 -45 L0 -54', band, 3.5),
  ],
  'Science and tech': ({ band, card, light }) => [
    // a telescope
    line('M0 -30 L-17 0 M0 -30 L17 0 M0 -30 V-3', card, 4) + p('M-27 -31 L-22 -21 L20 -42 L14 -55 Z', light) + p('M-24 -26 L-22 -21 L20 -42 L17 -48 Z', band) + p('M13 -58 L22 -39 L30 -43 L21 -62 Z', card) + dot(0, -31, 5, '#ffd257'),
    // a small rover
    p('M-26 -14 L-24 -29 L3 -30 L3 -13 Z', light) + p('M3 -13 L3 -30 L25 -31 L27 -15 Z', band) + p('M-31 -31 L-28 -37 L16 -38 L19 -32 Z', '#7fd6ee') + line('M12 -36 V-54', card, 3.5) + p('M3 -52 L4 -63 L21 -64 L22 -53 Z', card) + dot(9, -58, 2.6, '#241640') + dot(17, -58.5, 2.6, '#241640') + [-20, 0, 20].map((x) => dot(x, -7, 7.5, '#120828') + dot(x, -7, 3, card)).join(''),
  ],
  'This day in history': ({ band, card, light }) => [
    // what is left of a pillar
    p('M-24 0 L-23 -8 L24 -9 L25 -1 Z', card) + p('M-17 -9 L-16 -49 L-7 -57 L2 -50 L1 -8 Z', light) + p('M1 -8 L2 -50 L9 -60 L17 -47 L18 -9 Z', '#c98f3a') + line('M-9 -13 V-45 M9 -13 V-44', band, 3),
    // a curled-up fossil in stone
    p('M-31 0 L-29 -31 L-13 -52 L12 -54 L29 -36 L32 -2 Z', '#c98f3a') + p('M-31 0 L-29 -31 L-13 -52 L-4 -53 L-10 0 Z', light) + line('M18 -8 C-20 -2 -26 -36 0 -42 C22 -44 24 -14 4 -15 C-10 -16 -9 -32 2 -31 C9 -30 8 -23 3 -24', card, 5) + line('M-17 -20 L-11 -21 M-12 -35 L-7 -31 M3 -42 L3 -36 M19 -30 L13 -28 M15 -14 L11 -18', band),
  ],
}

/** Inside the cave for phones. Outside the middle column for bigger screens, where the answer box would cover them. */
export function propsFor(topic: Topic | null): string {
  if (!topic) return ''
  const [left, right] = THINGS[topic](TOPIC_LOOKS[topic])
  const place = (kind: string, x: number, y: number, size: number, art: string) =>
    `<g class="prop ${kind}" transform="translate(${x} ${y}) scale(${size})"><ellipse cx="3" cy="1" rx="34" ry="5" fill="#0d061f" opacity=".45"/>${art}</g>`
  return place('inner', 56, 708, 1, left) + place('inner', 334, 710, 1, right) + place('outer', -262, 722, 2, left) + place('outer', 652, 722, 2, right)
}
