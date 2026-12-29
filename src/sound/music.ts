/**
 * Background music: a thumb piano, soft strings and a hand drum, written for this game and made in the browser, so there is no file to load or license.
 * Calm speed, one happy key, no low rumble, no long drones and no sudden sounds, because those are what made the old music creepy.
 * Five tunes with quiet stretches between them, because a short loop is what makes game music tiring.
 * Each part is drawn once ahead of time, so playing it costs almost nothing.
 */

export const BEAT = 60 / 88
const BARS = 8, SLOT = BEAT / 2 // eight slots in a bar
export const PART_LASTS = BARS * 4 * BEAT
const TAIL = 1.5, RATE = 24000

type Voice = 'tune' | 'strum' | 'bass' | 'drum' | 'shake'
export interface Note { at: number; midi: number; voice: Voice; loud: number }
export const TUNES = ['dig', 'lamp', 'roots', 'bazaar', 'stone'] as const
export const RESTS = ['rest', 'still'] as const
export type Part = (typeof TUNES)[number] | (typeof RESTS)[number]

/** One letter for each half beat, "." is quiet, and ' means one octave up. */
export const PARTS: Record<Part, { chords: string; tune: string }> = {
  dig: { chords: 'C C F C A F G C', tune: "C.E.G.E. G..A.G.. A.C'.A.F. G..E.... A..G.E.. F.A.G.F. D.E.G... C......." },
  lamp: { chords: 'F G C A F G C C', tune: "A..C'..A. G..B..G. E.G..E.. C...E... F.A.C'.A. B.A.G... E.D.C... ........" },
  roots: { chords: 'A F C G F C G C', tune: "E.A.G.E. F.A..... G.E.C.E. D...G... A.F.A.C'. G..E.C.. D..E.D.. C......." },
  bazaar: { chords: 'C G A F C G F C', tune: "E.E.G... D.G.B... C'..A.E.. A.F..... G.E.C.E. G.B.D... F.A.C'.A. C'......." },
  stone: { chords: 'A C F G A F G C', tune: "C'...A... G...E... A.G.F... G....... C'.B.A... F.A.C'... B.A.G... E......." },
  rest: { chords: 'F C F C A F G C', tune: '' },
  still: { chords: 'C F C F A F C C', tune: '' },
}
const PITCH: Record<string, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }
/** The root for the bass, then three close notes for the strum. */
const CHORDS: Record<string, [bass: number, fifth: number, ...strum: number[]]> = {
  C: [48, 55, 64, 67, 72], A: [57, 52, 64, 69, 72], F: [53, 48, 65, 69, 72], G: [55, 50, 62, 67, 71],
}

/** A small wobble in time and loudness that is the same each time, so it sounds played by hand. */
const hand = (n: number): number => (Math.sin(n * 12.9898) * 43758.5453) % 1

export function score(part: Part): Note[] {
  const { chords, tune } = PARTS[part], notes: Note[] = []
  const add = (slot: number, midi: number, voice: Voice, loud: number, late = 0) => {
    const swing = slot % 2 ? SLOT * 0.18 : 0
    notes.push({ at: slot * SLOT + swing + late + (slot ? Math.abs(hand(slot + midi)) * 0.012 : 0), midi, voice, loud: loud * (1 + hand(slot * 7 + midi) * 0.12) })
  }
  chords.split(' ').forEach((name, bar) => {
    const [bass, fifth, ...strum] = CHORDS[name], first = bar * 8
    add(first, bass, 'bass', 0.3)
    add(first + 4, fifth, 'bass', 0.22)
    if (part === 'still') { add(first, strum[1], 'strum', 0.06); add(first + 5, strum[2], 'strum', 0.045); return } // almost nothing
    // Fingers on a small drum. The rest keeps only the first beat.
    for (const slot of part === 'rest' ? [0] : bar % 2 ? [0, 3, 5, 6] : [0, 3, 6]) add(first + slot, slot === 0 ? 48 : slot === 3 ? 60 : 55, 'drum', slot === 0 ? 0.17 : 0.07)
    // A soft strum between the bass notes, one string just after the other.
    for (const slot of bar % 2 ? [2, 6, 7] : [2, 6]) strum.forEach((midi, i) => add(first + slot, midi, 'strum', slot === 7 ? 0.045 : 0.075, i * 0.014))
    for (const slot of [2, 5, 6]) add(first + slot, 72, 'shake', slot === 5 ? 0.012 : 0.022)
  })
  ;(tune.replaceAll(' ', '').match(/[A-G.]'?/g) ?? []).forEach((letter, slot) => {
    if (letter !== '.') add(slot, PITCH[letter[0]] + (letter[1] ? 12 : 0), 'tune', slot % 8 ? 0.2 : 0.24)
  })
  return notes.sort((a, b) => a.at - b.at)
}

/** A tune, then a quiet stretch, then another tune that wasn't one of the last two. */
export function nextPart(before: readonly Part[], random: () => number = Math.random): Part {
  const pick = <T,>(from: readonly T[]) => from[Math.floor(random() * from.length)]
  const now = before[before.length - 1]
  if (now === undefined) return 'dig'
  const isTune = (p: Part) => (TUNES as readonly Part[]).includes(p)
  if (isTune(now)) return pick(RESTS)
  const recent = before.filter(isTune).slice(-2)
  return pick(TUNES.filter((p) => !recent.includes(p)))
}

/** Puts every note of a part on a studio, ready to play. */
export function perform(ctx: BaseAudioContext, part: Part): void {
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'; soft.frequency.value = 3200; soft.Q.value = 0.4
  soft.connect(ctx.destination)
  const grain = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.1), ctx.sampleRate), data = grain.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const fade = (at: number, loud: number, rise: number, lasts: number) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(loud, at + rise)
    g.gain.exponentialRampToValueAtTime(0.0001, at + lasts)
    g.connect(soft)
    return g
  }
  const ring = (at: number, pitch: number, loud: number, rise: number, lasts: number, type: OscillatorType = 'sine') => {
    const o = ctx.createOscillator()
    o.type = type; o.frequency.value = pitch
    o.connect(fade(at, loud, rise, lasts)); o.start(at); o.stop(at + lasts)
  }
  for (const { at, midi, voice, loud } of score(part)) {
    const pitch = 440 * 2 ** ((midi - 69) / 12)
    if (voice === 'tune') { // a thumb piano: round, with a tiny click of metal on the front
      ring(at, pitch, loud, 0.006, 0.95); ring(at, pitch * 2, loud * 0.16, 0.004, 0.4); ring(at, pitch * 5.4, loud * 0.05, 0.002, 0.07)
    } else if (voice === 'strum') ring(at, pitch, loud, 0.005, 0.34, 'triangle')
    else if (voice === 'bass') { ring(at, pitch, loud, 0.012, 0.6); ring(at, pitch * 2, loud * 0.22, 0.01, 0.35) }
    else if (voice === 'drum') { // skin, not a kick: a short drop in pitch and a pat
      const o = ctx.createOscillator(), n = ctx.createBufferSource()
      o.frequency.setValueAtTime(pitch * 1.25, at); o.frequency.exponentialRampToValueAtTime(pitch * 0.85, at + 0.09)
      o.connect(fade(at, loud, 0.004, 0.19)); o.start(at); o.stop(at + 0.2)
      n.buffer = grain; n.connect(fade(at, loud * 0.16, 0.002, 0.03)); n.start(at); n.stop(at + 0.04)
    } else {
      const n = ctx.createBufferSource()
      n.buffer = grain; n.connect(fade(at, loud, 0.012, 0.07)); n.start(at); n.stop(at + 0.08)
    }
  }
}

/** The music to play: its parts, what comes next, and how long a part is. */
export interface Book<P extends string> { next: (heard: readonly P[]) => P; perform: (ctx: BaseAudioContext, part: P) => void; lasts: number }

/** Plays parts one after another until it is stopped. */
export function makePlayer<P extends string>(ctx: BaseAudioContext, out: AudioNode, Offline: typeof OfflineAudioContext, book: Book<P>) {
  const drawn = new Map<P, Promise<AudioBuffer>>(), sounding = new Set<AudioBufferSourceNode>()
  const draw = (part: P) => {
    if (!drawn.has(part)) {
      const paper = new Offline(1, Math.ceil((book.lasts + TAIL) * RATE), RATE)
      book.perform(paper, part)
      drawn.set(part, paper.startRendering())
    }
    return drawn.get(part)!
  }
  const level = ctx.createGain()
  level.connect(out)
  let run = 0, timer: ReturnType<typeof setTimeout> | undefined
  let heard: P[] = []

  const go = async (mine: number, at: number) => {
    const part = book.next(heard)
    let buffer: AudioBuffer
    try { buffer = await draw(part) } catch { return } // too old to draw it: the game goes on without music
    if (mine !== run) return
    heard = [...heard.slice(-3), part]
    const start = Math.max(at, ctx.currentTime + 0.05), n = ctx.createBufferSource()
    n.buffer = buffer; n.connect(level); n.start(start)
    sounding.add(n); n.onended = () => sounding.delete(n)
    const soon = () => { // the clock stands still while the page is hidden, so look at it instead of trusting a timer
      if (mine !== run) return
      if (start + book.lasts - ctx.currentTime < 3) void go(mine, start + book.lasts)
      else timer = setTimeout(soon, 1000)
    }
    timer = setTimeout(soon, 1000)
  }
  return {
    start() {
      if (run % 2) return
      run++; heard = []
      level.gain.cancelScheduledValues(ctx.currentTime)
      level.gain.setValueAtTime(0.0001, ctx.currentTime)
      level.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2)
      void go(run, ctx.currentTime + 0.1)
    },
    stop() {
      if (!(run % 2)) return
      run++
      clearTimeout(timer)
      const t = ctx.currentTime // it fades out, because a cut sounds like a fault
      level.gain.cancelScheduledValues(t)
      level.gain.setTargetAtTime(0.0001, t, 0.12)
      sounding.forEach((n) => { n.onended = null; n.stop(t + 0.5) })
      sounding.clear()
    },
    /** Steps back for a moment, so the sound that matters is clear. */
    duck(lasts: number) {
      if (!(run % 2)) return
      const t = ctx.currentTime
      level.gain.cancelScheduledValues(t)
      level.gain.setTargetAtTime(0.35, t, 0.04)
      level.gain.setTargetAtTime(1, t + lasts, 0.35)
    },
  }
}
