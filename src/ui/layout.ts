/** Works out where everything goes for one window size. No page access here, so it is easy to test. */

export const STAGE_WIDTH = 390
/** The drawing is 844 tall, but its last 44 are plain rock that the answer bar can cover. */
const STAGE_HEIGHT = 800
const HEADER = 60
const SIGN_TOP = 68
export const BAR = 128
const QUESTION_SIZE = 22 // px, on a phone at its normal size

export interface Room {
  width: number
  /** Window height without the keyboard. */
  full: number
  /** Height that can be seen now. */
  height: number
  keyboard: boolean
  /** Tall enough for a tablet or computer layout. */
  big: boolean
}
export interface Layout {
  /** phone: one strip. roomy: the same order, centred in a scene that fills the window. */
  view: 'phone' | 'roomy'
  scale: number
  width: number
  stageX: number
  /** The column that holds the question, the answer box and the results. */
  columnX: number
  columnWidth: number
  barTop: number
  /** Tallest the sign can be, in its own units: while asking, and once the answer is out. */
  signMax: number
  toldMax: number
  /** Extra text size on the sign, so words stay a good size when the cave is small or huge. */
  text: number
}

const between = (low: number, v: number, high: number) => Math.min(high, Math.max(low, v))

export function layoutFor({ width, full, height, keyboard, big }: Room): Layout {
  const scale = Math.min(width / STAGE_WIDTH, full / STAGE_HEIGHT)
  const cave = STAGE_WIDTH * scale
  if (!big || width < 560) {
    const signMax = Math.round((height - BAR) / scale - HEADER - 12)
    return { view: 'phone', scale, width: Math.round(cave), stageX: 0, columnX: 0, columnWidth: Math.round(cave), barTop: height - BAR, signMax, toldMax: signMax, text: 1 }
  }

  const letters = between(20, 23 * scale, 28)
  const text = letters / (QUESTION_SIZE * scale)
  const columnWidth = Math.round(Math.min(letters * 28, width - 48))
  const barTop = Math.round(height - BAR - (keyboard ? 4 : 16))
  const room = (bottom: number) => Math.round((bottom - SIGN_TOP * scale - 20) / (scale * text))
  return {
    view: 'roomy', scale, width, stageX: (width - cave) / 2, columnX: (width - columnWidth) / 2, columnWidth,
    barTop, signMax: room(barTop), toldMax: room(height - 84), text,
  }
}
