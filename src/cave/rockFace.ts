/**
 * Scenery for tablets and computers: rock on both sides of the cave, and more sky and land for the launch.
 * Phones never load it into the page, so they have no extra shapes to draw.
 */

const LEFT = -1100, RIGHT = 1490 // how far the scenery reaches, in the drawing's own units
const TOP = -60, BOTTOM = 900
const CELL = 62
const COLOURS = ['#271842', '#2b1b48', '#301e4e', '#342153', '#382459', '#3d2860', '#422c66', '#48306c', '#4d3473']

/** The same "random" number every time for the same spot, so the rock never changes shape. */
const noise = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return v - Math.floor(v)
}

/** Folded-paper rock from `from` to `to`. Its corners never go outside those two lines. */
function slabOfRock(from: number, to: number, shapes: Map<string, string>): void {
  const columns = Math.round((to - from) / CELL), rows = Math.round((BOTTOM - TOP) / CELL)
  // The edge next to the cave zigzags away from it, so it looks torn and hides the old straight edge.
  const sway = (c: number, r: number): number => {
    if (c === 0) return noise(c, r, from) * 34
    if (c === columns) return noise(c, r, from) * -34
    return (noise(c, r, from) - 0.5) * CELL * 0.8
  }
  const corner = (c: number, r: number): string => {
    const x = from + ((to - from) * c) / columns + sway(c, r)
    const y = TOP + ((BOTTOM - TOP) * r) / rows + (noise(r, c, to) - 0.5) * CELL * 0.8
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  const fold = (a: string, b: string, c: string, shade: number) => {
    const colour = COLOURS[Math.floor(shade * COLOURS.length)]
    shapes.set(colour, `${shapes.get(colour) ?? ''}M${a}L${b}L${c}Z`)
  }
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const a = corner(c, r), b = corner(c + 1, r), d = corner(c, r + 1), e = corner(c + 1, r + 1)
      const flip = noise(c, r, 9) > 0.5
      fold(a, b, flip ? d : e, noise(c, r, from + 1))
      fold(flip ? b : a, d, e, noise(c, r, from + 2))
    }
  }
}

/** One shape per colour, which is far quicker to draw than one per fold. */
export function rockFace(): string {
  const shapes = new Map<string, string>()
  slabOfRock(LEFT, 14, shapes)
  slabOfRock(376, RIGHT, shapes)
  return [...shapes].map(([colour, d]) => `<path d="${d}" fill="${colour}" stroke="${colour}"></path>`).join('')
}

/** Repeats a part to both sides. Every other copy is a mirror image, so the edges always meet. */
function repeat(id: string, left: number, right: number, times: number): string {
  const width = right - left
  let copies = ''
  for (let i = 1; i <= times; i++) {
    for (const move of [-i * width, i * width]) {
      const place = i % 2 ? `translate(${left + right + move} 0) scale(-1 1)` : `translate(${move} 0)`
      copies += `<use href="#${id}" transform="${place}"></use>`
    }
  }
  return copies
}

const boulder = (id: string, x: number, y = 0): string => `<use href="#${id}" transform="translate(${x} ${y})"></use>`

/** The scene with its scenery carried on past both edges. Every moving part stays the same. */
export function widen(scene: string): string {
  const page = new DOMParser().parseFromString(`<body>${scene}</body>`, 'text/html')
  const find = (selector: string): Element => {
    const el = page.querySelector(selector)
    if (!el) throw new Error(`The cave drawing has no ${selector}`)
    return el
  }
  const sky = find('[data-sky]')
  sky.setAttribute('x', String(LEFT))
  sky.setAttribute('width', String(RIGHT - LEFT))
  for (const id of ['stars', 'clouds', 'far-land', 'near-land']) find(`#${id}`).insertAdjacentHTML('afterend', repeat(id, -60, 450, 2))
  // A thin outline in the same colour closes the hairline gap between copies.
  find('#floor').setAttribute('stroke', '#241640')
  find('#floor').insertAdjacentHTML('afterend', repeat('floor', -5, 395, 3))

  const rocks = find('svg[data-near] > g')
  find('#boulder-a').insertAdjacentHTML('beforebegin', rockFace())
  rocks.insertAdjacentHTML('beforeend', [
    boulder('boulder-b', -470), boulder('boulder-a', -330, 12), boulder('boulder-c', -610, 6), boulder('boulder-a', -760, 4),
    boulder('boulder-a', 480, 6), boulder('boulder-c', 420, 10), boulder('boulder-b', 540), boulder('boulder-a', 930, 8), boulder('boulder-c', 860, 4),
  ].join(''))
  return page.body.innerHTML
}
