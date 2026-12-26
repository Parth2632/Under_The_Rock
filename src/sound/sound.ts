/**
 * Sound effects, and no music. All of it is made in the browser, so there are no files to load or license.
 * Soft, low and few: Parth found the first set annoying. Only the main buttons, a hit and a result make a noise.
 */

export const SOUND_MODES = ['on', 'off'] as const
export type SoundMode = (typeof SOUND_MODES)[number]
export const SOUND_NAMES = ['click', 'skip', 'hit', 'crack', 'miss', 'bats', 'knock', 'home', 'rumble', 'fall', 'count', 'liftoff', 'hush'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

export interface Sound {
  mode(): SoundMode
  setMode(mode: SoundMode): void
  play(name: SoundName): void
  /** How many are solved. Each right answer rings a higher note. */
  progress(solved: number): void
  /** Starts listening for the first tap and for button presses. Returns a function that stops everything. */
  attach(): () => void
}

const KEY = 'utr:sound'
const SILENT = 0.0001 // a fade can't reach exactly 0

/** One note for each of the seven cracks, going up. MIDI numbers: C4 to E5, with no two that clash. */
export const NOTES = [60, 62, 64, 67, 69, 72, 76]
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

interface Studio { ctx: BaseAudioContext; fx: GainNode; noise: AudioBuffer }

function build(ctx: BaseAudioContext): Studio {
  // The last step stops several sounds at once from ever getting too loud.
  const limit = ctx.createDynamicsCompressor(), fx = ctx.createGain()
  limit.threshold.value = -14; limit.knee.value = 10; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.2
  // Takes the sharp edge off everything.
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 3600; soft.Q.value = 0.5
  fx.connect(soft); soft.connect(limit); limit.connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return { ctx, fx, noise }
}

/** Never quite the same twice, so a sound heard fifty times doesn't grate. */
const about = (v: number): number => v * (0.95 + Math.random() * 0.1)

/** A swell and a fade on one new gain. */
function shape({ ctx, fx }: Studio, at: number, loud: number, rise: number, lasts: number): GainNode {
  const g = ctx.createGain()
  g.gain.setValueAtTime(SILENT, at)
  g.gain.exponentialRampToValueAtTime(loud, at + rise)
  g.gain.exponentialRampToValueAtTime(SILENT, at + lasts)
  g.connect(fx)
  return g
}
/** One note that can slide from one pitch to another. */
function tone(s: Studio, at: number, loud: number, from: number, end: number, lasts: number, type: OscillatorType = 'sine', rise = 0.004) {
  const o = s.ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, at)
  if (end !== from) o.frequency.exponentialRampToValueAtTime(end, at + lasts * 0.8)
  o.connect(shape(s, at, loud, rise, lasts)); o.start(at); o.stop(at + lasts)
}
/** Rushing air, grit or a roar, depending on the filter. */
function rush(s: Studio, at: number, loud: number, rise: number, lasts: number, kind: BiquadFilterType, from: number, end: number) {
  const n = s.ctx.createBufferSource(), f = s.ctx.createBiquadFilter()
  n.buffer = s.noise; n.loop = true
  n.playbackRate.value = about(1)
  f.type = kind; f.Q.value = 0.8
  f.frequency.setValueAtTime(about(from), at)
  f.frequency.exponentialRampToValueAtTime(end, at + lasts)
  n.connect(f); f.connect(shape(s, at, loud, rise, lasts))
  n.start(at); n.stop(at + lasts)
}
const thud = (s: Studio, at: number, loud: number, from: number, lasts: number) => tone(s, at, loud, about(from), from * 0.4, lasts)
/** A wooden bar, like a marimba: a warm note with a short knock on the front. */
function wood(s: Studio, at: number, midi: number, loud: number, lasts: number) {
  const f = hz(midi)
  tone(s, at, loud, f, f, lasts, 'sine', 0.006)
  tone(s, at, loud * 0.22, f * 3.9, f * 3.9, lasts * 0.16, 'sine', 0.003)
}
/** Several bars, one just after the other. */
const roll = (s: Studio, at: number, notes: number[], loud: number, lasts: number, gap = 0.09) => notes.forEach((midi, i) => wood(s, at + i * gap, midi, loud, lasts))
const pebbles = (s: Studio, at: number, many: number) => { for (let i = 0; i < many; i++) rush(s, at + 0.05 + i * about(0.05), 0.06 * (1 - i / (many + 2)), 0.003, 0.04, 'bandpass', 900 + Math.random() * 700, 800) }

const EFFECTS: Record<SoundName, (s: Studio, at: number, solved: number) => void> = {
  // A fingertip on wood.
  click: (s, at) => tone(s, at, 0.14, about(260), 190, 0.055),
  // Something set down.
  skip: (s, at) => tone(s, at, 0.16, 250, 160, 0.17, 'sine', 0.012),
  hit: (s, at) => { thud(s, at, 0.3, 130, 0.11); rush(s, at, 0.07, 0.002, 0.05, 'lowpass', 1400, 500) },
  // The one that matters: rock gives way, then this question's note.
  crack: (s, at, solved) => {
    thud(s, at, 0.42, 115, 0.2); rush(s, at, 0.13, 0.003, 0.14, 'lowpass', 1800, 400); pebbles(s, at, 3)
    wood(s, at + 0.1, NOTES[Math.min(Math.max(solved, 1), 7) - 1], 0.3, 0.55)
  },
  // One low knock. It says no, and doesn't tease.
  miss: (s, at) => tone(s, at, 0.24, about(185), 120, 0.2, 'sine', 0.006),
  bats: (s, at) => { for (let i = 0; i < 3; i++) rush(s, at + i * 0.08, 0.06, 0.015, 0.06, 'bandpass', 700 + i * 90, 550) },
  knock: (s, at) => thud(s, at, 0.13, 170, 0.06),
  home: (s, at) => roll(s, at, [60, 64, 67, 72], 0.2, 0.7),
  rumble: (s, at) => rush(s, at, 0.26, 0.8, 1.5, 'lowpass', 110, 240),
  fall: (s, at) => { thud(s, at, 0.55, 95, 0.45); rush(s, at, 0.2, 0.01, 0.8, 'lowpass', 1600, 160); pebbles(s, at + 0.15, 6) },
  count: (s, at) => wood(s, at, 67, 0.2, 0.25),
  liftoff: (s, at) => { rush(s, at, 0.24, 0.5, 3, 'lowpass', 260, 800); roll(s, at + 0.4, NOTES, 0.2, 0.5, 0.08); roll(s, at + 1.1, [60, 64, 67, 72], 0.18, 1.1, 0.03) },
  hush: ({ fx }, at) => { fx.gain.cancelScheduledValues(at); fx.gain.setValueAtTime(1, at); fx.gain.linearRampToValueAtTime(0, at + 0.15); fx.gain.setValueAtTime(0, at + 5); fx.gain.linearRampToValueAtTime(1, at + 5.05) },
}

/** Every sound in a row, for listening to them outside the game. */
export function demo(ctx: BaseAudioContext, gap = 1): void {
  const s = build(ctx)
  let at = 0.1
  for (const name of SOUND_NAMES) {
    if (name === 'hush') continue
    EFFECTS[name](s, at, 4)
    at += name === 'liftoff' ? 3.5 : name === 'rumble' ? 1.8 : gap
  }
}

interface Options { Context?: typeof AudioContext; box?: Storage }
const browserBox = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeSound({ Context = globalThis.AudioContext, box = browserBox() }: Options = {}): Sound {
  let mode: SoundMode = 'on'
  // Older versions also saved "all" and "effects". Both mean on now.
  try { if (box?.getItem(KEY) === 'off') mode = 'off' } catch { /* blocked: keep the usual setting */ }
  let studio: (Studio & { ctx: AudioContext }) | null = null
  let solved = 0

  const awake = () => studio !== null && mode !== 'off' && document.visibilityState !== 'hidden'

  /** Browsers allow sound only from a tap or key press. Calls and alarms can stop it later, so every tap checks. */
  const wake = () => {
    if (mode === 'off' || !Context) return
    try {
      if (!studio) { const ctx = new Context(); studio = { ...build(ctx), ctx } }
      if (studio.ctx.state !== 'running') studio.ctx.resume().catch(() => {})
    } catch { studio = null }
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
  /** One listener for the main buttons. The rest stay quiet, and an answer or a skip makes its own sound. */
  const pressed = (e: Event) => {
    wake()
    if (e.target instanceof Element && e.target.closest('button.main:not(:disabled, [type=submit])')) play('click')
  }
  return {
    mode: () => mode,
    setMode: (next) => {
      mode = next
      try { box?.setItem(KEY, next) } catch { /* blocked: it lasts until the page closes */ }
      wake(); look()
    },
    play,
    progress: (n) => { solved = n },
    attach: () => {
      const taps = ['pointerup', 'keydown'] as const
      taps.forEach((t) => document.addEventListener(t, wake))
      document.addEventListener('click', pressed, true) // before the button acts, because acting can remove it
      document.addEventListener('visibilitychange', look)
      return () => {
        taps.forEach((t) => document.removeEventListener(t, wake))
        document.removeEventListener('click', pressed, true)
        document.removeEventListener('visibilitychange', look)
        studio?.ctx.close().catch(() => {})
        studio = null
      }
    },
  }
}
