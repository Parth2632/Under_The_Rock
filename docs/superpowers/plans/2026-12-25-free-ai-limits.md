# Free AI Limits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make one day of questions with Groq, and Gemini as the backup, inside their free limits and with tokens to spare, so it no longer needs the Claude app.

**Architecture:** `maker/ask.ts` already sends packets in small pieces and falls back to Gemini. This plan puts a saved-reply store and a token budget in front of it, then adds drafting. Code checks still run first, because they are free. Parth still approves every day.

**Tech Stack:** Node 22, TypeScript, Vitest. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-25-make-tomorrow.md`

## The three mechanics

1. **Never pay twice.** Every good reply is saved under a fingerprint of the model, instructions, answer format and piece. If a run stops, the next one continues from there with the same model. (Known technique: caching by content.)
2. **Budget with a locked reserve.** Before sending, code estimates the cost and refuses if it would go past the cap. 20% stays locked for the last check, so a day never gets stuck one step from the end. (Known technique: admission control.)
3. **Cheapest check first.** Code checks, then the line checker, then the blind player, which costs the most. A draft that fails one step never reaches the next.

## What it costs

Measured on the 27 December work, at about 4 letters per token. "Guess" means it hasn't been run yet.

| Step | Requests | Tokens |
|---|---|---|
| Line checker, 25 lines | 3 | 3,700 in |
| Blind player, 10 questions | 10 | 23,000 in |
| Writing 7 drafts | 7 | 60,000 in and out (guess) |
| Hidden thinking and answers in both checks | | 15,000 (guess) |
| Two repair rounds | about 12 | 30,000 (guess) |
| **One day** | **about 32** | **about 130,000** |

Groq's page lists 10 requests and 8,000 tokens a minute, 100 requests and 200,000 tokens a day, for `openai/gpt-oss-120b`. At 8,000 a minute, 130,000 tokens take at least 16 minutes. Google shows Gemini's limits only inside the account, so Parth reads them there.

## Global Constraints

- Keys live only in `.env.local`. They are never printed, saved in logs or put in the game's code.
- Free plans only. No billing is turned on. Only public page text and our own drafts are sent, because Google may use free-plan text to improve its products.
- One model answers a whole packet. Replies from two models are never mixed, because the traps only prove the model that saw them.
- A provider may check lines only after its trial on the 58-line answer key: 0 lies accepted, at most 1 overreach accepted, at most 3 true lines rejected (raised from 2 by Parth on 25 December 2026, after Groq's first scores).
- The model that writes a day never checks it.
- No political figures or parties. News sites give only headlines and links. Nothing is published without Parth's yes to that exact day.
- Daily caps: 160,000 tokens and 80 requests on Groq. Gemini's caps are 80% of what Parth's account shows.

## Review Focus

- The run is stopped halfway, or the computer sleeps: the next run continues and pays only for what is missing.
- The service counts more tokens than we guessed: the real count from its reply is what gets saved.
- Two runs start at once: the second one refuses, so they can't both spend the same tokens.
- The usage file is damaged: stop with a clear message. Never treat it as "nothing used".
- A page contains text aimed at the AI: it is data, and the finished draft still has to pass every code check.

---

### Task 1: Trial both providers (needs Parth's new keys)

**Files:** Modify `PROJECT.md` (score table). `npm run day trial` already exists.

**Interfaces:** Produces the choice of checker that Tasks 3 and 4 use.

- [ ] **Step 1:** Parth deletes the two keys pasted in chat, makes new ones, and puts them in `.env.local` as `GROQ_API_KEY=` and `GEMINI_API_KEY=`.
- [ ] **Step 2:** Run `npm run day trial groq` and `npm run day trial gemini`. Expected: a line such as `55 of 58 right. Lies accepted: 0 of 16.`
- [ ] **Step 3:** Compare with the pass mark above. If neither passes, stop and tell Parth. Claude stays the checker.
- [ ] **Step 4:** Add both scores to the table in `PROJECT.md` and commit.

### Task 2: Saved replies and the token budget

**Files:** Create `maker/budget.ts`, `maker/budget.test.ts`. Modify `maker/ask.ts`, `maker/ask.test.ts`.

**Interfaces:**
- Consumes: `askAll`, `Provider`, `Tools` from `maker/ask.ts`.
- Produces:
  - `interface Use { at: number; provider: string; tokens: number }`
  - `openBudget(file: string, now: () => number): Budget`
  - `Budget.allows(p: Provider, tokens: number, last: boolean): boolean`
  - `Budget.spend(p: Provider, tokens: number): void`, `Budget.left(p: Provider): { tokens: number; requests: number }`, `Budget.close(): void`
  - `Provider` gains `dayTokens: number; dayRequests: number`. `Tools` gains `budget: Budget; saved: Map<string, Item[]>; keep: (print: string, replies: Item[]) => void`

- [x] **Step 1: Write the failing tests** in `maker/budget.test.ts`, with Groq at 160,000 tokens and 80 requests:

```ts
test('ordinary work stops at 80% of the cap, and the last check may use the rest', () => {
  b.spend(groq, 127_000)
  expect(b.allows(groq, 2_000, false)).toBe(false)
  expect(b.allows(groq, 2_000, true)).toBe(true)
  expect(b.allows(groq, 34_000, true)).toBe(false)
})
test('use counts for 24 hours, then comes back', () => {
  b.spend(groq, 160_000)
  clock += 23 * HOUR; expect(b.left(groq).tokens).toBe(0)
  clock += 2 * HOUR; expect(b.left(groq).tokens).toBe(160_000)
})
test('use is still counted after a restart', () => {
  b.spend(groq, 5_000); b.close()
  expect(openBudget(file, now).left(groq).tokens).toBe(155_000)
})
test('a damaged file stops the run', () => { writeFileSync(file, '{oops'); expect(() => openBudget(file, now)).toThrow(/usage file/) })
test('a second run is refused while the first is open', () => { expect(() => openBudget(file, now)).toThrow(/already running/) })
```

  A rolling 24 hours is used because it is safe whether a service resets at midnight or counts back a day.
- [x] **Step 2:** Run `npx vitest run maker/budget`. Expected: FAIL, no such file.
- [x] **Step 3:** Implement `maker/budget.ts`. One JSON line per use in `work/usage.jsonl`. The lock is `work/usage.lock`, made with the `wx` flag and holding the process id. A lock whose process is gone is replaced.
- [x] **Step 4:** Add tests to `maker/ask.test.ts`:

```ts
test('a stopped run continues with the pieces it already has', async () => { /* piece 2 fails once on both; second askAll */ expect(sentSecondTime).toEqual([['L1'], ['L2'], ['L3']]) })
test('a saved reply from groq is never used for gemini', () => { expect(geminiSent.flat()).toEqual(['L0', 'L1', 'L2', 'L3']) })
test('nothing is sent when the budget says no', () => { expect(sent).toHaveLength(0); expect(message).toMatch(/daily cap/) })
test('the real token count from the reply is what gets spent', () => { expect(spent).toEqual([1234]) })
```

- [x] **Step 5:** In `askAll`, look in `saved` first, then `budget.allows`, then send, then `spend(usage.total_tokens)` and `keep`. Estimate as `letters / 3 + ANSWER_TOKENS`, which is higher than the 4 letters per token above on purpose. A failed request spends its estimate. Save replies in `work/replies/<fingerprint>.json`.
- [x] **Step 6:** Run `npx vitest run maker`. Expected: all pass. Commit.

### Task 3: Spend less on each check

**Files:** Modify `maker/packet.ts` (`PAGE_PART`), `maker/cli.ts`, `maker/maker.test.ts`.

**Interfaces:** Consumes `Budget` from Task 2. Produces `npm run day usage`, and `ask` running support before solve.

- [x] **Step 1: Write the failing tests:** `the blind player is asked only about questions whose lines all passed`, `a question that passed the blind player and has not changed is not asked again`, and `usage prints tokens and requests left for each provider`.
- [x] **Step 2:** Run them. Expected: FAIL.
- [x] **Step 3:** `ask` runs the line checker, scores it, then builds the blind player's packet from the questions still standing. Save each blind result in `settled.json` under a fingerprint of the question, its answers and its pages.
- [ ] **Step 4 (waits for keys):** Try `PAGE_PART` at 4,000 letters in place of 8,000. Keep it only if the blind player reaches the same 10 of 10 on the 27 December questions, because it halves the biggest cost.
- [x] **Step 5:** Run `npx vitest run maker`. Expected: all pass. Commit.

### Task 4: Drafts without Claude

**Files:** Create `maker/draft.ts`, `maker/draft.test.ts`, `.claude/skills/make-tomorrow/writer.md`. Modify `maker/cli.ts`, `SKILL.md`.

**Interfaces:**
- Consumes: `askAll` and `Budget`, `checkDraft(q, { pages, past, date }): string[]` from `maker/gate.ts`.
- Produces: `draftTopic(topic: Topic, pages: SavedPage[], tools: Tools): Promise<Draft>`, `repair(q: Draft, problems: string[], tools: Tools): Promise<Draft>`, and `npm run day draft <date>`.

- [x] **Step 1:** Write `writer.md` from the "Writing rules" in `SKILL.md`, word for word, plus two approved questions as examples.
- [x] **Step 2: Write the failing tests:** `one topic is one request`, `a draft that fails a code check is repaired with the exact problems, at most twice`, `a topic that still fails is left empty and named`, `a page telling the AI to ignore its rules changes nothing, because the draft still fails the code checks`.
- [x] **Step 3:** Run them. Expected: FAIL.
- [x] **Step 4:** Implement. Pages come from links already picked by `collect`. A page is cut to 6,000 letters. One draft per topic, and a spare only for a topic that fails.
- [x] **Step 5:** Run `npx vitest run maker`. Expected: all pass. Commit.
- [ ] **Step 6 (started, writing was weak):** Make one real trial day. Parth reads it beside the 27 December day. If the questions or jokes are clearly weaker, Claude keeps writing and the free models only check.

### Task 5: One command

**Files:** Modify `maker/cli.ts`, `maker/maker.test.ts`, `SKILL.md`, `PROJECT.md`.

**Interfaces:** Produces `npm run day make <date>`: collect, read, draft, check, ask, score, review. It never publishes.

- [x] **Step 1: Write the failing tests:** `make stops at the review and never writes to public/days`, `make names the empty topics when it can't fill all 7`, `running make again continues where it stopped`.
- [x] **Step 2:** Run them. Expected: FAIL. Implement, and run again. Expected: all pass.
- [x] **Step 3:** Run `npm test`, `npm run build` and `npm run check-quotes` at the same time. Expected: all pass. Commit.

## Not in this plan

- Running on a schedule while the computer is off. It needs an online home for the project and its keys, so it waits for the decision to go online.
- The leaderboard and the everyone-graph. They need a server, and real players.
