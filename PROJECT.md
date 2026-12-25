# Under the Rock

**Goal and who it is for:** a daily Indian news game. 7 questions, about 5 minutes, for people who want to know the news without reading exam-style quizzes.

**Full plan:** `Under the Rock.pdf` on the Desktop (25 December 2026). Where this file differs, this file wins.

**Current step:** Step 5 of 7, Build. Phase 1, Task 1 of 9 is done. Plan: `docs/superpowers/plans/2026-12-25-phase-1-the-game.md`

**Design:** `design/reference/paper-cave.dc.html`, the working prototype from 24 December

**Ship date:** none. Parth sets the pace

**Main mechanic:** the proof gate. Each question is built backwards from sourced facts, and is published only if it passes the checks.

## Order

No dates. Each step starts when Parth feels ready. Ignore the schedule in the PDF.

| Step | What | Done when |
|---|---|---|
| 1 | Phase 1: the game | It works on a phone |
| 2 | Test setup: the rest of the 21 questions, and a check that open sources cover all 7 topics | Every fact has its source saved |
| 3 | 3-day test with 10 friends | Every typed answer is saved |
| 4 | Silent day. Decide that night | Build, change or drop |
| 5 | Phase 2: the proof gate | Before and after scores exist |
| 6 | Phase 3: daily running | 3 days run, and all 21 questions pass a hand check |
| 7 | Phase 4: 10 friends for a week | Results are published, good or bad |

**Silent day rule, fixed before the test**
- Build: Parth misses it, and at least 3 of 10 friends ask for it.
- Change: they finished all three days, but nobody asks.
- Drop: fewer than 5 finish day 3.
- A weak result could be the form's fault, so lean towards change before drop.

## How success is measured

- Lies wrongly accepted, and true facts wrongly rejected, compared with one plain AI prompt.
- All 49 questions from one week checked by hand. No public launch if any fact is wrong.
- At least 70% of players' true first answers are already on the list (a guess).
- Fun or boring tap after each question.
- How many of 10 friends play on day 7 without a reminder.

**Latest score:** none yet

## Hard rules

- Daily DSA comes first.
- No fact gets in without a source. AI agreement is never called proof.
- News sites give only headlines and links. AI reads open official pages.
- Parth approves each day before it is published, for at least the first 30 days.
- Never cut the quote check, the solve check or the planted lies.

## Decisions, each with its reason

1. **Swap check uses the supporting facts**, or is marked "not applicable". Reason: most good questions ask why, and a reason can't be swapped cleanly. The source must state the reason itself.
2. **Unlisted answers are always free.** They show "Not on our list yet" and are saved for checking. Reason: it's our miss, not the player's.
3. **Only answers on a sourced "known wrong" list cost a try**, and the game shows why they're wrong.
4. **One free hint per question, after two unlisted answers.** It doesn't lower the points. Reason: players shouldn't pay for our gap.
5. **Points:** 100, then 70 after one paid hint, 40 after two.
6. **Count free hints per question.** Reason: many free hints suggest a thin answer list.
7. **The 3-day test uses one Google Form a day.** Reason: it saves typed answers without a website or database. Tries and hints first get tested in Phase 1.
8. **Start with 40 hand-checked facts, 20 kept unseen**, with one overall score. Reason: checking 100 by hand is a lot before the checker exists. Grow it later. Even 0 mistakes in 20 could hide an error rate of about 14%.
9. **Work in parallel with FrictionLabs.** Reason: Parth has the time now.
10. **Build Phase 1 before the friends test.** Reason: Parth wants to start, and the prototype already does most of it. Phase 2 still waits for the silent day.
11. **No schedule.** Reason: Parth wants to work at his own pace.

**Still open:** whether the friends test uses the real game or Google Forms (decision 7). The real game would need a small way to save typed answers. Decide after Phase 1.

## Rejected ideas, each with its reason

- Charging a try for unlisted answers: it punishes players for our missing answers.
- Waiting for FrictionLabs to ship first: Parth chose to run both.

## Next action

Task 2: Parth writes `editDistance`. Tasks 4, 5 and 6 can be done before it.
