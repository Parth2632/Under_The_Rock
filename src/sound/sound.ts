import { hz, loopNotes, softEnding, tuneSoFar } from './tune'

/**
 * All the game's sound, made in the browser as it plays. There are no audio files to download or license.
 * Nothing sounds before the player's first tap, and iPhones keep it quiet when their silent switch is on.
 */

export const SOUND_MODES = ['all', 'effects', 'off'] as const
export type SoundMode = (typeof SOUND_MODES)[number]
export const SOUND_NAMES = ['throw', 'hit', 'crack', 'miss', 'bats', 'knock', 'sign', 'hint', 'home', 'rumble', 'fall', 'count', 'liftoff', 'hush'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

export interface Sound {
  mode(): SoundMode
  setMode(mode: SoundMode): void
  play(name: SoundName): void
  /** How many are cracked. It sets how much of the tune is known, and how full the music is. */
  progress(solved: number): void
  /** Lowers the music while there is a story to read. */
  quiet(on: boolean): void
  /** Starts listening for the first tap. Returns a way to stop everything. */
  attach(): () => void
}

const KEY = 'utr:sound'
const MUSIC = 0.36, READING = 0.2 // how loud the music is
const AHEAD = 1.5 // seconds of music written in advance, so a busy phone doesn't drop notes
const SILENT = 0.0001 // a fade can't reach 0

interface Studio { ctx: AudioContext; fx: GainNode; music: GainNode; echo: GainNode; noise: AudioBuffer }

function build(Context: typeof AudioContext): Studio {
  const ctx = new Context()
  const gain = (value: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g }
  // The last step stops several sounds at once from ever getting too loud.
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -14; limit.knee.value = 10; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.2
  limit.connect(ctx.destination)
  const main = gain(0.8, limit)
  // A cave's echo: each repeat is quieter and duller than the last.
  const delay = ctx.createDelay(1), dull = ctx.createBiquadFilter()
  delay.delayTime.value = 0.31
  dull.type = 'lowpass'; dull.frequency.value = 1700
  delay.connect(dull); dull.connect(gain(0.36, delay)); dull.connect(gain(0.5, main))
  const echo = gain(1, delay), music = gain(0, main)
  music.connect(echo)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return { ctx, fx: gain(1, main), music, echo, noise }
}

/** Never quite the same twice, so a sound heard fifty times doesn't grate. Only for thuds: the tune stays in tune. */
const about = (v: number): number => v * (0.95 + Math.random() * 0.1)

/** A swell and a fade on one new gain. */
function shape({ ctx }: Studio, to: AudioNode[], at: number, loud: number, rise: number, lasts: number): GainNode {
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.exponentialRampToValueAtTime(loud, at + rise)
  g.gain.exponentialRampToValueAtTime(SILENT, at + lasts)
  to.forEach((n) => g.connect(n))
  return g
}
function tone(s: Studio, to: AudioNode, at: number, from: number, end: number, lasts: number, type: OscillatorType = 'sine') {
  const o = s.ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, at)
  if (end !== from) o.frequency.exponentialRampToValueAtTime(end, at + lasts * 0.8)
  o.connect(to); o.start(at); o.stop(at + lasts)
}
/** A small wooden thumb piano. */
function pluck(s: Studio, to: AudioNode[], midi: number, at: number, loud: number, lasts: number) {
  const f = hz(midi)
  tone(s, shape(s, to, at, loud, 0.006, lasts), at, f, f, lasts)
  tone(s, shape(s, to, at, loud * 0.16, 0.004, lasts * 0.25), at, f * 3.01, f * 3.01, lasts * 0.25)
}
/** The music's long, soft note. It comes in slowly, so it never startles. */
function hum(s: Studio, midi: number, at: number, loud: number) {
  const f = hz(midi)
  tone(s, shape(s, [s.music], at, loud, 0.9, 6), at, f, f, 6, 'triangle')
}
function thud(s: Studio, at: number, loud: number, from: number, lasts: number) { tone(s, shape(s, [s.fx], at, loud, 0.004, lasts), at, about(from), from * 0.4, lasts) }
/** Rushing air, grit or a roar, depending on the filter. */
function rush(s: Studio, at: number, loud: number, rise: number, lasts: number, kind: BiquadFilterType, from: number, end: number) {
  const n = s.ctx.createBufferSource(), f = s.ctx.createBiquadFilter()
  n.buffer = s.noise; n.loop = true
  n.playbackRate.value = about(1)
  f.type = kind; f.Q.value = 0.8
  f.frequency.setValueAtTime(about(from), at)
  f.frequency.exponentialRampToValueAtTime(end, at + lasts)
  n.connect(f); f.connect(shape(s, [s.fx], at, loud, rise, lasts))
  n.start(at); n.stop(at + lasts)
}
const pebbles = (s: Studio, at: number, many: number) => { for (let i = 0; i < many; i++) rush(s, at + 0.05 + i * about(0.055), 0.12 * (1 - i / (many + 2)), 0.002, 0.045, 'bandpass', 1500 + Math.random() * 1400, 1200) }

/** Every note up to now, quick and quiet, and the newest one long. */
const playTune = (s: Studio, at: number, solved: number) => tuneSoFar(solved).forEach((midi, i) => {
  const newest = i === solved - 1
  pluck(s, [s.fx, s.echo], midi, at + i * 0.085, newest ? 0.34 : 0.15, newest ? 1.5 : 0.5)
  if (newest) pluck(s, [s.fx], midi - 12, at + i * 0.085, 0.16, 1.2)
})

const EFFECTS: Record<SoundName, (s: Studio, at: number, solved: number) => void> = {
  throw: (s, at) => rush(s, at, 0.13, 0.09, 0.26, 'bandpass', 420, 1300),
  hit: (s, at) => { thud(s, at, 0.55, 150, 0.17); rush(s, at, 0.2, 0.002, 0.07, 'lowpass', 2300, 500) },
  // The big one: rock, then grit, then the tune so far with its new note.
  crack: (s, at, solved) => {
    thud(s, at, 0.8, 120, 0.32); rush(s, at, 0.32, 0.002, 0.2, 'lowpass', 3400, 400); pebbles(s, at, 6)
    playTune(s, at + 0.12, solved)
  },
  // The end of a day with a missed question. Slower and softer than the rocket, but the tune still finishes.
  home: (s, at, solved) => {
    const notes = softEnding(solved), last = notes.length - 1
    const when = (i: number) => at + i * 0.17 + (i === last ? 0.12 : 0) // a small breath before the last note
    notes.forEach((midi, i) => pluck(s, [s.fx, s.echo], midi, when(i), i === last ? 0.24 : 0.15, i === last ? 2.2 : 0.7))
    for (const midi of [62, 69]) pluck(s, [s.fx, s.echo], midi, when(last), 0.13, 2.2)
  },
  // Soft and low, not a buzzer: a wrong try shouldn't feel like a telling-off.
  miss: (s, at) => { thud(s, at, 0.2, 115, 0.2); thud(s, at + 0.13, 0.1, 90, 0.18) },
  bats: (s, at) => { for (let i = 0; i < 6; i++) rush(s, at + i * 0.075, 0.09, 0.012, 0.055, 'bandpass', 900 + i * 130, 700) },
  knock: (s, at) => thud(s, at, 0.16, 210, 0.08),
  sign: (s, at) => { thud(s, at + 0.2, 0.13, 260, 0.09); thud(s, at + 0.29, 0.06, 300, 0.07) },
  hint: (s, at) => { pluck(s, [s.fx, s.echo], 69, at, 0.14, 0.5); pluck(s, [s.fx, s.echo], 74, at + 0.1, 0.12, 0.7) },
  rumble: (s, at) => rush(s, at, 0.4, 0.8, 1.5, 'lowpass', 110, 260),
  fall: (s, at) => { thud(s, at, 0.8, 95, 0.6); rush(s, at, 0.42, 0.01, 1.1, 'lowpass', 2600, 160); pebbles(s, at + 0.2, 9) },
  count: (s, at) => pluck(s, [s.fx, s.echo], 74, at, 0.24, 0.35),
  liftoff: (s, at) => {
    rush(s, at, 0.45, 0.7, 4.2, 'lowpass', 240, 900)
    // All seven notes at last, then the home chord.
    tuneSoFar(7).forEach((midi, i) => pluck(s, [s.fx, s.echo], midi, at + 0.5 + i * 0.13, 0.3, 1))
    for (const midi of [62, 69, 74, 78, 86]) pluck(s, [s.fx, s.echo], midi, at + 1.55, 0.2, 2.8)
  },
  hush: ({ fx }, at) => { fx.gain.cancelScheduledValues(at); fx.gain.setValueAtTime(1, at); fx.gain.linearRampToValueAtTime(0, at + 0.15); fx.gain.setValueAtTime(0, at + 5); fx.gain.linearRampToValueAtTime(1, at + 5.05) },
}

interface Options { Context?: typeof AudioContext; box?: Storage }
const browserBox = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeSound({ Context = globalThis.AudioContext, box = browserBox() }: Options = {}): Sound {
  let mode: SoundMode = 'all'
  try { mode = SOUND_MODES.find((m) => m === box?.getItem(KEY)) ?? 'all' } catch { /* blocked: keep the usual setting */ }
  let studio: Studio | null = null
  let solved = 0, reading = false, written = 0

  const loudness = () => (mode !== 'all' ? 0 : reading ? READING : MUSIC)
  const settle = () => studio?.music.gain.setTargetAtTime(loudness(), studio.ctx.currentTime, 0.6)
  const awake = () => studio !== null && mode !== 'off' && document.visibilityState !== 'hidden'

  /** Browsers allow sound only from a tap or key press. Calls and alarms can stop it later, so every tap checks. */
  const wake = () => {
    if (mode === 'off' || !Context) return
    try {
      studio ??= build(Context)
      if (studio.ctx.state !== 'running') studio.ctx.resume().catch(() => {})
      settle()
    } catch { studio = null }
  }
  const compose = () => {
    if (!studio || !awake() || mode !== 'all') return
    const now = studio.ctx.currentTime, end = now + AHEAD
    for (const n of loopNotes(solved, Math.max(written, now), end)) {
      if (n.loop < 3) hum(studio, n.midi, n.at, 0.3)
      else pluck(studio, [studio.music], n.midi, n.at, 0.2, 2.6)
    }
    written = end
  }
  const look = () => {
    if (!studio) return
    if (awake()) studio.ctx.resume().catch(() => {})
    else studio.ctx.suspend().catch(() => {})
  }

  const play = (name: SoundName) => {
    if (!studio || !awake()) return
    EFFECTS[name](studio, studio.ctx.currentTime + 0.01, solved)
  }
  return {
    mode: () => mode,
    setMode: (next) => {
      mode = next
      try { box?.setItem(KEY, next) } catch { /* blocked: it lasts until the page closes */ }
      wake(); settle(); look()
    },
    play,
    progress: (n) => { solved = n },
    quiet: (on) => { reading = on; settle() },
    attach: () => {
      const taps = ['pointerup', 'keydown', 'click'] as const
      taps.forEach((t) => document.addEventListener(t, wake))
      document.addEventListener('visibilitychange', look)
      const timer = setInterval(compose, 400)
      return () => {
        taps.forEach((t) => document.removeEventListener(t, wake))
        document.removeEventListener('visibilitychange', look)
        clearInterval(timer)
        studio?.ctx.close().catch(() => {})
        studio = null; written = 0
      }
    },
  }
}
