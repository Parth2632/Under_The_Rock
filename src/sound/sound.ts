/**
 * Sound effects, and the switch for the music (music.ts). All of it is made in the browser, so there are no files to load or license.
 * Soft and few: Parth found the first set annoying. Each result has its own sound, a rarer answer sounds bigger, and every note fits the music.
 */

import type { Category } from '../day/types'
import { makePlayer } from './music'

export const SOUND_MODES = ['on', 'off'] as const
export type SoundMode = (typeof SOUND_MODES)[number]
export const SOUND_NAMES = ['click', 'skip', 'hit', 'keep', 'crack', 'miss', 'knock', 'home', 'rumble', 'fall', 'count', 'liftoff', 'hush'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

/** What was just found, and which find it is in this question. */
export interface Prize { category: Category; nth: number }

export interface Sound {
  mode(): SoundMode
  setMode(mode: SoundMode): void
  /** Is the music wanted? Mute also silences it, but this choice stays. */
  music(): boolean
  setMusic(on: boolean): void
  play(name: SoundName): void
  /** How many are solved. Each right answer rings a higher note. */
  progress(solved: number, prize?: Prize): void
  /** Starts listening for the first tap and for button presses. Returns a function that stops everything. */
  attach(): () => void
}

const KEY = 'utr:sound', MUSIC_KEY = 'utr:music'
const MUSIC_LEVEL = 0.34
/** The music steps back this many seconds for each of these. */
const BIG: Partial<Record<SoundName, number>> = { keep: 0.35, crack: 0.7, home: 1, fall: 1.2, rumble: 1.5, liftoff: 3.2 }
const SILENT = 0.0001 // a fade can't reach exactly 0

/** One note for each of the seven cracks, going up. MIDI numbers: C4 to E5, with no two that clash. */
export const NOTES = [60, 62, 64, 67, 69, 72, 76]
/** Each extra answer kept in one question starts a note higher. */
export const KEEPS = [67, 69, 72, 74, 76, 79, 81]
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

interface Studio { ctx: BaseAudioContext; fx: GainNode; noise: AudioBuffer; band: GainNode }

function build(ctx: BaseAudioContext): Studio {
  // The last step stops several sounds at once from ever getting too loud.
  const limit = ctx.createDynamicsCompressor(), fx = ctx.createGain()
  limit.threshold.value = -14; limit.knee.value = 10; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.2
  // Takes the sharp edge off everything.
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 3600; soft.Q.value = 0.5
  fx.connect(soft); soft.connect(limit); limit.connect(ctx.destination)
  const band = ctx.createGain()
  band.gain.value = MUSIC_LEVEL; band.connect(limit)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return { ctx, fx, noise, band }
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
/** A round bubble pop: a very short note that jumps up. */
const pop = (s: Studio, at: number, loud: number, from: number, lasts: number) => tone(s, at, loud, about(from), from * 2.1, lasts, 'sine', 0.005)
/** A little light on glass, for rare things only. */
const glint = (s: Studio, at: number, loud: number) => [96, 100, 103].forEach((midi, i) => tone(s, at + i * 0.045, loud, hz(midi), hz(midi), 0.3, 'sine', 0.004))
const pebbles = (s: Studio, at: number, many: number) => { for (let i = 0; i < many; i++) rush(s, at + 0.05 + i * about(0.05), 0.06 * (1 - i / (many + 2)), 0.003, 0.04, 'bandpass', 900 + Math.random() * 700, 800) }

const COMMON: Prize = { category: 'Common', nth: 1 }
const EFFECTS: Record<SoundName, (s: Studio, at: number, solved: number, prize: Prize) => void> = {
  // A small bubble.
  click: (s, at) => pop(s, at, 0.13, 330, 0.05),
  // Something set down, a step lower.
  skip: (s, at) => { wood(s, at, 67, 0.1, 0.16); wood(s, at + 0.07, 62, 0.1, 0.15) },
  hit: (s, at) => { thud(s, at, 0.3, 130, 0.11); rush(s, at, 0.07, 0.002, 0.05, 'lowpass', 1400, 500) },
  // A right answer, kept. A bubble, then its note. Rarer answers add more notes. The notes never change by chance: this is the sound to learn and want.
  keep: (s, at, _, { category, nth }) => {
    const first = Math.min(Math.max(nth, 1), KEEPS.length - 2) - 1
    pop(s, at, 0.2, 300, 0.07)
    wood(s, at + 0.03, KEEPS[first], 0.26, 0.36)
    if (category !== 'Common') wood(s, at + 0.11, KEEPS[first + 1], 0.24, 0.42)
    if (category === 'Rare') { wood(s, at + 0.19, KEEPS[first + 2], 0.24, 0.5); glint(s, at + 0.24, 0.055) }
  },
  // The one that matters: rock gives way, then this question's note, then a chord for a rarer answer.
  crack: (s, at, solved, { category }) => {
    thud(s, at, 0.42, 115, 0.2); rush(s, at, 0.13, 0.003, 0.14, 'lowpass', 1800, 400); pebbles(s, at, 3)
    wood(s, at + 0.1, NOTES[Math.min(Math.max(solved, 1), 7) - 1], 0.3, 0.55)
    if (category === 'Uncommon') roll(s, at + 0.2, [72, 76], 0.17, 0.5)
    if (category === 'Rare') { roll(s, at + 0.2, [72, 76, 79, 84], 0.17, 0.6, 0.07); glint(s, at + 0.46, 0.07) }
  },
  // Two dull low notes. They say no, and don't tease.
  miss: (s, at) => { tone(s, at, 0.17, 196, 185, 0.1, 'sine', 0.008); tone(s, at + 0.09, 0.17, 165, 150, 0.14, 'sine', 0.008) },
  knock: (s, at) => thud(s, at, 0.13, 170, 0.06),
  home: (s, at) => roll(s, at, [60, 64, 67, 72], 0.2, 0.7),
  rumble: (s, at) => rush(s, at, 0.26, 0.8, 1.5, 'lowpass', 110, 240),
  fall: (s, at) => { thud(s, at, 0.55, 95, 0.45); rush(s, at, 0.2, 0.01, 0.8, 'lowpass', 1600, 160); pebbles(s, at + 0.15, 6) },
  count: (s, at) => wood(s, at, 67, 0.2, 0.25),
  liftoff: (s, at) => { rush(s, at, 0.24, 0.5, 3, 'lowpass', 260, 800); roll(s, at + 0.4, NOTES, 0.2, 0.5, 0.08); roll(s, at + 1.1, [60, 64, 67, 72], 0.18, 1.1, 0.03) },
  hush: ({ fx }, at) => { fx.gain.cancelScheduledValues(at); fx.gain.setValueAtTime(1, at); fx.gain.linearRampToValueAtTime(0, at + 0.15); fx.gain.setValueAtTime(0, at + 5); fx.gain.linearRampToValueAtTime(1, at + 5.05) },
}

/** Every sound in a row, for listening to them outside the game: small ones, then kept answers, then cracks. */
export function demo(ctx: BaseAudioContext, gap = 0.9): void {
  const s = build(ctx), row: [SoundName, Prize?][] = [
    ['click'], ['skip'], ['miss'],
    ['keep'], ['keep', { category: 'Uncommon', nth: 1 }], ['keep', { category: 'Rare', nth: 1 }],
    ['keep', { category: 'Common', nth: 2 }], ['keep', { category: 'Common', nth: 3 }], ['keep', { category: 'Common', nth: 4 }],
    ['crack'], ['crack', { category: 'Uncommon', nth: 1 }], ['crack', { category: 'Rare', nth: 1 }], ['home'],
  ]
  row.forEach(([name, prize = COMMON], i) => EFFECTS[name](s, 0.1 + i * gap, 1 + (i % 7), prize))
}

interface Options { Context?: typeof AudioContext; Offline?: typeof OfflineAudioContext; box?: Storage }
const browserBox = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeSound({ Context = globalThis.AudioContext, Offline = globalThis.OfflineAudioContext, box = browserBox() }: Options = {}): Sound {
  let mode: SoundMode = 'on'
  // Older versions also saved "all" and "effects". Both mean on now.
  try { if (box?.getItem(KEY) === 'off') mode = 'off' } catch { /* blocked: keep the usual setting */ }
  let musicOn = true
  try { if (box?.getItem(MUSIC_KEY) === 'off') musicOn = false } catch { /* blocked: keep the usual setting */ }
  let studio: (Studio & { ctx: AudioContext; player: ReturnType<typeof makePlayer> | null }) | null = null
  let askedAt = 0 // when a sleeping sound engine was first asked to wake up
  let solved = 0, prize = COMMON

  const awake = () => studio !== null && mode !== 'off' && document.visibilityState !== 'hidden'

  /** Browsers allow sound only from a tap or key press. Calls and alarms can stop it later, so every tap checks. */
  const wake = () => {
    if (mode === 'off' || !Context) return
    try {
      // Some iPhones never wake a sound engine after a call or a long pause. A second tap then gets a new one.
      if (studio && studio.ctx.state !== 'running' && askedAt && Date.now() - askedAt > 1000) {
        studio.player?.stop(); studio.ctx.close().catch(() => {})
        studio = null
      }
      if (!studio) {
        const ctx = new Context(), made = build(ctx)
        studio = { ...made, ctx, player: Offline ? makePlayer(ctx, made.band, Offline) : null }
        askedAt = 0
      }
      if (studio.ctx.state === 'running') askedAt = 0
      else { askedAt ||= Date.now(); studio.ctx.resume().then(() => { askedAt = 0 }, () => {}) }
      if (musicOn) studio.player?.start()
    } catch { studio = null }
  }
  const look = () => {
    if (!studio) return
    if (awake()) studio.ctx.resume().catch(() => {})
    else studio.ctx.suspend().catch(() => {})
  }
  const play = (name: SoundName) => {
    if (!studio || !awake()) return
    if (BIG[name]) studio.player?.duck(BIG[name])
    EFFECTS[name](studio, studio.ctx.currentTime + 0.01, solved, prize)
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
      if (next === 'off') studio?.player?.stop()
      wake(); look()
    },
    music: () => musicOn,
    setMusic: (on) => {
      musicOn = on
      try { box?.setItem(MUSIC_KEY, on ? 'on' : 'off') } catch { /* blocked: it lasts until the page closes */ }
      if (on) wake()
      else studio?.player?.stop()
    },
    play,
    progress: (n, found = COMMON) => { solved = n; prize = found },
    attach: () => {
      const taps = ['pointerup', 'keydown'] as const
      taps.forEach((t) => document.addEventListener(t, wake))
      document.addEventListener('click', pressed, true) // before the button acts, because acting can remove it
      document.addEventListener('visibilitychange', look)
      return () => {
        taps.forEach((t) => document.removeEventListener(t, wake))
        document.removeEventListener('click', pressed, true)
        document.removeEventListener('visibilitychange', look)
        studio?.player?.stop()
        studio?.ctx.close().catch(() => {})
        studio = null
      }
    },
  }
}
