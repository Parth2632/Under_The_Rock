/**
 * The notes. All of them come from the five notes of Raag Bhupali (D E F# A B), so any two sound fine together,
 * whenever the player happens to crack a rock.
 */

/** One note for each of the seven cracks. The sixth leaves the tune hanging, and the seventh brings it home. */
export const TUNE = [74, 76, 78, 81, 83, 88, 86]
export const tuneSoFar = (solved: number): number[] => TUNE.slice(0, solved)

/** For a day with a missed question: the tune so far, then two steps home, an octave below the rocket's last note. */
export const softEnding = (solved: number): number[] => [...tuneSoFar(solved), TUNE[1], TUNE[0]]

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

/** Each voice plays one note again and again. The gaps don't divide into each other, so the pattern takes far too long to repeat for anyone to hear it. */
export interface Loop { midi: number; every: number; first: number }
export const LOOPS: Loop[] = [
  // From the start: a low, slow hum of a cave.
  { midi: 57, every: 9.7, first: 0.6 }, { midi: 62, every: 13.1, first: 4.2 }, { midi: 69, every: 17.3, first: 8.3 },
  // Then one more voice for each crack.
  { midi: 74, every: 19.1, first: 2.7 }, { midi: 66, every: 14.9, first: 6.1 }, { midi: 71, every: 21.7, first: 10.4 }, { midi: 78, every: 23.9, first: 5.3 },
  { midi: 64, every: 16.3, first: 11.9 }, { midi: 81, every: 27.1, first: 7.7 }, { midi: 83, every: 31.3, first: 13.6 },
]
const ALWAYS = 3

export interface Note { at: number; midi: number; loop: number }
/** Every note that starts from `from` up to, but not including, `to`. Times are in seconds. */
export function loopNotes(solved: number, from: number, to: number): Note[] {
  const notes: Note[] = []
  LOOPS.slice(0, ALWAYS + solved).forEach(({ midi, every, first }, loop) => {
    for (let k = Math.max(0, Math.ceil((from - first) / every)); first + k * every < to; k++) notes.push({ at: first + k * every, midi, loop })
  })
  return notes.sort((a, b) => a.at - b.at || a.loop - b.loop)
}
