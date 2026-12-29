import { PIECES, SECONDS_LEFT_LOUD, UNPROVEN, type Day } from '../day/types'
import { begin, dig, hitsOf, knock, move, newGame, next, place, rightIn, score, SECONDS, type Game } from '../game/rules'
import type { SoundName } from '../sound/sound'
import { PM } from './earth'
import { findsOf } from './finds'
import { digJoke } from './jokes'
import type { Hooks, World } from './world'
import { fallIn } from './world'

/** What is on the screen. React draws the first and the last two, and the round draws the cards and the result. */
export type View = { at: 'home' } | { at: 'play' } | { at: 'result' } | { at: 'told'; story: number } | { at: 'end' }

export const RANKS = ['Solid rock', 'A scratch', 'A small hole', 'Halfway down', 'Good digging', 'So close', 'Straight through']
export const nth = (n: number) => ['1st', '2nd', '3rd', '4th', '5th', '6th'][n]
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
/** The next find under this depth, in a sentence. */
export const nextFind = (depth: number, stories: number, word = ''): string | null => {
  const next = findsOf(stories).find(([at]) => at > depth)
  return next ? `${cap(next[2])} is ${word}${next[0] - depth} m below.` : null
}

interface Parts {
  day: Day
  makeWorld: (hooks: Hooks) => World
  load: () => Game | null
  save: (g: Game) => void
  show: (v: View) => void
  /** The first story starts. */
  onStart: () => void
  /** The last story is dug, so the day counts. */
  onOut: (g: Game) => void
  play: (sound: SoundName, run?: number) => void
  /** A short buzz in the hand, only for a perfect story. Phones that can't do it stay still. */
  buzz?: () => void
  now?: () => number
}

/** Space between two cards, in px. */
const GAP = 6

/** Runs the day on a page part that `Dig` drew: cards, clock, knock and the dig itself. The rules and the saved game live in rules.ts. */
export function makeRound(root: HTMLElement, { day, makeWorld, load, save, show, onStart, onOut, play, buzz, now = Date.now }: Parts) {
  const $ = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!
  const stack = $('stack'), roll = $('roll'), knockButton = $('knock') as HTMLButtonElement, go = $('go') as HTMLButtonElement
  const count = day.stories.length, saved = load()
  // A saved game that doesn't fit this day starts again.
  let g = saved && saved.index < count && (saved.phase !== 'out' || saved.results.length === count) ? saved : newGame()
  let view: View = { at: 'home' }
  let cards: HTMLElement[] = [] // by step, not by place
  let ready = false // the cards have landed and can be moved
  let picked: number | null = null
  let held: { c: HTMLElement; id: number; y: number; at: number; p: number; moved: boolean } | null = null
  let clock: ReturnType<typeof setInterval> | undefined, ticked = 0, said = -1, gone = false
  const story = () => day.stories[g.index]
  const keep = (to: Game) => { if (to !== g) { g = to; save(g) } }
  const say = (text: string) => { $('say').textContent = text }

  const world = makeWorld({
    width: () => (view.at === 'play' ? stack.clientWidth : 0),
    lift: (px) => { $('play').style.transform = px ? `translateY(${px}px)` : '' },
    card: (at, y, turn) => { cards[g.order[at]].style.transform = `translateY(${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg)` },
    depth: (m) => { if (m !== said) { said = m; $('deep').textContent = `${m} m` } },
    resized: () => { if (world) settle() },
  })
  const { calm, wait, travel, tween } = world
  /** The top edge of the pages below, as in styles.css. */
  const ledge = () => (innerWidth >= 560 && innerHeight <= 480 ? 78 : innerWidth >= 760 ? 112 : 76) / world.S
  /** Where it lands after a dig: never on the result's words, however many lines they take. */
  const landing = () => {
    const row = world.H * (innerWidth >= 760 && innerHeight < 700 ? 0.47 : 0.42), words = $('result').hidden ? 0 : $('result').getBoundingClientRect().top
    return words ? Math.min(row, (words - 12) / world.S) : row
  }
  /** The digger stands under the words, as big as the room allows. Whatever the window, it never covers a word. */
  function home() {
    const parts = [...(root.querySelector('.home')?.children ?? [])].map((el) => ({ way: el.matches('.btn, .door'), r: el.getBoundingClientRect() })).filter(({ r }) => r.height)
    const words = Math.max(0, ...parts.filter((p) => !p.way).map((p) => p.r.bottom)) / world.S
    const button = Math.min(world.H, ...parts.filter((p) => p.way).map((p) => p.r.top / world.S))
    const usual = world.H * 0.62, head = (k: number) => words + 21 * k + 5, lowest = Math.max(usual, button - 9)
    world.size = [4, 3, 2].find((k) => head(k) <= lowest && 30 * k < world.W) ?? 2
    world.stand = Math.round(Math.max(usual, head(world.size)))
    world.room = Math.max(36, Math.min(84, Math.floor(world.stand - words - 3)))
  }
  /** Where the digger stands on each screen. */
  function settle() {
    if (view.at === 'home') home()
    else if (view.at === 'play') {
      world.stand = (world.digging ? stack : $('ask')).getBoundingClientRect().top / world.S
      if (!world.digging) { fit(); draw() }
    } else world.stand = view.at === 'result' ? landing() : ledge()
  }
  const open = (v: View) => {
    view = v
    $('play').hidden = v.at !== 'play'
    $('result').hidden = v.at !== 'result'
    $('hud').hidden = v.at === 'home'
    $('count').textContent = v.at === 'end' ? 'Your day' : `${(v.at === 'told' ? v.story : g.index) + 1} of ${count}`
    root.dataset.view = v.at
    show(v)
  }

  // ---------- The cards
  const pitch = () => stack.clientHeight / PIECES
  /** The biggest letters at which all six cards fit. */
  function fit() {
    const room = pitch() - GAP - 11
    const fits = (f: number) => {
      roll.style.setProperty('--f', `${f}px`)
      return cards.every((c) => c.querySelector('span')!.offsetHeight <= room)
    }
    // Clear, bold letters. On a very small screen the narrow pixel letters are easier to read than tiny bold ones.
    roll.classList.remove('tight')
    for (let f = innerWidth >= 760 ? 28 : 23; f >= 14.5; f -= 0.5) if (fits(f)) return
    roll.classList.add('tight')
    for (let f = 22; f >= 14; f--) if (fits(f)) return
  }
  function draw() {
    const p = pitch()
    g.order.forEach((id, i) => {
      const c = cards[id]
      c.style.height = `${p - GAP}px`
      if (c !== held?.c) c.style.transform = `translateY(${i * p}px)`
      c.querySelector('b')!.textContent = String(i + 1)
      c.setAttribute('aria-label', `${nth(i)}: ${story().steps[id].card}${g.solid.includes(id) ? '. Right' : ''}`)
      c.classList.toggle('solid', g.solid.includes(id))
    })
  }
  function makeCards() {
    cards = []
    roll.replaceChildren(...g.order.map((id, i) => {
      const c = document.createElement('div'), face = document.createElement('div'), text = document.createElement('span')
      c.className = 'card land'
      c.setAttribute('role', 'button')
      c.tabIndex = 0
      c.dataset.id = String(id)
      face.style.animationDelay = `${(PIECES - 1 - i) * 60}ms`
      text.textContent = story().steps[id].card
      face.append(document.createElement('b'), text)
      c.append(face)
      return (cards[id] = c)
    }))
  }
  const unpick = () => { if (picked !== null) { cards[picked].classList.remove('picked'); picked = null } }
  const knockSays = (big: string, small: string) => {
    const line = document.createElement('small')
    line.textContent = small
    knockButton.replaceChildren(big, line)
  }
  function showKnock() {
    if (!g.knocked) return knockSays('Knock', 'see what’s right')
    const n = g.solid.length
    knockSays(`${n || 'None'} right`, n === PIECES ? 'now dig' : n ? 'green ones stay' : 'move them all')
  }

  // ---------- A story starts, or goes on after a reload
  async function start() {
    const again = g.phase === 'play', first = g.index === 0 && !again
    if (!again && g.phase !== 'ready') return
    ready = false
    picked = held = null
    if (first) onStart()
    // The time is saved at once. The cards need about a second to land, and reading the premise takes about four more. Both are free.
    keep(begin(g, now() + (calm ? 0 : 1500) + (day.stories[g.index].premise ? 4000 : 0)))
    const s = story()
    $('q').textContent = s.question
    $('hint').textContent = s.unproven || s.premise ? [s.unproven && UNPROVEN, s.chapter && `Chapter ${s.chapter}.`, s.premise].filter(Boolean).join(' ') : g.index ? `${s.chapter ? `Chapter ${s.chapter}. ` : ''}${s.about}. ${s.age}.` : 'First event on top. Drag, or tap two to swap.'
    $('time').textContent = String(SECONDS)
    $('rope').style.transform = $('spark').style.transform = ''
    $('ask').classList.remove('hurry')
    go.disabled = knockButton.disabled = true
    showKnock()
    world.hero.pose = ''
    world.chain = null
    world.digging = false
    world.entering = true
    world.fast = 1
    $('play').style.transform = roll.style.transform = ''
    $('play').classList.remove('dig')
    makeCards()
    $('play').style.visibility = 'hidden'
    open({ at: 'play' })
    fit()
    const top = $('ask').getBoundingClientRect().top / world.S
    if (world.hero.mode === 'home') {
      world.hero.mode = 'happy'
      play('jump')
      world.burst(world.mid, world.stand, 50, ['#8d8274', '#74422a', '#5f8f36'], 60)
      world.shake = 9
      void tween(420, (p) => { world.hero.hop = Math.sin(p * Math.PI) * 11 }, (p) => p)
      await wait(300)
    }
    await travel(score(g), top, 520)
    $('play').style.visibility = ''
    world.hero.mode = 'idle'
    draw()
    play('cards')
    await wait(560)
    world.shake = 3
    cards.forEach((c) => c.classList.remove('land'))
    world.entering = false
    go.disabled = false
    knockButton.disabled = g.knocked
    ready = true
    world.warm()
    say(`Story ${g.index + 1} of ${count}. ${s.question} Put six events in order, first event on top.`)
    ticked = Infinity
    tick()
    clearInterval(clock)
    clock = setInterval(tick, 100)
  }
  function tick() {
    if (!ready || gone) return
    const ms = Math.max(0, Math.min(SECONDS * 1000, (g.ends ?? 0) - now())), s = Math.ceil(ms / 1000), part = ms / (SECONDS * 1000)
    $('time').textContent = String(s)
    $('rope').style.transform = `scaleX(${part})`
    $('spark').style.transform = `translateX(${(part - 1) * 100}%)`
    $('ask').classList.toggle('hurry', s <= SECONDS_LEFT_LOUD)
    if (s < ticked && s > 0 && s <= SECONDS_LEFT_LOUD) { play('tick'); if (s === SECONDS_LEFT_LOUD) say(`${s} seconds left`) }
    ticked = s
    if (!ms) void digNow(true)
  }

  // ---------- Moving cards
  function press(id: number) {
    if (picked === null) {
      picked = id
      cards[id].classList.add('picked')
      play('pick')
      return
    }
    const other = picked
    unpick()
    if (other === id) return play('drop')
    const order = [...g.order], i = order.indexOf(id), j = order.indexOf(other);
    [order[i], order[j]] = [other, id]
    keep(move(g, order))
    draw()
    play('drop')
  }
  const cardAt = (e: Event) => (e.target as Element).closest<HTMLElement>('.card')
  stack.onpointerdown = (e) => {
    const c = cardAt(e)
    if (!c || !ready || held || e.button || g.solid.includes(+c.dataset.id!)) return
    held = { c, id: +c.dataset.id!, y: e.clientY, at: g.order.indexOf(+c.dataset.id!) * pitch(), p: e.pointerId, moved: false }
    c.setPointerCapture?.(e.pointerId)
  }
  stack.onpointermove = (e) => {
    if (!held || e.pointerId !== held.p) return
    const dy = e.clientY - held.y
    if (!held.moved) {
      if (Math.abs(dy) < 7) return
      held.moved = true
      held.c.classList.add('held')
      unpick()
      play('pick')
    }
    const last = PIECES - 1, y = Math.max(-12, Math.min(pitch() * last + 12, held.at + dy)), to = Math.max(0, Math.min(last, Math.round(y / pitch())))
    held.c.style.transform = `translateY(${y}px) scale(1.03) rotate(-1deg)`
    if (to !== g.order.indexOf(held.id)) {
      const before = g
      keep(move(g, place(g.order, g.solid, held.id, to)))
      if (g.order.join() !== before.order.join()) { draw(); play('slide') }
    }
  }
  const letGo = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.p) return
    const h = held
    held = null
    h.c.classList.remove('held')
    if (!ready) return
    if (!h.moved) { if (e.type === 'pointerup') press(h.id); return }
    draw()
    play('drop')
    const r = stack.getBoundingClientRect()
    world.burst(world.mid, (r.top + (g.order.indexOf(h.id) + 1) * pitch()) / world.S - 4, r.width / world.S, ['#c79a5d', '#f3dcab'], 10, 0.4)
  }
  stack.onpointerup = stack.onpointercancel = letGo
  stack.onkeydown = (e) => {
    const c = cardAt(e)
    if (!c || !ready) return
    const id = +c.dataset.id!, i = g.order.indexOf(id), by = ({ ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[e.key] ?? 0
    if (g.solid.includes(id)) return
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) press(id); return }
    if (!by) return
    e.preventDefault()
    let to = i + by
    while (g.solid.includes(g.order[to])) to += by
    if (to < 0 || to >= PIECES) return
    const order = [...g.order];
    [order[i], order[to]] = [order[to], id]
    keep(move(g, order))
    draw()
    play('slide')
    say(`Now ${nth(to)}`)
  }

  /** Once a story: knock on the stack, and the cards in the right place turn solid and stay. */
  async function knockNow() {
    if (!ready || held || g.knocked) return
    knockButton.disabled = true
    unpick()
    const after = knock(g), right = after.solid
    keep(after)
    showKnock()
    say(`${right.length} right`)
    world.hero.pose = 'lift'
    await wait(110)
    world.hero.pose = 'fly2'
    await wait(40)
    if (!ready) return
    world.hero.pose = 'settle'
    world.shake = 4
    play('knock')
    world.burst(world.mid + 14, world.stand, 16, ['#ffb52e', '#fff2a8', '#8d8274'], 14, 0.6)
    g.order.forEach((id, i) => setTimeout(() => {
      const c = cards[id]
      if (!calm) (c.firstElementChild as HTMLElement).animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(4px)' }, { transform: 'translateY(-1px)' }, { transform: 'translateY(0)' }], { duration: 170 })
      if (right.includes(id)) { c.classList.add('solid'); play('lock', right.indexOf(id)) }
    }, calm ? 0 : i * 45))
    await wait(320)
    if (ready) { world.hero.pose = ''; draw() }
  }

  // ---------- The dig
  async function digNow(late = false) {
    if (!ready) return
    ready = false
    clearInterval(clock)
    held?.c.classList.remove('held')
    held = null
    unpick()
    draw()
    const from = score(g)
    keep(dig(g, late)) // counted now, so closing the page during the dig changes nothing
    if (g.index === count - 1) onOut(g)
    const order = g.order, hits = hitsOf(order), sum = rightIn(order), { points, helped } = g.results[g.results.length - 1]
    const p = pitch(), S = world.S, top = stack.getBoundingClientRect().top / S, { hero } = world
    world.digging = true
    hero.pose = ''
    world.fast = 1
    cards.forEach((c) => { c.tabIndex = -1 })
    $('play').classList.add('dig')
    const six = () => Array<number>(PIECES).fill(0)
    world.chain = calm ? null : { p, at: -1, x: six(), v: six(), a: six(), s: six() }
    if (late) {
      world.shake = 9
      play('late')
      world.burst(world.mid, world.stand, 60, ['#ffc545', '#ff8a2b', '#fff2a8'], 40)
      world.pop('Time is up', innerWidth / 2, world.stand * S - 60)
    }
    hero.mode = 'fall'
    await travel(world.depth, top, 380, fallIn)
    world.shake = 4
    play('land')
    world.thump(0, 170)
    world.thump(1, 60)
    world.rubble(world.mid, world.stand - 2, 40, 5, world.soilAt(), 0.7, 3)
    hero.mode = 'work'
    await wait(200)
    let run = 0
    for (let i = 0; i < PIECES; i++) {
      const c = cards[order[i]], ok = hits[i]
      hero.pose = 'lift'
      await wait(i ? 160 : 260)
      hero.pose = 'fly1'
      await wait(40)
      hero.pose = 'fly2'
      await wait(40)
      hero.pose = 'hit'
      if (world.chain) { world.chain.at = i; c.style.transform = `translateY(${i * p}px)` }
      play(ok ? 'right' : 'wrong', run)
      world.strike(ok, (p - 8) / S, i, run)
      world.stop = 1
      c.classList.add('hit')
      await wait(ok ? 120 : 90)
      world.stop = 0
      world.jolt(world.mid + 32, ok ? 120 : 75)
      world.thump(i + 1, ok ? 230 + run * 25 : 110)
      c.classList.remove('hit')
      hero.pose = ok ? 'settle' : 'bounce'
      await wait(50)
      if (ok) {
        run++
        world.snap(c)
        c.style.visibility = 'hidden'
        const w = stack.clientWidth / S
        world.rubble(world.mid + 20, world.stand + 5, w * 0.7, 9 + run, world.cardColours, 0.9)
        world.burst(world.mid, world.stand + 4, w, ['#f3dcab', '#c79a5d', '#fff3cf', '#a33c22'], 30)
        world.shake = 3
        world.pop('+10 m', Math.min(innerWidth - 60, innerWidth / 2 + 44 * S), world.stand * S - 44)
        hero.pose = ''
        hero.mode = 'fall'
        const a = world.depth
        world.goal = (a + 10) * PM
        await tween(300 - run * 14, (v) => { world.depth = a + 10 * v; roll.style.transform = `translateY(${-p * (i + v)}px)` }, fallIn)
        world.goal = null
        hero.mode = 'work'
        hero.pose = 'settle'
        if (!calm) { world.kick = 1.6 + run * 0.2; world.blow = null; world.shake = 2 }
        world.jolt(world.mid, 50)
        world.thump(i + 1, 90 + run * 12)
      } else {
        run = 0
        hero.mode = 'sad'
        const y = i * p, side = i % 2 ? 1 : -1
        await tween(300, (v) => { c.style.transform = `translate(${side * v * innerWidth}px, ${y - 90 * v + 230 * v * v}px) rotate(${side * v * 26}deg)` }, (v) => v)
        await tween(150, (v) => { roll.style.transform = `translateY(${-p * (i + v)}px)` })
        hero.mode = 'work'
      }
      world.shake = Math.max(world.shake, 2)
    }
    hero.pose = ''
    if (world.chain) {
      world.chain.done = true
      // Most of the rubble falls away, so the last picture is clear.
      world.rocks.sort((a, b) => Math.abs(a.x - world.mid) - Math.abs(b.x - world.mid)).forEach((r, k) => { if (k > 7) { r.x += Math.sign(r.x - world.mid) * 26; r.gone = 0.01 } })
    }
    if (sum === PIECES) {
      hero.mode = 'fall'
      const extra = helped ? 20 : 40
      world.goal = (world.depth + extra) * PM
      world.pop(`Perfect! +${extra} m`, innerWidth / 2, world.stand * S - 60, -0.6)
      play('perfect')
      await travel(world.depth + extra, landing(), 1500, (v) => v ** 2.1)
      world.goal = null
      world.slam()
      play('slam')
      buzz?.()
      world.burst(world.mid, world.stand, 90, ['#ffc545', '#fff2a8', '#5fd3b0', '#e8743b'], 90, 1.5)
    } else {
      await travel(world.depth, landing(), 450)
      play(sum ? 'done' : 'none')
    }
    const depth = from + points
    world.depth = depth
    world.digging = false
    world.fast = 1
    hero.mode = sum > 2 ? 'happy' : 'sad'
    showRank(sum)
    const got = findsOf(count).filter(([at]) => at > from && at <= depth).map((f) => f[2])
    const many = got.length > 1 ? `${got.slice(0, -1).join(', ')} and ${got[got.length - 1]}` : got[0]
    $('line').textContent = `${sum} of ${PIECES} right, ${points} m deeper`
    $('found').textContent = `${many ? `You dug up ${many}. ` : ''}${nextFind(depth, count) ?? 'There is no more rock.'}`
    $('joke').textContent = day.stories[g.index].careful ? '' : digJoke(sum, g.index)
    open({ at: 'result' })
    if (landing() < world.stand) void travel(world.depth, landing(), 180)
    say(`${RANKS[sum]}. ${$('line').textContent}. ${$('joke').textContent} ${$('found').textContent}`)
    $('tell').focus({ preventScroll: true })
  }
  function showRank(sum: number) {
    let at = 0
    const words = RANKS[sum].split(' ').map((word) => {
      const w = document.createElement('span')
      w.setAttribute('aria-hidden', 'true')
      w.append(...[...word].map((letter) => {
        const i = document.createElement('i')
        i.textContent = letter
        i.style.animationDelay = `${at++ * 35}ms`
        return i
      }))
      return w
    })
    $('rank').setAttribute('aria-label', RANKS[sum])
    $('rank').replaceChildren(...words.flatMap((w, i) => (i ? [' ', w] : [w])))
  }

  // ---------- Between stories
  const perch = async () => { world.hero.mode = 'idle'; world.hero.pose = ''; await travel(score(g), ledge(), 420) }
  function tell(at = g.results.length - 1) { open({ at: 'told', story: at }); void perch() }
  function end() { open({ at: 'end' }); void perch() }
  /** From the story to the next one, or to the end of the day. */
  function goOn() {
    if (view.at !== 'told' && !(view.at === 'home' && (g.phase === 'dug' || g.phase === 'out'))) return
    if (g.phase === 'out') return end()
    if (g.phase === 'dug') keep(next(g, count))
    if ((g as Game).phase === 'out') return end()
    void start()
  }

  /** Climbs back to the street and waits there, with what was dug and the points kept. */
  async function climbOut() {
    if (view.at !== 'told' && view.at !== 'end') return
    open({ at: 'home' })
    await Promise.resolve() // the first page is drawn by now, so there are words to stand under
    settle()
    const to = world.stand
    world.hero.mode = 'home'
    world.hero.pose = ''
    world.clear() // or the rocks of the last dig land on its face
    void travel(0, to, 600)
  }

  const hurry = () => { if (world.digging) world.fast = 3 } // a tap makes the dig faster
  document.addEventListener('pointerdown', hurry)
  knockButton.onclick = () => void knockNow()
  go.onclick = () => void digNow()
  $('tell').onclick = () => { if (view.at === 'result') tell() }
  settle()

  return {
    game: () => g,
    goOn,
    climbOut,
    /** Reads a finished story again from the end page. */
    tell,
    start: () => { if (view.at === 'home') void start() },
    /** After a reload, goes back to where the player was. */
    resume() {
      if (view.at !== 'home' || (g.phase === 'ready' && g.index === 0)) return
      world.hero.mode = 'idle'
      world.depth = score(g)
      if (g.phase === 'play') void start()
      else {
        if (g.results.length === count) onOut(g) // counting twice does no harm, and the page may have closed too early last time
        if (g.phase === 'out') end()
        else tell()
      }
    },
    /** The words on the first page changed, or their letters arrived. */
    settleHome() { if (!gone && view.at === 'home') settle() },
    /** The letters came late, on a slow connection: the cards fit their words again. */
    refit() { if (!gone && view.at === 'play') settle() },
    destroy() {
      gone = true
      clearInterval(clock)
      document.removeEventListener('pointerdown', hurry)
      world.destroy()
      stack.onpointerdown = stack.onpointermove = stack.onpointerup = stack.onpointercancel = stack.onkeydown = knockButton.onclick = go.onclick = null
    },
  }
}
export type Round = ReturnType<typeof makeRound>
