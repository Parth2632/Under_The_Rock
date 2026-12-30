import type { Sound } from '../sound/sound'
import type { Speak } from './voice'

/* Music and sounds that belong to a story. All made in the browser and written for this game, so nothing to load or license.
   Each song has two layers that always play together: a bed (drums, bass, chords) and a tune. The tune steps back while the player reads, and songs change only on a bar line. */
export type Mood = 'village' | 'match' | 'sneaky' | 'trouble'
export const FX = ['crowd', 'lights', 'crack', 'shutter', 'radio', 'whistle', 'chatter', 'rustle', 'splash', 'bubbles', 'pump', 'press', 'thud', 'pop'] as const
export type Fx = (typeof FX)[number]
export interface StorySound extends Sound { fx: (name: Fx) => void; mood: (name: Mood) => void; /** True while a scene plays, false while the player reads and chooses. */ scene: (on: boolean) => void; /** True while a line is read aloud, so everything else steps back. */ talk: (on: boolean) => void; /** Plays a recorded line. */ speak: Speak }

const PITCH: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }
const CHORD: Record<string, number[]> = { C: [48, 60, 64, 67], F: [53, 60, 65, 69], G: [55, 59, 62, 67], A: [57, 60, 64, 69], D: [50, 62, 65, 69], E: [52, 59, 64, 67] }
/** beat: D open low drum, d soft low drum, t rim, c clap. stab: x chord. One letter is half a beat, "." is quiet, ' is one octave up. Sixteen bars, so it takes over half a minute to come round. */
interface Song { bpm: number; swing: number; chords: string; beat: [string, string]; stab: string; tune: string; lead: 'flute' | 'tumbi' | 'muted'; loud: number }
export const SONGS: Record<Mood, Song> = {
  // An easy evening in the fields: a flute over plucked strings.
  village: { bpm: 84, swing: 0.1, chords: 'C C F C A F G G C C F C A G C C', beat: ['d..t..d.', 'd..t.td.'], stab: 'x.x.x.x.', lead: 'flute', loud: 0.13,
    tune: "....E.G. A.G.E... ....F.A. G....... ....C'.A. G.F.A... G....... ........ ....E.G. A.C'.A.G. A.F..... E.G..... A...G.E. D...B... C....... ........" },
  // Match night: a one-string hook that answers itself, on a dhol.
  match: { bpm: 104, swing: 0.24, chords: 'C C F G C C F G A A F F C G C C', beat: ['D.tD.tDt', 'D.tD.tct'], stab: '..x..x..', lead: 'tumbi', loud: 0.6,
    tune: "G.G.A.G. E...G... A.A.C'.A. G....... G.G.A.G. E...C... D.E.D... C....... E.E.A... C'.B.A... A.G.F... A....... G.E.C.E. G...B... C'..G..E. C......." },
  // Doing something you should not: short plucks on tiptoe.
  sneaky: { bpm: 94, swing: 0.2, chords: 'C C A A F F G G C C A A F G C C', beat: ['d...t...', 'd...t.t.'], stab: '..x...x.', lead: 'muted', loud: 0.95,
    tune: "C.E.G.E. ......G. A.G.E.C. ........ F.A.C'.A. ......A. G.F.D.B. ........ C.E.G.E. ....G.G. A.C'.A.E. ........ A.F.D.F. G...D... C...G... C......." },
  // Caught. The same instruments, fewer notes.
  trouble: { bpm: 94, swing: 0.2, chords: 'A A D D A A E E A A D D F G A A', beat: ['d.....d.', 'd...t...'], stab: '....x...', lead: 'muted', loud: 0.9,
    tune: "A...C'... ........ F...D... ........ E...A... ........ G...E... ........ A.B.C'.A. ........ D...F... ........ A...F... G...B... A....... ........" },
}
export const bar = (m: Mood) => 240 / SONGS[m].bpm
export const BARS = 16
const R = (a: number, b: number) => a + Math.random() * (b - a)

/** A plucked string: a burst of noise that goes round and round and loses its edge each time. It is how a real string dies away, so it doesn't sound like a beep (Karplus and Strong, 1983). */
export function string(ctx: BaseAudioContext, hz: number, long: number, bright: number, hold: number): [AudioBuffer, number] {
  const sr = ctx.sampleRate, n = Math.max(2, Math.round(sr / hz - 0.5)), b = ctx.createBuffer(1, Math.ceil(sr * long), sr), d = b.getChannelData(0)
  let was = 0
  for (let i = 0; i <= n; i++) { was += ((Math.random() * 2 - 1) - was) * bright; d[i] = was }
  for (let i = n + 1; i < d.length; i++) d[i] = hold * 0.5 * (d[i - n] + d[i - n - 1])
  return [b, hz / (sr / (n + 0.5))]
}
/** A small room, from noise that fades. */
function room(ctx: BaseAudioContext, long: number, wet: number, to: AudioNode): GainNode {
  const b = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * long), ctx.sampleRate), c = ctx.createConvolver(), into = ctx.createGain(), w = ctx.createGain()
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < d.length; i++) { l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] = l * (1 - i / d.length) ** 3 } }
  c.buffer = b; w.gain.value = wet; into.connect(to); into.connect(c); c.connect(w); w.connect(to)
  return into
}
/** The few things every sound is made of. */
function kit(ctx: BaseAudioContext, out: AudioNode) {
  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = air.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const env = (at: number, loud: number, rise: number, long: number) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(long, rise + 0.02)); g.connect(out); return g }
  const slide = (at: number, a: number, b: number, loud: number, long: number, type: OscillatorType = 'sine', rise = 0.005, soft = 0) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, at); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, at + long * 0.8)
    if (soft) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = soft; o.connect(f); f.connect(env(at, loud, rise, long)) } else o.connect(env(at, loud, rise, long))
    o.start(at); o.stop(at + long + 0.03); return o
  }
  const hiss = (at: number, loud: number, long: number, kind: BiquadFilterType, a: number, b: number, rise = 0.002, q = 0.8) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = air; n.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(a, at); f.frequency.exponentialRampToValueAtTime(b, at + long); n.connect(f); f.connect(env(at, loud, rise, long)); n.start(at, Math.random() * 0.7); n.stop(at + long + 0.03) }
  const strings = new Map<string, [AudioBuffer, number]>()
  const pluck = (at: number, midi: number, loud: number, long: number, bright = 0.5, hold = 0.996) => { const id = [midi, long.toFixed(2), bright, hold].join(); if (!strings.has(id)) strings.set(id, string(ctx, 440 * 2 ** ((midi - 69) / 12), long, bright, hold)); const [b, rate] = strings.get(id)!, n = ctx.createBufferSource(); n.buffer = b; n.playbackRate.value = rate; n.connect(env(at, loud, 0.002, long)); n.start(at) }
  /** A hit: a click on the front, a body, and weight under it. */
  const hit = (at: number, low: number, loud: number, long: number, click = 0.35) => { hiss(at, loud * click, 0.014, 'highpass', 1800, 1500, 0.001); slide(at, low * 2.1, low, loud, long, 'sine', 0.002); slide(at, low * 3.3, low * 1.8, loud * 0.35, long * 0.4, 'triangle', 0.002) }
  return { slide, hiss, pluck, hit }
}
type Kit = ReturnType<typeof kit>

/** Writes one layer of a song onto an offline studio. */
export function perform(ctx: BaseAudioContext, m: Mood, layer: 'bed' | 'tune'): void {
  const S = SONGS[m], half = 30 / S.bpm, soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = 0.4; soft.connect(ctx.destination)
  const { slide, hiss, pluck, hit } = kit(ctx, room(ctx, 0.9, 0.5, soft))
  // Nobody plays exactly on time or equally loud, so neither does this.
  const when = (i: number) => (i + (i % 2 ? S.swing : 0)) * half + R(0, 0.012), feel = () => R(0.82, 1.1), hz = (k: number) => 440 * 2 ** ((k - 69) / 12)
  if (layer === 'bed') S.chords.split(' ').forEach((c, b) => {
    const [bass, ...up] = CHORD[c], beat = S.beat[b % 4 === 3 ? 1 : 0]
    for (let i = 0; i < 8; i++) {
      const at = when(b * 8 + i), v = feel()
      if (i === 0 || i === 4) pluck(at, bass - (bass > 52 ? 12 : 0) + (i ? 7 : 0), 0.5 * v, half * 2.6, 0.22, 0.995)
      if (S.stab[i] === 'x') { if (m === 'village') pluck(at, up[(i / 2) % 3], 0.2 * v, half * 3, 0.45, 0.996); else up.forEach((k, j) => pluck(at + j * 0.011, k, 0.13 * v, m === 'match' ? half * 1.1 : half * 0.7, 0.5, m === 'match' ? 0.992 : 0.982)) }
      if (beat[i] === 'D') { hit(at, 68, 0.42 * v, 0.26, 0.14); hiss(at, 0.03, 0.09, 'bandpass', 500, 300) }
      if (beat[i] === 'd') hit(at, 74, 0.24 * v, 0.2, 0.08)
      if (beat[i] === 't') { hiss(at, 0.1 * v, 0.035, 'bandpass', 2300, 1700, 0.001, 1.6); slide(at, 520, 430, 0.07 * v, 0.05, 'triangle', 0.001) }
      if (beat[i] === 'c') for (const t of [0, 0.011, 0.024]) hiss(at + t, 0.13 * v, t ? 0.09 : 0.03, 'bandpass', 1500, 1200, 0.001, 1.1)
    }
  })
  else {
    const notes = S.tune.replaceAll(' ', '').match(/[A-G.]'?/g) ?? []
    notes.forEach((l, i) => {
      if (l === '.') return
      let gap = 1; while (gap < 6 && notes[(i + gap) % notes.length] === '.') gap++
      const at = when(i), k = PITCH[l[0]] + (l[1] ? 12 : 0), v = S.loud * feel(), long = half * gap
      if (S.lead === 'flute') { // breath on the front, and a wobble that comes in late
        const o = slide(at, hz(k + 12) * 0.985, hz(k + 12), v, Math.max(0.35, long * 1.05), 'sine', 0.06), w = ctx.createOscillator(), g = ctx.createGain()
        w.frequency.value = 5; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(hz(k + 12) * 0.006, at + 0.45); w.connect(g); g.connect(o.frequency); w.start(at); w.stop(at + long + 0.4)
        slide(at, hz(k + 24), hz(k + 24), v * 0.13, long, 'sine', 0.05); hiss(at, v * 0.16, 0.16, 'bandpass', hz(k + 12), hz(k + 12), 0.02, 3)
      } else if (S.lead === 'tumbi') { pluck(at, k + 12, v, Math.min(1.1, long * 1.4), 0.8, 0.993); pluck(at + 0.006, k, v * 0.6, Math.min(1.1, long * 1.4), 0.6, 0.994); if (gap > 3) pluck(at + half, k + 12, v * 0.4, half, 0.7, 0.99) }
      else { pluck(at, k, v, half * 1.3, 0.55, 0.978); pluck(at, k + 12, v * 0.35, half * 0.8, 0.5, 0.97) }
    })
  }
}
export const EFFECTS: Record<Fx, (k: Kit, at: number) => void> = {
  // Many voices going "ohhh" and up, the roar around them, scattered claps, and two people who can whistle.
  crowd: ({ hiss, slide }, at) => {
    for (let i = 0; i < 16; i++) { const f = R(150, 330), t = at + R(0, 0.22); slide(t, f, f * R(1.15, 1.4), R(0.012, 0.024), R(1.3, 2.2), 'sawtooth', R(0.12, 0.35), R(700, 1150)) }
    hiss(at, 0.55, 2.4, 'bandpass', 520, 850, 0.3, 0.6); hiss(at, 0.12, 2.1, 'bandpass', 1500, 1100, 0.3, 0.7); hiss(at, 0.16, 1.8, 'lowpass', 260, 200, 0.25)
    for (let i = 0; i < 46; i++) hiss(at + R(0.15, 2), R(0.03, 0.1), 0.04, 'bandpass', R(1000, 2100), 1000, 0.001, 1.2)
    for (const t of [0.5, 1.15]) slide(at + t, 1500, 2150, 0.028, 0.32, 'sine', 0.05)
  },
  lights: ({ hit, slide, hiss }, at) => { hit(at, 62, 0.6, 0.3, 0.5); hit(at + 0.05, 110, 0.25, 0.1, 0.4); slide(at + 0.03, 200, 200, 0.03, 0.6, 'sawtooth', 0.03, 500); hiss(at + 0.03, 0.025, 0.4, 'bandpass', 3000, 2600, 0.02, 3) },
  // Wood on leather, then the air as the ball goes.
  crack: ({ hiss, slide, hit, pluck }, at) => { hiss(at, 0.7, 0.012, 'highpass', 1500, 1200, 0.0005); pluck(at, 74, 0.7, 0.09, 0.9, 0.93); pluck(at, 57, 0.6, 0.12, 0.8, 0.94); slide(at, 760, 420, 0.3, 0.07, 'triangle', 0.001); hit(at, 78, 0.6, 0.2, 0.2); hiss(at + 0.05, 0.09, 0.8, 'bandpass', 700, 2500, 0.14, 1.3) },
  shutter: ({ hiss, hit }, at) => { hit(at, 210, 0.18, 0.04, 1.3); hiss(at + 0.02, 0.06, 0.06, 'bandpass', 3200, 2500, 0.01, 2); hit(at + 0.085, 170, 0.16, 0.05, 1) },
  radio: ({ hiss, slide }, at) => { hiss(at, 0.3, 0.02, 'highpass', 1500, 1500, 0.001); hiss(at + 0.02, 0.13, 0.17, 'bandpass', 1700, 2100, 0.004, 1.6); slide(at + 0.19, 1046, 1046, 0.07, 0.1, 'triangle', 0.006); hiss(at + 0.3, 0.1, 0.34, 'bandpass', 1500, 1900, 0.01, 1.6); hiss(at + 0.63, 0.24, 0.02, 'highpass', 1500, 1500, 0.001) },
  // A pea whistle: two notes beating against each other.
  whistle: ({ slide, hiss }, at) => { for (const [t, n] of [[0, 5], [0.34, 13]]) { for (let i = 0; i < n; i++) { const f = i % 2 ? 1900 : 2080; slide(at + t + i * 0.036, f, f * 1.02, 0.075, 0.05, 'sine', 0.008); slide(at + t + i * 0.036, f * 1.19, f * 1.2, 0.03, 0.045, 'sine', 0.008) } hiss(at + t, 0.05, n * 0.036 + 0.04, 'bandpass', 2200, 2200, 0.015, 1.5) } },
  // The mimic talking fast. No words, only the rhythm of someone excited.
  chatter: ({ slide }, at) => { let t = at; for (let i = 0; i < 6; i++) { const f = R(135, 185) + i * 8, long = R(0.06, 0.1); slide(t, f, f * R(0.88, 1.2), 0.2, long, 'sawtooth', 0.015, R(600, 1500)); slide(t, f * 2, f * R(1.8, 2.3), 0.05, long, 'triangle', 0.015); t += long * 0.95 } },
  rustle: ({ hiss }, at) => { for (let i = 0; i < 16; i++) hiss(at + i * 0.055 + R(0, 0.03), R(0.05, 0.13), R(0.06, 0.16), 'bandpass', R(1600, 3800), 1500, 0.015, 1.1); hiss(at, 0.09, 0.9, 'lowpass', 500, 300, 0.2) },
  splash: ({ hiss, hit, slide }, at) => { hit(at, 62, 0.65, 0.3, 0.2); hiss(at, 0.5, 0.14, 'bandpass', 900, 500, 0.003, 0.6); hiss(at + 0.03, 0.32, 0.75, 'bandpass', 2200, 700, 0.03, 0.5); slide(at + 0.1, 170, 420, 0.2, 0.16); for (let i = 0; i < 11; i++) { const f = R(500, 1100); slide(at + 0.22 + i * 0.055 + R(0, 0.04), f, f * 1.7, R(0.02, 0.06), 0.05) } },
  bubbles: ({ slide }, at) => { for (let i = 0; i < 12; i++) { const f = R(190, 480); slide(at + i * 0.08 + R(0, 0.05), f, f * R(1.5, 2.1), R(0.06, 0.14), R(0.05, 0.1), 'sine', 0.012) } },
  // An old diesel: four uneven thumps and the water it throws out.
  pump: ({ hit, hiss }, at) => { for (let i = 0; i < 4; i++) hit(at + i * 0.108 + R(0, 0.008), i % 2 ? 56 : 66, i ? 0.24 : 0.32, 0.1, 0.12); hiss(at, 0.1, 0.55, 'bandpass', 600, 900, 0.06, 0.6); hiss(at, 0.05, 0.5, 'bandpass', 2400, 2000, 0.06, 0.8) },
  press: ({ hit, hiss }, at) => { for (const t of [0, 0.14, 0.33, 0.41]) { hit(at + t, 200, 0.16, 0.04, 1.1); hiss(at + t + 0.055, 0.12, 0.03, 'bandpass', 2400, 1500, 0.001) } },
  thud: ({ hit, hiss }, at) => { hit(at, 58, 0.7, 0.26, 0.22); hiss(at, 0.22, 0.14, 'lowpass', 900, 250) },
  pop: ({ slide }, at) => { slide(at, 330, 660, 0.16, 0.08) },
}
/** Quiet on purpose: people play this next to other people. */
const FX_LEVEL = 0.7, BAND_LEVEL = 0.24
/** The last step stops sounds from ever piling up too high. */
export function desk(ctx: BaseAudioContext) {
  const limit = ctx.createDynamicsCompressor(), soft = ctx.createBiquadFilter(), fx = ctx.createGain(), band = ctx.createGain()
  limit.threshold.value = -10; limit.ratio.value = 10; limit.attack.value = 0.002; limit.release.value = 0.16; limit.connect(ctx.destination)
  soft.type = 'lowpass'; soft.frequency.value = 7000; fx.gain.value = FX_LEVEL; fx.connect(soft); soft.connect(room(ctx, 0.7, 0.45, limit)); band.gain.value = BAND_LEVEL; band.connect(limit)
  return { fx, band, kit: kit(ctx, fx) }
}

const RATE = 24000, TAIL = 2
/** Plays one song at a time. A new one waits for the next bar line, so the beat never trips. */
function player(ctx: AudioContext, out: AudioNode) {
  const drawn = new Map<Mood, Promise<AudioBuffer[]>>(), tune = ctx.createGain(), all = ctx.createGain()
  tune.connect(all); all.connect(out); tune.gain.value = 1
  const draw = (m: Mood) => { if (!drawn.has(m)) drawn.set(m, Promise.all((['bed', 'tune'] as const).map((l) => { const c = new OfflineAudioContext(1, Math.ceil((BARS * bar(m) + TAIL) * RATE), RATE); perform(c, m, l); return c.startRendering() }))); return drawn.get(m)! }
  let run = 0, now: { m: Mood; from: number; parts: { n: AudioBufferSourceNode; g: GainNode }[] } | null = null, timer: ReturnType<typeof setTimeout> | undefined, level = 1
  const lay = (at: number, b: AudioBuffer[]) => b.map((buffer, i) => { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buffer; n.connect(g); g.connect(i ? tune : all); n.start(at); return { n, g } })
  const end = (parts: { n: AudioBufferSourceNode; g: GainNode }[], at: number, fade: number) => parts.forEach(({ n, g }) => { g.gain.setTargetAtTime(0.0001, at, fade); try { n.stop(at + fade * 6) } catch { /* it had already ended */ } })
  const turn = (mine: number, b: AudioBuffer[]) => { // plays it again when it ends; the clock stands still while the page is hidden, so look at it
    if (mine !== run || !now) return
    const next = now.from + BARS * bar(now.m)
    if (next - ctx.currentTime < 2) { const old = now; now = { m: old.m, from: next, parts: lay(next, b) } }
    timer = setTimeout(() => turn(mine, b), 700)
  }
  return {
    async play(m: Mood | null) {
      if ((now?.m ?? null) === m && m) return
      const mine = ++run; clearTimeout(timer)
      if (!m) { if (now) end(now.parts, ctx.currentTime, 0.12); now = null; return }
      let b: AudioBuffer[]
      try { b = await draw(m) } catch { return } // too old to draw it: the story goes on without music
      if (mine !== run) return
      let at = ctx.currentTime + 0.08
      if (now) { const long = bar(now.m); at = now.from + Math.ceil((at - now.from) / long) * long; end(now.parts, at, 0.05) }
      now = { m, from: at, parts: lay(at, b) }
      timer = setTimeout(() => turn(mine, b), 700)
    },
    /** While the player reads, the tune almost goes and the bed gets softer. */
    scene(on: boolean) { const t = ctx.currentTime; level = on ? 1 : 0.6; tune.gain.setTargetAtTime(on ? 1 : 0.25, t, 0.35); all.gain.setTargetAtTime(level, t, 0.35) },
    duck(s: number) { const t = ctx.currentTime; all.gain.setTargetAtTime(level * 0.35, t, 0.04); all.gain.setTargetAtTime(level, t + s, 0.3) },
  }
}
const BIG: Partial<Record<Fx, number>> = { crowd: 1.6, whistle: 0.8, crack: 0.3, splash: 0.5 }

/** The game's own sounds, plus the story's music and effects. The same two buttons control both. */
export function storySound(sound: Sound): StorySound {
  let ctx: AudioContext | null = null, made: ReturnType<typeof desk> | null = null, band: ReturnType<typeof player> | null = null, now: Mood | null = null, playing = true
  const follow = () => { void band?.play(sound.mode() === 'on' && sound.music() ? now : null) }
  const look = () => { if (!ctx) return; if (sound.mode() === 'on' && document.visibilityState !== 'hidden') void ctx.resume().catch(() => {}); else void ctx.suspend().catch(() => {}) }
  const wake = () => { if (sound.mode() === 'off') return; try { if (!ctx) { ctx = new AudioContext(); made = desk(ctx); band = player(ctx, made.band); band.scene(playing) } if (ctx.state !== 'running') look(); follow() } catch { ctx = null } }
  const heard = new Map<string, Promise<AudioBuffer>>()
  const clip = (c: AudioContext, url: string) => { if (!heard.has(url)) { const got = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer() }).then((b) => c.decodeAudioData(b)); heard.set(url, got); got.catch(() => heard.delete(url)) } return heard.get(url)! }
  return {
    ...sound,
    setMode: (m) => { sound.setMode(m); wake(); follow(); look() },
    setMusic: (m) => { sound.setMusic(m); wake(); follow() },
    mood: (m) => { now = m; follow() },
    scene: (on) => { playing = on; band?.scene(on) },
    talk: (on) => { if (!ctx || !made) return; const t = ctx.currentTime; made.band.gain.setTargetAtTime(BAND_LEVEL * (on ? 0.35 : 1), t, 0.12); made.fx.gain.setTargetAtTime(FX_LEVEL * (on ? 0.6 : 1), t, 0.12) },
    speak: (url) => {
      let end!: (whole: boolean) => void, done = false, node: AudioBufferSourceNode | null = null, id: ReturnType<typeof setTimeout> | undefined
      const over = new Promise<boolean>((r) => { end = (whole) => { if (done) return; done = true; clearTimeout(id); try { node?.stop() } catch { /* it never began */ } r(whole) } })
      const c = ctx
      if (!c || sound.mode() === 'off') end(false)
      else void clip(c, url).then((b) => {
        if (done) return
        node = c.createBufferSource(); node.buffer = b; node.connect(c.destination); node.onended = () => end(true); node.start()
        const late = () => { if (document.visibilityState === 'hidden') id = setTimeout(late, 1000); else end(true) } // a stuck sound engine never holds the story up
        id = setTimeout(late, b.duration * 1000 + 2500)
      }, () => end(false))
      return { over, stop: () => end(false) }
    },
    fx: (name) => { if (!ctx || !made || sound.mode() === 'off' || ctx.state !== 'running') return; const hush = BIG[name]; if (hush) band?.duck(hush); EFFECTS[name](made.kit, ctx.currentTime + 0.005) },
    attach: () => {
      const off = sound.attach(), taps = ['pointerup', 'keydown'] as const
      taps.forEach((t) => document.addEventListener(t, wake)); document.addEventListener('visibilitychange', look)
      return () => { off(); taps.forEach((t) => document.removeEventListener(t, wake)); document.removeEventListener('visibilitychange', look); void band?.play(null); void ctx?.close().catch(() => {}); ctx = made = band = null }
    },
  }
}
