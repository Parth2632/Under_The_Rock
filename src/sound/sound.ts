/**
 * Sound effects, and no music. All of it is made in the browser, so there are no files to load or license.
 * Short, dry and bright: a thing happens, it makes one clear noise, and then it is quiet again.
 */

export const SOUND_MODES = ['on', 'off'] as const
export type SoundMode = (typeof SOUND_MODES)[number]
export const SOUND_NAMES = ['click', 'skip', 'throw', 'hit', 'crack', 'miss', 'bats', 'knock', 'sign', 'hint', 'home', 'rumble', 'fall', 'count', 'liftoff', 'hush'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

export interface Sound {
  mode(): SoundMode
  setMode(mode: SoundMode): void
  play(name: SoundName): void
  /** How many are solved. Each right answer rings a higher coin. */
  progress(solved: number): void
  /** Starts listening for the first tap and for button presses. Returns a function that stops everything. */
  attach(): () => void
}

const KEY = 'utr:sound'
const SILENT = 0.0001 // a fade can't reach exactly 0

/** One coin for each of the seven cracks, going up. MIDI numbers: C5 to C6. */
export const COINS = [72, 74, 76, 77, 79, 81, 84]
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

interface Studio { ctx: BaseAudioContext; fx: GainNode; noise: AudioBuffer }

function build(ctx: BaseAudioContext): Studio {
  // The last step stops several sounds at once from ever getting too loud.
  const limit = ctx.createDynamicsCompressor(), fx = ctx.createGain()
  limit.threshold.value = -14; limit.knee.value = 10; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.2
  fx.connect(limit); limit.connect(ctx.destination)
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
/** A small metal ring. */
function ding(s: Studio, at: number, midi: number, loud: number, lasts: number) {
  const f = hz(midi)
  tone(s, at, loud, f, f, lasts, 'triangle')
  tone(s, at, loud * 0.35, f * 2, f * 2, lasts * 0.6)
  tone(s, at, loud * 0.15, f * 4.1, f * 4.1, lasts * 0.2)
}
/** A coin: a short ring, then a longer one a little higher. */
const coin = (s: Studio, at: number, midi: number) => { ding(s, at, midi, 0.2, 0.09); ding(s, at + 0.07, midi + 5, 0.26, 0.42) }
/** Several notes at once, like a small brass band. */
const stab = (s: Studio, at: number, notes: number[], loud: number, lasts: number) => notes.forEach((midi) => { tone(s, at, loud, hz(midi), hz(midi), lasts, 'triangle', 0.012); tone(s, at, loud * 0.4, hz(midi + 12), hz(midi + 12), lasts * 0.7) })
const pebbles = (s: Studio, at: number, many: number) => { for (let i = 0; i < many; i++) rush(s, at + 0.05 + i * about(0.05), 0.13 * (1 - i / (many + 2)), 0.002, 0.04, 'bandpass', 1500 + Math.random() * 1400, 1200) }

const EFFECTS: Record<SoundName, (s: Studio, at: number, solved: number) => void> = {
  // A bubble popping: the pitch jumps up, with a tiny tick on the front.
  click: (s, at) => { tone(s, at, 0.32, about(420), 880, 0.06); rush(s, at, 0.1, 0.001, 0.014, 'highpass', 2600, 2600) },
  // A quick slide down, then a bump: something was given away.
  skip: (s, at) => { tone(s, at, 0.24, 720, 170, 0.26, 'triangle'); thud(s, at + 0.22, 0.4, 150, 0.12) },
  throw: (s, at) => rush(s, at, 0.2, 0.05, 0.19, 'bandpass', 500, 2200),
  hit: (s, at) => { thud(s, at, 0.7, 170, 0.13); rush(s, at, 0.3, 0.001, 0.06, 'lowpass', 3200, 600) },
  // The big one: a punch, breaking rock, then this question's coin.
  crack: (s, at, solved) => {
    thud(s, at, 0.9, 150, 0.24); rush(s, at, 0.42, 0.001, 0.16, 'lowpass', 4200, 500); pebbles(s, at, 6)
    coin(s, at + 0.15, COINS[Math.min(Math.max(solved, 1), 7) - 1])
  },
  // A rubber "bonk-bonk". Funny, not a buzzer.
  miss: (s, at) => { tone(s, at, 0.34, about(330), 150, 0.13, 'triangle'); tone(s, at + 0.12, 0.3, about(240), 95, 0.17, 'triangle') },
  bats: (s, at) => { for (let i = 0; i < 6; i++) rush(s, at + i * 0.06, 0.13, 0.008, 0.045, 'bandpass', 900 + i * 150, 700) },
  knock: (s, at) => { thud(s, at, 0.3, 230, 0.07); rush(s, at, 0.08, 0.001, 0.02, 'bandpass', 1800, 1500) },
  sign: (s, at) => { thud(s, at + 0.2, 0.2, 280, 0.08); thud(s, at + 0.28, 0.1, 330, 0.06) },
  hint: (s, at) => { for (const [i, midi] of [84, 88, 91].entries()) ding(s, at + i * 0.055, midi, 0.14, 0.2) },
  // Any day without the rocket: ta-da!
  home: (s, at) => { stab(s, at, [60, 64, 67], 0.13, 0.12); stab(s, at + 0.15, [64, 67, 72], 0.17, 0.55); ding(s, at + 0.15, 84, 0.12, 0.45) },
  rumble: (s, at) => rush(s, at, 0.4, 0.8, 1.5, 'lowpass', 110, 260),
  fall: (s, at) => { thud(s, at, 0.9, 110, 0.45); rush(s, at, 0.45, 0.004, 0.8, 'lowpass', 3000, 180); pebbles(s, at + 0.15, 9) },
  count: (s, at) => ding(s, at, 76, 0.3, 0.16),
  liftoff: (s, at) => {
    rush(s, at, 0.45, 0.4, 3, 'lowpass', 300, 1100)
    COINS.forEach((midi, i) => ding(s, at + 0.4 + i * 0.07, midi, 0.22, 0.22))
    stab(s, at + 0.95, [60, 64, 67], 0.15, 0.14); stab(s, at + 1.12, [60, 64, 67, 72], 0.18, 0.9); coin(s, at + 1.12, 84)
  },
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
  /** One listener for every button in the game, so a new button can't be forgotten. */
  const pressed = (e: Event) => {
    wake()
    if (e.target instanceof Element && e.target.closest('button:not(:disabled), a')) play('click')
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
