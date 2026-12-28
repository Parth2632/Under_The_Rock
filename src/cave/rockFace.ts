/**
 * Scenery past the cave's edges: rock on both sides, and more sky and land for the launch.
 * Phones load only a little of it, so they have few extra shapes to draw.
 */

/** How far the scenery reaches past each edge of the cave, in the drawing's own units. */
const FAR = 1100
export const NEAR = 260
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
      // The torch is in the cave, so rock near it is lighter. Folds that face up catch a little more.
      const near = 1 - Math.abs((from < 0 ? to : from) - (from + ((c + .5) * (to - from)) / columns)) / (to - from)
      const lit = (up: number, n: number) => Math.min(.999, Math.max(0, near ** 1.6 * .62 + up + noise(c, r, from + n) * .3))
      fold(a, b, flip ? d : e, lit(.12, 1))
      fold(flip ? b : a, d, e, lit(0, 2))
    }
  }
}

/** One shape per colour, which is far quicker to draw than one per fold. */
export function rockFace(reach = FAR): string {
  const shapes = new Map<string, string>()
  slabOfRock(-reach, 14, shapes)
  slabOfRock(376, 390 + reach, shapes)
  return [...shapes].map(([colour, d]) => `<path d="${d}" fill="${colour}" stroke="${colour}"></path>`).join('')
}

/** The wall behind the sign-in page: the same folded rock, lit in the middle, with a few boulders on the floor. */
export function caveWall(scene: string): string {
  const WIDE = 1600, TALL = 1000, SIZE = 90, columns = Math.round(WIDE / SIZE), rows = Math.round(TALL / SIZE)
  const colours = ['#1a0f30', '#201439', ...COLOURS, '#54347f', '#62408f']
  const shapes = new Map<string, string>()
  const corner = (c: number, r: number): [number, number] => [(c + (noise(c, r, 3) - .5) * .8) * WIDE / columns, (r + (noise(r, c, 5) - .5) * .8) * TALL / rows]
  const fold = (points: [number, number][], up: number) => {
    const x = (points[0][0] + points[1][0] + points[2][0]) / 3, y = (points[0][1] + points[1][1] + points[2][1]) / 3
    const near = Math.max(0, 1 - Math.hypot((x - WIDE / 2) / 760, (y - TALL * .4) / 640))
    const colour = colours[Math.floor(Math.min(.999, near * .75 + up + noise(x, y, 1) * .2) * colours.length)]
    shapes.set(colour, `${shapes.get(colour) ?? ''}M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`)
  }
  for (let c = -1; c <= columns; c++) for (let r = -1; r <= rows; r++) {
    const a = corner(c, r), b = corner(c + 1, r), d = corner(c, r + 1), e = corner(c + 1, r + 1), flip = noise(c, r, 9) > .5
    fold([a, b, flip ? d : e], .1)
    fold([flip ? b : a, d, e], 0)
  }
  const stones = ['a', 'b', 'c'].map((name) => scene.match(new RegExp(`<g id="boulder-${name}">.*?</g>`, 's'))?.[0].replace(/ id="[^"]*"/, '') ?? '')
  // Which boulder, where it stands, how big. The middle four are the ones a phone shows.
  const put = ([[0, 40, 2.2], [1, 330, 1.9], [2, 470, 1.6], [0, 575, 1.7], [2, 735, 1.3], [2, 905, 1.1], [1, 1010, 1.8], [0, 1180, 1.7], [2, 1330, 1.7], [1, 1510, 2.3]] as const)
    .map(([n, x, size]) => `<g transform="translate(${x} 964) scale(${size}) translate(${-[65, 343, 235][n]} -708)">${stones[n]}</g>`).join('')
  return `<svg viewBox="0 0 ${WIDE} ${TALL}" preserveAspectRatio="xMidYMax slice" stroke-width=".8">${[...shapes].map(([colour, d]) => `<path d="${d}" fill="${colour}" stroke="${colour}"/>`).join('')}${put}<path d="M-9 950 90 938 240 952 410 936 590 950 700 938 830 952 960 937 1110 950 1290 938 1450 952 1609 938V1009H-9Z" fill="#241640"/></svg>`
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
export function widen(scene: string, reach = FAR): string {
  const far = reach > NEAR
  const page = new DOMParser().parseFromString(`<body>${scene}</body>`, 'text/html')
  const find = (selector: string): Element => {
    const el = page.querySelector(selector)
    if (!el) throw new Error(`The cave drawing has no ${selector}`)
    return el
  }
  const sky = find('[data-sky]')
  sky.setAttribute('x', String(-reach))
  sky.setAttribute('width', String(390 + 2 * reach))
  for (const id of ['stars', 'clouds', 'far-land', 'near-land']) find(`#${id}`).insertAdjacentHTML('afterend', repeat(id, -60, 450, far ? 2 : 1))
  // A thin outline in the same colour closes the hairline gap between copies.
  find('#floor').setAttribute('stroke', '#241640')
  find('#floor').insertAdjacentHTML('afterend', repeat('floor', -5, 395, far ? 3 : 1))

  // Only big screens need the long rays. On a phone they would make the sky far bigger than the screen.
  if (far) find('[data-rays] path').setAttribute('transform', 'translate(300 230) scale(2.5) translate(-300 -230)')

  const rocks = find('svg[data-near] > g')
  find('#boulder-a').insertAdjacentHTML('beforebegin', rockFace(reach))
  rocks.insertAdjacentHTML('beforeend', (far ? [
    boulder('boulder-b', -470), boulder('boulder-a', -330, 12), boulder('boulder-c', -610, 6), boulder('boulder-a', -760, 4),
    boulder('boulder-a', 480, 6), boulder('boulder-c', 420, 10), boulder('boulder-b', 540), boulder('boulder-a', 930, 8), boulder('boulder-c', 860, 4),
  ] : [boulder('boulder-b', -470), boulder('boulder-a', 480, 6)]).join(''))
  return page.body.innerHTML
}
