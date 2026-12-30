/**
 * Sound effects, and the switch for the music (music.ts). All of it is made in the browser, so there are no files to load or license.
 * A hammer hit is built in layers: a sharp click, the crunch of what breaks, a low weight, then falling bits. All of them start at the
 * moment of the hit. Every note fits the music, and small sounds stay small, because the player hears them hundreds of times.
 */
import { EVENING_LASTS, eveningNext, eveningPerform } from './evening'
import { makePlayer } from './music'

export const SOUND_MODES = ['on', 'off'] as const
export type SoundMode = (typeof SOUND_MODES)[number]
export const SOUND_NAMES = ['click', 'pick', 'slide', 'drop', 'cards', 'jump', 'knock', 'lock', 'tick', 'late', 'land', 'right', 'wrong', 'perfect', 'slam', 'done', 'none'] as const
export type SoundName = (typeof SOUND_NAMES)[number]

export interface Sound {
  /** False while the game has no music, so there is no button for it. */
  readonly hasMusic: boolean
  mode(): SoundMode
  setMode(mode: SoundMode): void
  /** Is the music wanted? Mute also silences it, but this choice stays. */
  music(): boolean
  setMusic(on: boolean): void
  /** Music plays only while this is true: on the first page. The stories stay quiet. */
  musicHere(on: boolean): void
  /** `run` is how many right cards came just before. Each one in a row rings a higher note. */
  play(name: SoundName, run?: number): void
  /** Starts listening for the first tap and for button presses. Returns a function that stops everything. */
  attach(): () => void
}

const KEY = 'utr:sound', MUSIC_KEY = 'utr:music'
export const MUSIC_LEVEL = 0.4
/** The music steps back this many seconds for each of these. */
const BIG: Partial<Record<SoundName, number>> = { late: 0.6, land: 0.5, right: 0.6, wrong: 0.6, perfect: 1.7, slam: 1.4 }
const SILENT = 0.0001 // a fade can't reach exactly 0

/** One note for each right card in a row, going up. MIDI numbers, C D E G A, so no two clash. */
export const RUN = [60, 62, 64, 67, 69, 72]
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

interface Studio { ctx: BaseAudioContext; fx: GainNode; noise: AudioBuffer; band: GainNode }

function build(ctx: BaseAudioContext): Studio {
  // The last step stops several sounds at once from ever getting too loud.
  const limit = ctx.createDynamicsCompressor(), fx = ctx.createGain()
  limit.threshold.value = -12; limit.knee.value = 8; limit.ratio.value = 10; limit.attack.value = 0.002; limit.release.value = 0.16
  // Takes the sharp edge off everything.
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = 0.5
  fx.connect(soft); soft.connect(limit); limit.connect(ctx.destination)
  const band = ctx.createGain()
  band.gain.value = MUSIC_LEVEL; band.connect(limit)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return { ctx, fx, noise, band }
}

/** Never quite the same twice, so a sound heard fifty times doesn't grate. */
const about = (v: number, by = 0.06): number => v * (1 - by + Math.random() * by * 2)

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
function tone(s: Studio, at: number, loud: number, from: number, end: number, lasts: number, type: OscillatorType = 'sine', rise = 0.003) {
  const o = s.ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, at)
  if (end !== from) o.frequency.exponentialRampToValueAtTime(end, at + lasts * 0.7)
  o.connect(shape(s, at, loud, rise, lasts)); o.start(at); o.stop(at + lasts)
}
/** Grit, dust or rushing air, depending on the filter. */
function rush(s: Studio, at: number, loud: number, rise: number, lasts: number, kind: BiquadFilterType, from: number, end: number, sharp = 0.8) {
  const n = s.ctx.createBufferSource(), f = s.ctx.createBiquadFilter()
  n.buffer = s.noise; n.loop = true
  n.playbackRate.value = about(1)
  f.type = kind; f.Q.value = sharp
  f.frequency.setValueAtTime(about(from), at)
  f.frequency.exponentialRampToValueAtTime(end, at + lasts)
  n.connect(f); f.connect(shape(s, at, loud, rise, lasts))
  n.start(at, Math.random() * 0.8); n.stop(at + lasts)
}
/** The weight under a hit. */
const boom = (s: Studio, at: number, loud: number, from: number, lasts: number) => tone(s, at, loud, about(from, 0.04), from * 0.38, lasts, 'sine', 0.004)
/** A wooden bar, like a marimba: a warm note with a short knock on the front. */
function wood(s: Studio, at: number, midi: number, loud: number, lasts: number) {
  const f = hz(midi)
  tone(s, at, loud, f, f, lasts, 'sine', 0.004)
  tone(s, at, loud * 0.24, f * 3.9, f * 3.9, lasts * 0.18, 'sine', 0.002)
}
const roll = (s: Studio, at: number, notes: number[], loud: number, lasts: number, gap = 0.09) => notes.forEach((midi, i) => wood(s, at + i * gap, midi, loud, lasts))
/** Bits falling and settling: closer together at first, and quieter as they stop. */
function gravel(s: Studio, at: number, many: number, loud: number) {
  let t = at
  for (let i = 0; i < many; i++) {
    t += about(0.022 + i * 0.006, 0.4)
    rush(s, t, loud * (1 - i / (many + 1)), 0.002, about(0.03, 0.3), 'bandpass', 700 + Math.random() * 1500, 600, 1.6)
  }
}
/** A dry tap on a clay card. */
const tap = (s: Studio, at: number, loud: number, pitch: number) => {
  tone(s, at, loud, about(pitch), pitch * 0.62, 0.05)
  rush(s, at, loud * 0.4, 0.001, 0.018, 'bandpass', 2400, 1400)
}
/** Steel on something hard, for the front edge of a hit. */
const strike = (s: Studio, at: number, loud: number) => rush(s, at, loud, 0.001, 0.02, 'highpass', 2600, 2000)

const EFFECTS: Record<SoundName, (s: Studio, at: number, run: number) => void> = {
  click: (s, at) => { tap(s, at, 0.2, 240); boom(s, at, 0.12, 110, 0.07) },
  pick: (s, at) => tap(s, at, 0.13, 420),
  slide: (s, at) => tap(s, at, 0.08, 330),
  drop: (s, at) => { tap(s, at, 0.18, 250); boom(s, at, 0.13, 120, 0.07) },
  // Six cards land, bottom one first, in time with the picture.
  cards: (s, at) => { for (let i = 0; i < 6; i++) { tap(s, at + 0.27 + i * 0.06, 0.12, 200 + i * 16); boom(s, at + 0.27 + i * 0.06, 0.12, 105, 0.07) } },
  jump: (s, at) => { boom(s, at, 0.4, 120, 0.2); rush(s, at, 0.12, 0.004, 0.22, 'lowpass', 1600, 300); gravel(s, at + 0.03, 6, 0.09) },
  // Three knuckles on rock.
  knock: (s, at) => [0, 0.09].forEach((t, i) => { tap(s, at + t, 0.26 - i * 0.05, 300); boom(s, at + t, 0.3 - i * 0.06, 150, 0.1) }),
  // A card turns solid.
  lock: (s, at, run) => wood(s, at + 0.02, RUN[Math.min(run, 5)], 0.13, 0.26),
  tick: (s, at) => { tone(s, at, 0.09, 880, 760, 0.035); rush(s, at, 0.035, 0.001, 0.012, 'bandpass', 2600, 2200) },
  late: (s, at) => { tone(s, at, 0.2, 196, 180, 0.2, 'triangle', 0.006); tone(s, at + 0.17, 0.2, 147, 130, 0.32, 'triangle', 0.006); gravel(s, at + 0.05, 5, 0.06) },
  land: (s, at) => { boom(s, at, 0.42, 110, 0.18); rush(s, at, 0.13, 0.002, 0.1, 'lowpass', 1200, 300); gravel(s, at + 0.03, 4, 0.08) },
  // The one that matters: steel, breaking clay, weight, then a note that climbs with every right card in a row.
  right: (s, at, run) => {
    const more = Math.min(run, 5)
    strike(s, at, 0.2)
    rush(s, at, 0.34, 0.002, 0.11, 'bandpass', 1300, 420, 0.7)
    boom(s, at, 0.62, 128 - more * 3, 0.24)
    wood(s, at + 0.015, RUN[more], 0.26, 0.5)
    if (more > 2) wood(s, at + 0.015, RUN[more] - 12, 0.12, 0.4)
    gravel(s, at + 0.05, 5 + more, 0.1)
  },
  // The hammer bounces off: a dull clank, no note to enjoy, and it doesn't tease.
  wrong: (s, at) => {
    strike(s, at, 0.12)
    for (const [f, loud] of [[311, 0.12], [466, 0.07], [742, 0.035]]) tone(s, at, loud, about(f, 0.02), f * 0.985, 0.13, 'triangle', 0.002)
    boom(s, at, 0.3, 92, 0.13)
  },
  // The long fall after six right cards.
  perfect: (s, at) => { rush(s, at, 0.1, 0.9, 1.5, 'lowpass', 300, 1500); roll(s, at + 0.05, [60, 64, 67, 72, 76, 79], 0.2, 0.55, 0.11) },
  slam: (s, at) => {
    strike(s, at, 0.22); boom(s, at, 0.85, 105, 0.5); rush(s, at, 0.34, 0.003, 0.4, 'lowpass', 1800, 160)
    gravel(s, at + 0.06, 13, 0.13)
    roll(s, at + 0.12, [60, 67, 72, 76], 0.2, 1.1, 0.02)
  },
  done: (s, at) => roll(s, at, [64, 67, 72], 0.17, 0.5),
  none: (s, at) => roll(s, at, [62, 57], 0.16, 0.4, 0.14),
}

/** Every sound in a row, for listening to them or measuring them outside the game. */
export function demo(ctx: BaseAudioContext, gap = 1): { name: SoundName; run: number; at: number }[] {
  const s = build(ctx)
  const row = [...SOUND_NAMES.map((name) => ({ name, run: 0 })), ...[1, 2, 3, 4, 5].map((run) => ({ name: 'right' as const, run }))]
  return row.map((one, i) => { const at = 0.1 + i * gap; EFFECTS[one.name](s, at, one.run); return { ...one, at } })
}

interface Options { Context?: typeof AudioContext; Offline?: typeof OfflineAudioContext; box?: Storage; /** False leaves the music out. */ tunes?: boolean; /** How loud the effects are: 1 is the usual. */ level?: number }
const browserBox = (): Storage | undefined => { try { return window.localStorage } catch { return undefined } }

export function makeSound({ Context = globalThis.AudioContext, Offline = globalThis.OfflineAudioContext, box = browserBox(), tunes = true, level = 1 }: Options = {}): Sound {
  let mode: SoundMode = 'on'
  // Older versions also saved "all" and "effects". Both mean on now.
  try { if (box?.getItem(KEY) === 'off') mode = 'off' } catch { /* blocked: keep the usual setting */ }
  let musicOn = true
  try { if (box?.getItem(MUSIC_KEY) === 'off') musicOn = false } catch { /* blocked: keep the usual setting */ }
  let studio: (Studio & { ctx: AudioContext; player: ReturnType<typeof makePlayer> | null }) | null = null
  let here = false
  let askedAt = 0 // when a sleeping sound engine was first asked to wake up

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
        made.fx.gain.value = level
        studio = { ...made, ctx, player: tunes && Offline ? makePlayer(ctx, made.band, Offline, { next: eveningNext, perform: eveningPerform, lasts: EVENING_LASTS }) : null }
        askedAt = 0
      }
      if (studio.ctx.state === 'running') askedAt = 0
      else { askedAt ||= Date.now(); studio.ctx.resume().then(() => { askedAt = 0 }, () => {}) }
      if (musicOn && here) studio.player?.start()
    } catch { studio = null }
  }
  const look = () => {
    if (!studio) return
    if (awake()) studio.ctx.resume().catch(() => {})
    else studio.ctx.suspend().catch(() => {})
  }
  const play = (name: SoundName, run = 0) => {
    if (!studio || !awake()) return
    if (BIG[name]) studio.player?.duck(BIG[name])
    EFFECTS[name](studio, studio.ctx.currentTime + 0.005, run)
  }
  /** One listener for every button. Knock, Dig and the cards make their own sound. */
  const pressed = (e: Event) => {
    wake()
    if (e.target instanceof Element && e.target.closest('button:not(:disabled, [data-quiet])')) play('click')
  }
  return {
    mode: () => mode,
    setMode: (next) => {
      mode = next
      try { box?.setItem(KEY, next) } catch { /* blocked: it lasts until the page closes */ }
      if (next === 'off') studio?.player?.stop()
      wake(); look()
    },
    hasMusic: tunes,
    music: () => musicOn,
    setMusic: (on) => {
      musicOn = on
      try { box?.setItem(MUSIC_KEY, on ? 'on' : 'off') } catch { /* blocked: it lasts until the page closes */ }
      if (on) wake()
      else studio?.player?.stop()
    },
    musicHere: (on) => {
      here = on
      if (!on) studio?.player?.stop()
      else if (studio) wake() // before the first tap there is nothing to wake
    },
    play,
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
