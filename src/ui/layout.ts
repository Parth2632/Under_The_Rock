/** Works out where everything goes for one window size. No page access here, so it is easy to test. */

export const STAGE_WIDTH = 390
/** The drawing is 844 tall, but its last 44 are plain rock that the answer bar can cover. */
const STAGE_HEIGHT = 800
const HEADER = 60
const SIGN_TOP = 68
export const BAR = 128
const ONE_ROW = 74, SIDE_LETTERS = 18 // px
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
  /** phone: one strip. side: a phone on its side, with the question beside the cave. roomy: the same order, centred in a scene that fills the window. */
  view: 'phone' | 'side' | 'roomy'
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
  /** Top of the sign, in the drawing's units. */
  signTop: number
  /** How much bigger the answer box and its buttons are on a big screen. */
  barSize: number
  /** The answer box and all its buttons fit on one line. */
  oneRow: boolean
}

const between = (low: number, v: number, high: number) => Math.min(high, Math.max(low, v))

export function layoutFor({ width, full, height, keyboard, big }: Room): Layout {
  const scale = Math.min(width / STAGE_WIDTH, full / STAGE_HEIGHT)
  const cave = STAGE_WIDTH * scale
  if (!big && width >= 560 && width > full) {
    const edge = width >= 780 ? 52 : 24 // long phones have a camera or rounded corners here
    const columnX = Math.round(edge + cave + 20), columnWidth = width - edge - columnX
    const text = SIDE_LETTERS / (QUESTION_SIZE * scale), top = keyboard ? 6 : 48
    const oneRow = keyboard || columnWidth >= 480
    const room = (bar: number) => Math.round((height - bar - top - 10) / (scale * text))
    return { view: 'side', scale, width, stageX: edge, columnX, columnWidth, barTop: height - (oneRow ? ONE_ROW : BAR), signMax: room(oneRow ? ONE_ROW : BAR), toldMax: room(ONE_ROW), text, signTop: top / scale, oneRow, barSize: 1 }
  }
  if (!big || width < 560) {
    const signMax = Math.round((height - BAR) / scale - HEADER - 12)
    // On a short phone the cave is narrower than the screen, so rock fills both sides and the sign is wider.
    return { view: 'phone', scale, width, stageX: (width - cave) / 2, columnX: (width * 32) / STAGE_WIDTH, columnWidth: (width * 326) / STAGE_WIDTH, barTop: height - BAR, signMax, toldMax: signMax, text: 1, signTop: SIGN_TOP, oneRow: false, barSize: 1 }
  }

  const letters = between(20, 23 * scale, 28)
  const text = letters / (QUESTION_SIZE * scale)
  const columnWidth = Math.round(Math.min(letters * 28, width - 48))
  const barSize = between(1, letters / 21, 1.35)
  const barTop = Math.round(height - BAR * barSize - (keyboard ? 4 : 16))
  const room = (bottom: number) => Math.round((bottom - SIGN_TOP * scale - 20) / (scale * text))
  return {
    view: 'roomy', scale, width, stageX: (width - cave) / 2, columnX: (width - columnWidth) / 2, columnWidth,
    barTop, signMax: room(barTop), toldMax: room(height - 84 * barSize), text, signTop: SIGN_TOP, oneRow: false, barSize,
  }
}
