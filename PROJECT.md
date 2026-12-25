# Under the Rock

**Goal and who it is for:** a daily Indian news game. 7 questions, about 5 minutes, for people who want to know the news without reading exam-style quizzes.

**Full plan:** `Under the Rock.pdf` on the Desktop (25 December 2026). Where this file differs, this file wins.

**Current step:** Step 5 of 7, Build. Phase 1 is built, and its questions are approved. Next is the code check, then the decision about going online. Plan: `docs/superpowers/plans/2026-12-25-phase-1-the-game.md`

**Design:** `design/reference/paper-cave.dc.html`, the working prototype from 24 December

**Ship date:** none. Parth sets the pace

**Main mechanic:** the proof gate. Each question is built backwards from sourced facts, and is published only if it passes the checks.

**Tech stack**
- Vite, React and TypeScript: Parth's prototype was already a web page, and types catch broken question files. Rejected: a server and database, because everyone gets the same questions.
- Plain CSS and SVG with one small animation class. Rejected: an animation library, because the prototype already had its own motion.
- One JSON file per day. Rejected: a content system, until daily running needs it.

**Look and motion:** cosy, funny, handmade. The special moment is the rocket launch, only when all 7 are cracked. Text and buttons stay still. With reduced motion, the shaking and flying are removed.

**Research:** `RESEARCH.md`, 25 December 2026.

**Quality items**
- Now: works on phones, loading and error screens, keyboard use, saved progress, 8-second timeout with a backup day, no known problems in packages.
- Later: share preview picture, saving typed answers, error tracking once it is live.
- Skipped: login, database, cache, scaling. There is no server.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Play it on this computer |
| `npm test` | All tests |
| `npm run check-quotes` | Opens every source and checks that the quoted line is really there |
| `npm run real-words` | Run after adding a day, so real words aren't mistaken for typos |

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
- Sensitive topics are handled with care: no jokes about harm, loss or anyone's community.
- No political figures, parties, party symbols or slogans. Nobody is praised. Offices such as "the President" are fine.
- No party maps, no flags on the wall. Drawings are everyday objects only.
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
11. **No schedule.** Reason: Parth wants to work at their own pace.
12. **Claude wrote `editDistance`.** Reason: Parth asked Claude to do everything. Parth should still be able to explain it.
13. **The fact at the end of each question needs its own source too.** Reason: the proof gate covers everything a player is told.

14. **A known-wrong answer costs a try only if it is the whole answer.** Reason: "MPs elected by the public" is true, but holds the word "public".
15. **Answers with "not", "except" or a reversed meaning are free and never score.** Reason: a true answer must not be punished, and a false one must not win.
16. **Every answer shows the full story in plain lines, and each line has its own quote.** Reason: Parth wants the complete news, with nothing invented. Jokes stay in the question and the line under the answer, never in the story.
17. **Questions change form:** riddles, a trick question, spot the made-up one, guess the amount. Reason: "Name one..." seven times was dull.
18. **Cave paintings.** Each question has a chalk drawing on the wall. Cracking it lights the drawing in its topic's colour and adds it to a mural of the day. Reason: the wall was empty, and curiosity about what comes next kept people playing in the best study we found. `picture` in the day file picks the drawing, and it must never give the answer away.
19. **One colour per topic**, on the question card and in the torchlight. Reason: every question looked the same.
20. **Small effects for taps, big ones only for right answers.** Reason: in the same study, louder feedback on everything made the game worse.
21. **The cave is drawn as stacked sheets**, and a quiet cave redraws 30 times a second. Reason: it lagged on Parth's phone, because every small movement redrew about 1,000 shapes. Keep still things and moving things on separate sheets in `scene.svg.txt`. On a computer slowed down 6 times, work per picture fell from 32 to 11 ms when still, 63 to 33 in a throw and 48 to 35 in the launch.

**Later, small things from the review:** saying the same wrong answer in other words costs another try; Hint clears a half-typed answer; the third wrong answer loses its source link; the cave keeps drawing when idle, which uses battery; if sharing is blocked there is no text to copy; small text on tiny or sideways phones; "Official record" is used for constitutionofindia.net, which isn't a government site.

**Still open:** whether the friends test uses the real game or Google Forms (decision 7). The real game would need a small way to save typed answers. Decide after Phase 1.

## Rejected ideas, each with its reason

- Burning and folding 3D paper: heavy for cheap phones, and not needed.
- Random surprises on every tap: variety on its own did not keep people playing.
- Charging a try for unlisted answers: it punishes players for our missing answers.
- Waiting for FrictionLabs to ship first: Parth chose to run both.

## Approvals

- **25 December 2026:** Parth approved all 14 questions, in `2026-12-26.json` and `backup.json`, as they stood at commit `e0add08`. Any later change to their wording, answers or sources needs a new yes.
- **25 December 2026:** Parth played it on a phone and said it runs smoothly.

## Next action

1. Parth explains the main parts of the code in their own words, `editDistance` included (own-the-code check).
2. Parth decides about putting it online (Gate 4). Nothing is pushed or public before that.
