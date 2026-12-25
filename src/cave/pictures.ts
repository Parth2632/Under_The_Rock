import type { PictureName } from '../day/types'

/**
 * Chalk drawings, each about 48 x 48 around the middle (0, 0).
 * They take their colour from `color`, so chalk can turn into a topic's colour.
 */
const line = (d: string) => `<path d="${d}" fill="none"/>`
const shape = (d: string) => `<path d="${d}" fill="currentColor" fill-opacity=".24"/>`
const dot = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" fill-opacity=".24"/>`

export const PICTURE_ART: Record<PictureName, string> = {
  letter: shape('M-23 -14 L22 -16 L23 14 L-22 16 Z') + line('M-23 -14 L1 5 L22 -16') + line('M-22 16 L-7 -1 M23 14 L8 -2'),
  monument: shape('M-22 22 V-6 H-13 V22 Z M13 22 V-6 H22 V22 Z M-13 22 V-2 C-13 -20 -4 -17 0 -24 C4 -17 13 -20 13 -2 V22 Z') + line('M-6 22 V8 C-6 1 -2 1 0 -3 C2 1 6 1 6 8 V22') + line('M-17.5 -6 V-13 M17.5 -6 V-13 M-25 22 H25'),
  coin: dot(0, 0, 22) + line('M-9 -12 H10 M-9 -5 H10 M-9 -12 C6 -13 6 2 -8 2 L6 14'),
  wave: shape('M-24 8 C-24 -14 -8 -22 6 -16 C16 -11 15 1 7 1 C2 1 1 -5 5 -7 C-5 -9 -8 3 2 8 C9 11 17 9 24 5 V13 C10 20 -8 14 -24 18 Z') + line('M-22 24 C-12 19 -4 27 6 23 S18 20 24 22'),
  parliament: shape('M-24 -4 H24 V-9 H-24 Z M-25 21 H25 V16 H-25 Z M-10 -9 C-10 -20 10 -20 10 -9 Z') + line('M-20 -4 V16 M-12 -4 V16 M-4 -4 V16 M4 -4 V16 M12 -4 V16 M20 -4 V16 M0 -17 V-24'),
  rocket: shape('M0 -24 C10 -14 10 0 7 11 H-7 C-10 0 -10 -14 0 -24 Z') + shape('M-8 0 L-16 12 L-7 11 M8 0 L16 12 L7 11') + line('M-4 15 L-6 22 M0 15 V25 M4 15 L6 22') + dot(0, -8, 3.5),
  flask: shape('M-14 9 H14 L19 18 C20 21 18 23 15 23 H-15 C-18 23 -20 21 -19 18 Z') + line('M-6 -21 V-5 L-19 18 M6 -21 V-5 L19 18 M-9 -21 H9') + dot(-4, 1, 2.2) + dot(4, -7, 1.6) + line('M-24 -8 L-18 -6 M24 -8 L18 -6 M-20 -20 L-15 -15 M20 -20 L15 -15'),
  gavel: shape('M-20 -9 L-5 -23 L5 -12 L-10 2 Z') + shape('M-22 15 H6 V22 H-22 Z') + line('M0 -7 L22 14 M-23 -6 L-8 5 M-8 -25 L8 -11'),
  safe: shape('M-22 -20 H22 V18 H-22 Z') + dot(0, -1, 10) + line('M0 -11 V9 M-10 -1 H10 M-16 18 V23 M16 18 V23 M17 -7 V6'),
  speech: shape('M-24 -20 H8 V0 H-8 L-16 8 L-15 0 H-24 Z') + shape('M-2 6 H24 V22 H16 L18 28 L9 22 H-2 Z') + line('M-18 -13 H2 M-18 -7 H-4 M4 12 H18 M4 17 H13'),
  ballot: shape('M-21 0 H21 V22 H-21 Z') + line('M-9 0 H9') + shape('M-9 -4 V-24 H9 V-4') + line('M-5 -14 L-1 -10 L6 -19 M-24 0 H-12 M24 0 H12'),
  planets: dot(-3, 0, 12) + line('M-14 6 C-28 14 -22 17 -3 9 C16 1 24 -8 9 -5') + dot(18, -18, 4) + dot(-19, -17, 2.5) + dot(17, 17, 3) + line('M2 -22 V-18 M0 -20 H4 M-14 20 V24 M-16 22 H-12'),
  calendar: shape('M-22 -17 H22 V22 H-22 Z') + line('M-22 -7 H22 M-11 -23 V-12 M11 -23 V-12') + line('M-13 1 H-9 M-2 1 H2 M9 1 H13 M-13 8 H-9 M-2 8 H2 M-13 15 H-9 M-2 15 H2') + dot(11, 11.5, 5),
}
