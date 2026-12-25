# Phase 1: The Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-friendly website where someone plays one day of 7 sourced questions in the paper cave, sees the proof, and shares the result.

**Architecture:** Three separate parts. Plain TypeScript functions hold the rules (judging, points, saving). A plain class, `CaveEngine`, moves the SVG cave and knows nothing about rules. React draws the text and buttons, and connects the two. Each day is one JSON file.

**Tech Stack:** Vite 8, React 19, TypeScript 7, Vitest with jsdom, React Testing Library, plain CSS. Same base as FrictionLabs. No database, login, AI or backend in this phase.

**Spec:** `PROJECT.md` (wins on any conflict), then the original plan (a PDF, not in this repo). The look and motion come from `design/reference/paper-cave.dc.html`, a working prototype. Treat that file as reference only, and never import it.

## Global Constraints

- Topic order: Fun, India, Money and you, World, Politics and civics, Science and tech, This day in history.
- Points: 100, then 70 after one paid hint, 40 after two. 0 if skipped or out of tries.
- An unlisted answer never costs a try or points. One free hint appears after two different unlisted answers, and doesn't lower points.
- Only answers on the sourced known-wrong list cost a try.
- Every right answer hits the wall three times, whatever it scores.
- No timer. This replaces the prototype's 30-second lamp.
- Proof labels, exact text: `Official record`, `The government says`, `Reported by 2 or more`.
- Exact text: `Not on our list yet`, `We read that as “…”`, `Did you mean …?`
- Never claim an answer was saved or sent. Nothing is collected until Phase 4.
- Days change at midnight India time.
- Days played only goes up. There is no streak.
- Respect `prefers-reduced-motion`.
- Parth writes the body of `editDistance` (Task 2).

**Two choices made here, for Parth to confirm**
1. A question allows 3 tries. A known-wrong answer uses one and also opens the next paid hint, so the next right answer scores less.
2. The wall falls and the rocket launches only if all 7 are cracked, as in the prototype. Otherwise the player goes straight to the results.

## Review Focus

1. **Refreshing or closing mid-game:** the player returns to the same question with the same points, hints and tries. (Task 5)
2. **Today's file is missing, but the host sends back its home page with status 200:** the backup day loads, labelled as a repeat, with no blank screen. (Task 5)
3. **The phone keyboard opens:** the question and answer box both stay visible. (Task 7)
4. **The same answer is sent twice, or the button is tapped twice during an animation:** it counts once. (Tasks 4 and 7)
5. **Storage is blocked, as in some private windows:** the game still plays, without saving. (Task 5)

## File Structure

| File | Job |
|---|---|
| `src/day/types.ts`, `src/day/validateDay.ts` | Shape of a day, and the check that every fact has proof |
| `src/day/loadDay.ts` | India date, loading today's file, backup |
| `src/judge/editDistance.ts`, `src/judge/judge.ts` | Reading a typed answer |
| `src/game/game.ts` | Tries, hints, points |
| `src/game/storage.ts`, `src/game/share.ts` | Saved progress, share text |
| `src/cave/scene.svg.txt`, `src/cave/CaveEngine.ts`, `src/cave/Cave.tsx` | The drawing and its motion |
| `src/ui/*.tsx`, `src/App.tsx`, `src/styles.css` | Screens |
| `public/days/YYYY-MM-DD.json`, `public/days/backup.json` | Questions |

Tests sit beside each file as `*.test.ts` or `*.test.tsx`.

---

### Task 1: Project setup, and a day that must have proof

**Files:** Create the Vite `react-ts` project in the repo root (keep `PROJECT.md`, `design/` and `docs/`), `src/day/types.ts`, `src/day/validateDay.ts`, `src/day/fixture.ts`, `src/day/validateDay.test.ts`

**Interfaces, produces:**

```ts
type Topic = 'Fun' | 'India' | 'Money and you' | 'World' | 'Politics and civics' | 'Science and tech' | 'This day in history'
type ProofLabel = 'Official record' | 'The government says' | 'Reported by 2 or more'
type HitStyle = 'smash' | 'pinball' | 'meteor' | 'drill'
interface Source { title: string; url: string; quote: string }
interface Accepted { name: string; match: string[]; why: string; proof: ProofLabel; sources: Source[] }
interface KnownWrong { match: string[]; why: string; sources: Source[] }
interface Question { id: string; topic: Topic; style: HitStyle; text: string; freeHint: string; hints: [string, string]; fact: string; accepted: Accepted[]; wrong: KnownWrong[] }
interface BiasGap { story: string; reports: [{ name: string; url: string; leftOut: string }, { name: string; url: string; leftOut: string }] }
interface Day { date: string; questions: Question[]; biasGap?: BiasGap }
const TOPICS: Topic[]
function validateDay(day: unknown): string[]   // problems found; empty means valid
function makeDay(): Day                        // fixture.ts: a valid 7-question day for tests
```

- [ ] **Step 1:** `git init`, set up Vite, install Vitest, jsdom and Testing Library, set Vite `base: './'`, add an `npm test` script (`vitest run`), and ignore `node_modules` and `dist`. Run `npm run build`. Expected: exits 0.
- [ ] **Step 2: Write the failing tests**

```ts
test('a full sourced day has no problems', () => expect(validateDay(makeDay())).toEqual([]))
test('needs 7 questions in topic order', () => {
  const d = makeDay(); d.questions.reverse()
  expect(validateDay(d).join()).toContain('topic order')
})
test('an accepted answer needs a source', () => {
  const d = makeDay(); d.questions[0].accepted[0].sources = []
  expect(validateDay(d).join()).toContain('no source')
})
test('a known-wrong answer needs a source', () => {
  const d = makeDay(); d.questions[0].wrong[0].sources = []
  expect(validateDay(d).join()).toContain('no source')
})
test('"Reported by 2 or more" needs 2 different sites', () => {
  const d = makeDay(), a = d.questions[0].accepted[0]
  a.proof = 'Reported by 2 or more'; a.sources = [a.sources[0], a.sources[0]]
  expect(validateDay(d).join()).toContain('2 different sites')
})
test('one phrase cannot be both right and wrong', () => {
  const d = makeDay(); d.questions[0].wrong[0].match = [...d.questions[0].accepted[0].match]
  expect(validateDay(d).join()).toContain('both right and wrong')
})
test('a web page is not a day', () => expect(validateDay('<!doctype html>')).not.toEqual([]))
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, `validateDay` missing.
- [ ] **Step 4:** Implement `validateDay` and `makeDay`. Source links must start with `https://`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit `set up project and day validation`.

### Task 2: Edit distance (Parth writes this one)

**Files:** Create `src/judge/editDistance.ts`, `src/judge/editDistance.test.ts`

**Interfaces, produces:** `editDistance(a: string, b: string): number`, the fewest single-letter adds, removals or swaps for another letter that turn `a` into `b`.

- [ ] **Step 1: Write the tests, and a function body that throws `not written yet`**

```ts
test.each([['petrl', 'petrol', 1], ['petrol', 'petrol', 0], ['', 'abc', 3], ['kitten', 'sitting', 3], ['loan', 'lone', 2]])(
  '%s to %s is %i', (a, b, n) => { expect(editDistance(a, b)).toBe(n); expect(editDistance(b, a)).toBe(n) })
```

- [ ] **Step 2:** Stop and hand it to Parth. It's a 2D DP problem, LeetCode 72, so it also counts as DSA practice. Give hints if asked, not the answer. The prototype contains a solution (`gap`), so don't open it first.
- [ ] **Step 3:** Run `npm test`. Expected: PASS. Commit `add edit distance`.

If Parth would rather do it later, continue with Tasks 4, 5 and 6, which don't need it.

### Task 3: Judging a typed answer

**Files:** Create `src/judge/judge.ts`, `src/judge/realWords.ts` (start from the prototype's `REAL` list), `src/judge/judge.test.ts`

**Interfaces**
- Consumes: `editDistance`, `Question`, `Accepted`, `KnownWrong`
- Produces:

```ts
type Judged =
  | { kind: 'empty' }
  | { kind: 'right'; answer: Accepted; readAs?: string }
  | { kind: 'wrong'; answer: KnownWrong; readAs?: string }
  | { kind: 'ask'; suggestions: string[] }
  | { kind: 'unlisted'; text: string }          // cleaned text, used to spot repeats
function judge(raw: string, q: Question, opts?: { asTyped?: boolean }): Judged
```

**Rules:** lowercase, and turn punctuation into spaces. Match whole words or phrases, never parts of words. If several phrases match, the longest wins, and a tie goes to the right answer. If nothing matches, try spelling: only words of 4 or more letters, same first letter, distance 1, or 2 when the listed word has 8 or more letters. Fix it silently only if there is one closest word and the typed word isn't in `realWords`. Otherwise return `ask`. `asTyped: true` skips spelling, for when the player says no.

- [ ] **Step 1: Write the failing tests.** The test question accepts `loan`, `emi`, `karz`, `petrol`, and has `fixed deposit` as known wrong.

```ts
test('ignores case and punctuation', () => expect(judge(' My EMI!! ', q).kind).toBe('right'))
test('accepts desi words', () => expect(judge('karz', q).kind).toBe('right'))
test('does not match inside a word', () => expect(judge('premier', q).kind).toBe('unlisted'))
test('fixes one clear typo and says so', () => expect(judge('petrl', q)).toMatchObject({ kind: 'right', readAs: 'petrol' }))
test('asks when the typed word is real', () => expect(judge('load', q)).toEqual({ kind: 'ask', suggestions: ['loan'] }))
test('asks when two words are equally close', () => expect(judge('marx', twoClose)).toEqual({ kind: 'ask', suggestions: ['mars', 'mark'] }))
test('takes the typed word after a no', () => expect(judge('load', q, { asTyped: true }).kind).toBe('unlisted'))
test('known wrong', () => expect(judge('fixed deposit', q).kind).toBe('wrong'))
test('longest phrase wins', () => expect(judge('loan fixed deposit', q).kind).toBe('wrong'))
test('blank is empty', () => expect(judge(' ?! ', q).kind).toBe('empty'))
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `judge`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `judge typed answers`.

### Task 4: Tries, hints and points

**Files:** Create `src/game/game.ts`, `src/game/game.test.ts`

**Interfaces**
- Consumes: `Judged`
- Produces:

```ts
interface Result { points: number; solved: boolean; answer?: string }
interface Game { phase: 'asking' | 'told' | 'out'; index: number; wrongs: number; paidHints: 0 | 1 | 2; freeHint: boolean; tried: string[]; results: Result[] }
type Action = { type: 'answer'; judged: Judged; text: string } | { type: 'hint' } | { type: 'skip' } | { type: 'next' }
function newGame(): Game
function play(g: Game, a: Action): Game        // pure; returns the same object if nothing changes
function score(g: Game): number
```

`tried` holds this question's cleaned answers and is cleared by `next`.

- [ ] **Step 1: Write the failing tests.** Small helpers `right()`, `wrong(text)` and `unlisted(text)` build actions.

```ts
test('points are 100, 70, 40', () => {
  expect(score(run(right()))).toBe(100)
  expect(score(run(hint, right()))).toBe(70)
  expect(score(run(hint, hint, right()))).toBe(40)
})
test('a known-wrong answer opens a paid hint', () => expect(run(wrong('fd'))).toMatchObject({ wrongs: 1, paidHints: 1 }))
test('three different wrong answers end the question with 0', () =>
  expect(run(wrong('a'), wrong('b'), wrong('c'))).toMatchObject({ phase: 'told', results: [{ points: 0, solved: false }] }))
test('unlisted answers never cost anything', () => {
  const g = run(...'abcdefghij'.split('').map(unlisted))
  expect(g).toMatchObject({ wrongs: 0, paidHints: 0, phase: 'asking', freeHint: true })
  expect(score(play(g, right()))).toBe(100)
})
test('the free hint needs two different unlisted answers', () => {
  expect(run(unlisted('a'), unlisted('a')).freeHint).toBe(false)
  expect(run(unlisted('a'), unlisted('b')).freeHint).toBe(true)
})
test('the same wrong answer counts once', () => expect(run(wrong('a'), wrong('a')).wrongs).toBe(1))
test('a second right answer is ignored', () => expect(run(right(), right()).results).toHaveLength(1))
test('skip gives 0', () => expect(run(skip).results[0]).toMatchObject({ points: 0, solved: false }))
test('next clears tries and hints', () => expect(run(wrong('a'), right(), next)).toMatchObject({ index: 1, wrongs: 0, paidHints: 0, tried: [] }))
test('next after question 7 ends the day', () => expect(sevenRight().phase).toBe('out'))
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `play`. `ask` and `empty` change nothing.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `add game rules`.

### Task 5: Loading the day, saving progress, sharing

**Files:** Create `src/day/loadDay.ts`, `src/game/storage.ts`, `src/game/share.ts`, and a test for each

**Interfaces**
- Consumes: `validateDay`, `Day`, `Game`, `score`
- Produces:

```ts
function todayInIndia(now: Date): string                                       // YYYY-MM-DD
function loadDay(now: Date, get?: typeof fetch): Promise<{ day: Day; repeat: boolean }>
interface Store { load(date: string): Game | null; save(date: string, g: Game): void; finish(date: string): void; daysPlayed(): number }
function makeStore(box?: Storage): Store                                       // key 'utr:v1'
function shareText(g: Game, daysPlayed: number): string
```

`loadDay` tries `days/<date>.json` under `import.meta.env.BASE_URL`, then `days/backup.json` with `repeat: true`. If both fail, it throws. Progress on a repeat is saved under today's date.

- [ ] **Step 1: Write the failing tests**

```ts
test('the day changes at midnight in India', () => {
  expect(todayInIndia(new Date('2026-12-26T18:29:00Z'))).toBe('2026-12-26')
  expect(todayInIndia(new Date('2026-12-26T18:30:00Z'))).toBe('2026-12-27')
})
test('a missing day uses the backup', async () => expect((await loadDay(now, only('backup.json'))).repeat).toBe(true))
test('a web page sent as 200 uses the backup', async () => expect((await loadDay(now, htmlThenBackup)).repeat).toBe(true))
test('a day with a missing source uses the backup', async () => expect((await loadDay(now, brokenThenBackup)).repeat).toBe(true))
test('throws when both fail', async () => { await expect(loadDay(now, nothing)).rejects.toThrow() })

test('progress comes back', () => { s.save('2026-12-26', g); expect(makeStore(box).load('2026-12-26')).toEqual(g) })
test('a new date starts fresh', () => { s.save('2026-12-26', g); expect(s.load('2026-12-27')).toBeNull() })
test('a day counts once, and missed days take nothing', () => {
  s.finish('2026-12-26'); s.finish('2026-12-26'); s.finish('2026-12-30'); expect(s.daysPlayed()).toBe(2)
})
test('blocked or damaged storage does not crash', () => {
  expect(makeStore(throwingBox).load('x')).toBeNull(); expect(makeStore(boxWith('{oops')).daysPlayed()).toBe(0)
})
test('share text gives no answers away', () => {
  const t = shareText(finished, 3)
  expect(t).toBe('Under the Rock\n🟨🟨🟨🟨🟨🟨⬛\n6 of 7 cracked, 540 points\n3 days out of the rock')
  expect(t).not.toContain('petrol')
})
```

One day reads `1 day out of the rock`.

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement all three files.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit `load days, save progress, share`.

### Task 6: Move the cave into the project

**Files:** Create `scripts/extract-scene.mjs`, `src/cave/scene.svg.txt` (generated), `src/cave/CaveEngine.ts`, `src/cave/Cave.tsx`, `src/cave/CaveEngine.test.ts`

**Interfaces, produces:**

```ts
type Throw = { word: string; kind: 'right' | 'wrong' | 'unlisted'; crack: number; style: HitStyle; points: number }
class CaveEngine {
  constructor(root: HTMLElement, opts: { reducedMotion: boolean })
  setSolved(solved: boolean[]): void        // draw at once, used on load and refresh
  throwAnswer(t: Throw): Promise<void>      // resolves when the animation ends
  launch(): Promise<void>                   // wall falls, rocket goes
  skipLaunch(): void                        // makes launch() resolve now
  destroy(): void
}
function Cave(props: { onReady(engine: CaveEngine): void }): JSX.Element
```

- [ ] **Step 1:** Write `extract-scene.mjs`. It copies the main `<svg …>…</svg>` (from line 25) out of the prototype unchanged. Run it. Expected: the file has 7 `data-crack` paths and 60 `data-shard` groups.
- [ ] **Step 2: Write the failing tests,** in jsdom with fake timers and a stubbed `requestAnimationFrame`

```ts
test('drawing 3 solved leaves 3 cracks open', () => { e.setSolved([true, true, true, false, false, false, false]); expect(openCracks(root)).toBe(3) })
test.each(['right', 'wrong', 'unlisted'] as const)('%s resolves', async (kind) => { await finish(e.throwAnswer({ ...base, kind })) })
test('only a right answer opens the crack', async () => { await finish(e.throwAnswer({ ...base, kind: 'unlisted' })); expect(openCracks(root)).toBe(0) })
test('a 40-point answer still opens it fully', async () => { await finish(e.throwAnswer({ ...base, kind: 'right', points: 40 })); expect(openCracks(root)).toBe(1) })
test('reduced motion resolves without frames', async () => { await still.throwAnswer(base) })
test('skipLaunch ends the launch', async () => { const p = e.launch(); e.skipLaunch(); await p })
test('destroy stops the frames', () => { e.destroy(); expect(cancelAnimationFrame).toHaveBeenCalled() })
```

- [ ] **Step 3:** Port the prototype's `Component` motion into `CaveEngine`: `CRACKS`, `paint`, `tick`, `throwAnswer`, `hit`, `outline`, bats, chips, puffs, the launch. Change only these things:
  - Remove the lamp, fuse, `burning`, `watch` and `timeUp`, and every question, score or text state.
  - `hits` is always 3. The number pops up once, on the last hit, showing `points`.
  - Use `crack` directly instead of `3 + idx`. All 7 cracks start closed.
  - The sign (slab) and flying answer block stay as HTML elements that `Cave` renders and the engine moves.
- [ ] **Step 4:** `Cave.tsx` puts the scene in with `?raw` and `dangerouslySetInnerHTML`. This is safe because the file is ours and fixed. It's memoised so React never redraws over the engine.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit `move the paper cave into the app`.

### Task 7: The screens

**Files:** Create `src/ui/Sign.tsx` (question, message, hints), `src/ui/AnswerBar.tsx`, `src/ui/Proof.tsx`, `src/ui/Results.tsx`, `src/ui/useStage.ts`, `src/App.tsx`, `src/styles.css`, `src/App.test.tsx`

**Interfaces**
- Consumes: everything above
- Produces: `App(props: { load?: typeof loadDay; store?: Store; makeEngine?: (root: HTMLElement) => CaveEngine })`. Tests pass a fake engine that resolves at once.

**What each screen shows**
- **Asking:** topic and `4 of 7`, the question, any message and opened hints, the answer box, `Crack it`, `Hint (70 points)` or `Hint (40 points)`, and `Skip`.
- **Told:** points, why, `We read that as “…”` if used, the proof label, and source links that open in a new tab. If the question was missed, show the first accepted answer. The last button reads `Bring it down` if all 7 are cracked, otherwise `See my day`.
- **Results:** the prototype's newspaper with facts learned, days out of the rock, the bias gap if the day has one, `Share my day`, and a flip side with every accepted answer.
- **Unlisted message:** `Not on our list yet. That one was free, so try another.` The bats still carry the word off.
- **Repeat label:** `A day from our backup, not today's news`
- **Load failure:** `Today's questions didn't load.` with a `Try again` button.

**Layout:** `useStage` scales the 390 × 844 stage to fit. The answer bar sits outside the scaled stage, fixed above the keyboard using `visualViewport`. While the keyboard is open, the sign moves into the visible area.

- [ ] **Step 1: Write the failing tests**

```ts
test('plays a whole day to the results', async () => { /* answer all 7 */ expect(await screen.findByText(/7 of 7 cracked, 700 points/)).toBeVisible() })
test('shows the proof label and link after a right answer', async () => {
  await answer('petrol'); expect(screen.getByText('Official record')).toBeVisible()
  expect(screen.getByRole('link', { name: /RBI/ })).toHaveAttribute('href', expect.stringMatching(/^https:/))
})
test('Did you mean: yes uses the suggestion, no uses the typed word', async () => { /* 'load' → Yes → right; 'load' → No → "Not on our list yet" */ })
test('a double tap during the animation counts once', async () => { /* slow engine; two clicks */ expect(engine.throwAnswer).toHaveBeenCalledTimes(1) })
test('refreshing keeps the question, hints and points', async () => { /* solve 1, hint on 2, remount */ expect(screen.getByText('2 of 7')).toBeVisible(); expect(screen.getByText('Hint (40 points)')).toBeVisible() })
test('one missed question skips the launch', async () => { expect(engine.launch).not.toHaveBeenCalled() })
test('a backup day is labelled', async () => { expect(screen.getByText(/from our backup/)).toBeVisible() })
test('a failed load offers Try again', async () => { expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible() })
test('share falls back to copying', async () => { /* no navigator.share */ expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Under the Rock')) })
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Build the screens with the prototype's colours, shapes and fonts (Baloo 2 and Rozha One, through `@fontsource`). Save after every change to the game, and call `finish` once the phase is `out`.
- [ ] **Step 4:** Run `npm test` and `npm run build`. Expected: both pass.
- [ ] **Step 5:** Open it in the browser at 375 × 812, 360 × 640 and desktop. Play a full day, plus one with a skip. Expected: nothing cut off, no console errors, and the launch plays.
- [ ] **Step 6:** Commit `add game screens`.

### Task 8: One real day, checked by hand

**Files:** Create `public/days/backup.json`, `public/days/<first live day>.json`, `src/day/days.test.ts`

- [ ] **Step 1: Write the failing test.** It loads every file in `public/days` and expects `validateDay` to return `[]`, plus at least 2 files.
- [ ] **Step 2:** Write 7 backup questions on facts that don't go out of date. Four can start from the prototype, but each fact needs a new source: open the page, copy the exact supporting line into `quote`, and drop anything that can't be sourced.
- [ ] **Step 3:** Write 7 questions for the first live day, chosen when this task starts, following the PDF's "Rules for every question". The bias gap is optional.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Parth opens every source link and approves all 14 questions. Fix or drop what he rejects. Commit `add first real day and backup`.

### Task 9: Gate 3, then going online

- [ ] **Step 1:** Run `npm test` and `npm run build` fresh and keep the output.
- [ ] **Step 2: Gate 3.** Parth plays on his own phone over home Wi-Fi (`npm run dev -- --host`) and says what feels wrong. Fix it before moving on.
- [ ] **Step 3:** Code review of the whole phase, then a short own-the-code check.
- [ ] **Step 4: Gate 4.** Only after Parth says yes: put it on GitHub and turn on GitHub Pages. It's free for public projects, and Phase 3 publishes by merging there anyway. Parth creates the repo and signs in himself.
- [ ] **Step 5:** Play the live link on a phone. Phase 1 is done when that works.

## Not in this phase

Saving players' answers, the fun or boring tap, the proof gate, bots, planted lies, the evening script and the open crack.
