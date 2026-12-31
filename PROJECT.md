# Under the Rock

**Goal and who it is for:** a daily Indian news game for people who live under a rock. 2 true stories a day, about 5 minutes. The player is the person in the news and picks what that person did.

**Current step:** Step 7 of 7, Ship. The game is public on GitHub Pages, and with the crowd curve and sign-in on Railway.

**Changed on 30 December 2026:** the game is now two picture stories a day, from 30 December. The design is in `docs/superpowers/specs/2026-12-30-picture-stories.md`. A day without a file in `public/tales` plays the pair from 28, 24, … or 4 days earlier again (`earlier` in `src/story/tales.ts`). The last page has a challenge link and, from 20 other players, what others chose (`src/story/chose.ts`, `/api/v1/tales`). Ready up to 2 January. The daily maker for them is `maker/picture.ts`, not yet proven with the real AIs.

**The ordering game was removed on 31 December 2026** (decision 124): its screens, days, backup days, points on the server and its half of the daily maker. Its code is in Git up to commit `dc74c8d`. Older parts of this file still describe it, and the question game with typed answers before it (in Git up to `4959cdc`). The picture stories win over everything written about those two.

**Ship date:** none. Parth sets the pace

**Main mechanic:** the proof gate. Each story is built from exact quotes and published only if it passes every check.

**Tech stack**
- Vite, React and TypeScript: Parth's prototype was already a web page, and types catch broken question files. Rejected: a server and database, because everyone gets the same questions.
- Plain CSS and SVG with one small animation class. Rejected: an animation library, because the prototype already had its own motion.
- One JSON file per day. Rejected: a content system, until daily running needs it.

**Look and motion:** heavy, gritty, playful. One pixel world: a stone digger breaks the cards and falls into the ground. The special moment is a perfect story, when it drops 40 m further. Never cute, pastel or bouncy. With reduced motion, everything arrives at once.

**Research:** `RESEARCH.md`, 25 December 2026.

**Quality items**
- Now: works on phones, loading and error screens, keyboard use, saved progress, 8-second timeout with a backup day, no known problems in packages.
- Later: share preview picture, saving typed answers, error tracking once it is live.
- Added on 26 December 2026: server, database, Google sign-in, limits on calls, a tested backup.
- Skipped: cache, more than one server copy.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Play it on this computer |
| `npm test` | All tests |
| `npm run check-quotes` | Opens every source and checks that the quoted line is really there |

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

**Latest score, 25 December 2026, one run each on 58 lines from our own corrections:**

| Checker | Right | Lies accepted | Overreaching lines accepted | True lines rejected |
|---|---|---|---|---|
| Plain prompt (baseline), Sonnet | 56 | 0 of 16 | 2 of 19 | 0 of 23 |
| Our instructions, Haiku | 53 | 0 of 16 | 3 of 19 | 2 of 23 |
| Our instructions, Sonnet | 57 | 0 of 16 | 0 of 19 | 1 of 23 |

One line separates Sonnet's two scores, so this doesn't prove our instructions are better. Claude also wrote the answer key.

## Hard rules

- Daily DSA comes first.
- No fact gets in without a source. AI agreement is never called proof.
- News sites give only headlines and links. AI reads open official pages.
- No person reads a day before it is published (Parth, 28 December 2026). The checks in decision 78 decide, and any doubt means the backup day plays.
- Sensitive topics are handled with care: no jokes about harm, loss or anyone's community.
- Important news may name a party or a politician, plainly and with both sides (Parth, 29 December 2026). Light stories never do. No party symbols or slogans anywhere, and nobody is praised.
- Stories in which people were hurt are never played for points. Sensitive topics are avoided, or that part is cut when the story stays true without it (Parth, 29 December 2026). On a very sad day the game can be replaced by a few quiet words. Parth decides that and approves the words each time.
- Nothing is ever sold, advertised or promoted on a quiet day: no share button and no sign-up push (Parth, 29 December 2026).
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
22. **AI helps make each day, and players never talk to an AI.** "Make tomorrow" runs in the Claude app: Claude drafts, code checks, two fresh AIs check, Parth approves. No key, no server, no nightly runs yet. Design: `docs/superpowers/specs/2026-12-25-make-tomorrow.md`.
23. **The checker is tested inside every packet.** Planted lies and our own past mistakes are hidden among the real lines. Miss one and its whole reply is thrown away. Reason: an AI's opinion only counts after it proves itself.
24. **Sonnet with our instructions does the checking.** Reason: best on the 58-line answer key. Each option was scored once, so the gaps could be luck.
25. **Tablets and computers get a full-screen cave, centred.** The question, cave and answer box share one centre line, and rock fills the sides. Reason: a phone-shaped strip looked odd, and a side-by-side version looked off-centre to Parth. Phones never load the extra rock, so they stay fast.
26. **The score graph compares you with your own days.** Seven layers, from Bedrock to Sky, 100 points each, plus topic averages after 3 days. Only the first go at a day file counts. Reason: there is no server, and made-up players would be a lie.
27. **Groq checks, with Gemini as the backup.** Reason: Parth doesn't want making a day to need Claude. If Groq can't finish, Gemini redoes the whole packet, because the traps only prove the model that saw them. Neither is trusted until it passes a trial on the 58-line answer key. This replaces decision 24 once one passes.
28. **Free AI tokens have a budget.** Our caps are 80% of Groq's daily limit, and a fifth of that is kept for the last check. Every good reply is saved, so nothing is paid for twice, and the blind player, the costliest step, only gets questions whose lines all passed. Reason: the free limit must never run out one step before the end. Gemini's cap is a guess until Parth reads the real one in their account.
29. **`npm run day make <date>` does everything up to the review, and never publishes.** Only a service that passes the 58-line test may check a day, and never one that wrote part of it. The blind player's own answer is never added to a question, or a wrong answer could prove itself right. Running it again goes on from where it stopped.
30. **Hugging Face isn't used.** Its free accounts get no credits (its pricing page, 25 December 2026). Groq gives each model its own free limit, so a second Groq model can write instead.

**First real scores on the 58 known lines, 25 December 2026** (pass mark: 0 lies, at most 1 overreach accepted, at most 3 true lines rejected. Parth raised the last one from 2 to 3 after seeing these scores, because a rejected true line only gets rewritten)

| Checker | Right | Lies accepted | Overreaches accepted | True lines rejected | Passed |
|---|---|---|---|---|---|
| Groq gpt-oss-120b, little thinking | 54 | 0 of 16 | 2 of 19 | 2 of 23 | no |
| Groq gpt-oss-120b, medium thinking | 54 | 0 of 16 | 1 of 19 | 3 of 23 | yes |
| The same, asked again on 28 December 2026 | 53 | 0 of 16 | 2 of 19 | 3 of 23 | no |
| Both sets together, a line counts only if both said yes | 53 | 0 of 16 | 1 of 19 | 4 of 23 | not then, the limit was 3 |
| **Read twice, limit 4 (decision 79), 28 December 2026** | 53 | 0 of 16 | 1 of 19 | 4 of 23 | **yes, in use** |

**First real writing by Groq's qwen3.8-27b, 25 December 2026:** clearly weaker than the approved questions. Five questions read: mostly "how many" trivia, hints that say the answer, an out-of-date RBI fact and a joke about a cyclone. A whole real day has not been finished yet.

31. **Gemini writes and Groq checks** (`gemini-4-helium`, because `gemini-helium` took almost a minute for one line). Its questions were clearly better than the Groq writer's, which is now only the backup.
32. **A finished question from a free model is read for sad news too, not only its headline.** The backup writer joked about a real cyclone whose headline said nothing sad.
33. **Proofs grow to the whole sentence in code.** Half sentences lost who or what they were about, so the checker rightly said no.
34. **Nobel birthdays fill "This day in history"** (333 of 366 dates), without Peace winners, because many are political figures.

**First whole real run, 28 December 2026's questions, made on 25 December 2026: not finished.** It wrote all 7 topics, checked them, repaired them and threw out one check that fell for 2 planted lies. After two rounds 2 of 6 had passed everything, then it stopped at our own daily cap. The fixes in 32 and 33 and the new writer rules came after this run, so they are not proven yet.

**News APIs, read on 25 December 2026:** only for finding stories, never as proof. Currents: 250 requests a day, no delay, small commercial use allowed with credit. GNews: 100 a day, 12 hours late, non-commercial only. NewsAPI's free plan is for development only. Currents lists India as a country.

35. **Currents marks big stories, and does nothing else.** Plain code compares its headlines with our official stories, then throws them away. Its docs say AI summaries need separate terms, so its headlines never go to Gemini or Groq. If it is down or has no key, the day goes on without it. Its terms page could not be opened. First real test, 25 December 2026: about 82 usable headlines, from Economic Times, Mint, India Today, News18 and others, the first 60 all under 75 minutes old. It matched 2 of our official stories: DRDO's underwater vehicle (right) and a UN cybercrime treaty (loose). Because the headlines are so recent, a story from the morning can be missed in the evening.

36. **Each topic has its own room.** All seven kinds of news used to share one purple cave. Now the rock, floor and buttons take the topic's colour, and two paper things stand in each room: party hat and present, milestone and lunch box, coins and money pot, globe and suitcase, voting box and files, telescope and rover, pillar and fossil. No party symbols, flags, people or maps of India. The colour changes once, between questions, so nothing extra runs while the cave moves (60 pictures a second in a test with the processor slowed 4 times; not yet tried on a real cheap phone).
37. **The end page shows all seven topics at once.** Tapping one goes to its fact. The graph is small on the first day, because one bar says little. The end stays purple, the cave's own colour.

38. **Daily questions will be made by GitHub Actions with Groq and Gemini** (Parth, 25 December 2026). The laptop can then stay off, and it doesn't use Parth's Claude plan. Claude stays for building the game. Parth still approves every day before it goes in. Not built or tested yet.

39. *(Replaced by 60.)* **The seven cracks are the seven notes of one tune.** Each right answer adds a note and one more voice to the music; the sixth note leaves the tune hanging and the seventh brings it home. Everything is made in the browser from the five notes of Raag Bhupali, so there are no files to load or license, and nothing can clash. Research: `RESEARCH.md`.
40. *(Music part replaced by 60.)* **Sound is on after the first tap, and one button in the corner turns off the music, then everything.** The choice is remembered. iPhones on silent stay quiet. Music has no words and gets softer while a story is open, because this is a reading game. No random rewards or slot-machine tricks.
41. **MIT licence and a public repo.** The plan was private first. Parth chose public on 26 December 2026: https://github.com/Parth2632/Under_The_Rock. The game went online the same day (decision 46).

42. *(Replaced by 60.)* **A day with a missed question gets a soft ending that finishes the tune.** Before, the tune was left hanging, which feels like being blocked. The rocket and the high last note stay for 7 of 7. Research: `RESEARCH.md`.

43. **A phone on its side gets its own layout, and the end page scrolls only its paper.** Sideways, Skip was cut off and the answer box showed one word. Now the cave sits on the left with the question and answer box beside it, and the rocket moves to the middle. Tapping a topic on the end page used to push the header off the screen on laptops and small phones. Skip is quieter than Hint, because it gives the question up.
44. **The same wrong answer in other words is free.** A hint keeps what was being typed, the third wrong answer keeps its source, and blocked sharing shows the text to copy by hand. Checked on 26 December 2026 by playing whole days in Edge, in seven sizes and modes. Not tried on a real phone yet.

45. **Claude checks each day by hand, on top of the AI checks.** First day done this way: 27 December. All its quotes were found, and two loose answers were fixed: "card" had accepted "debit card" and "Aadhaar card", and "waste" had accepted "plastic waste". The risk: no person looks before players do, so Parth's reports as a player matter.
46. **GitHub Pages for the game.** It is free and needs no server. `publish.yml` tests, builds and publishes when `main` changes. Search engines are asked not to list it for now. Live since 26 December 2026: https://parth2632.github.io/Under_The_Rock/
47. **Security leads the backend design.** Parth asked for this on 26 December 2026, as this is their only deployed project. The first audit found no leaked keys in tracked files and no known package problems. It found three gaps, now closed: no content policy, GitHub Actions fixed only by tag, and no package check on each push.
48. **The game and server will share one address.** Planned on Google's hosting, changed by decision 50. The login can then use a cookie that scripts can't read. It means leaving `github.io`, which is cheapest now. Parth approved the design on 26 December 2026.
49. **The streak forgives one missed day in any seven.** It is worked out from the dates played, never stored as a number, and lives on the device. A forgiven day isn't counted as played. A broken streak is never called lost, because the total stays.
50. **No card, ever, and no Vercel.** Parth's rules, 26 December 2026. That rules out Google Cloud Run and Vercel. Proposed instead: Railway's free plan for the game and server, because our FastAPI server runs there unchanged, and Firestore on Firebase's free plan. Runner-up: Cloudflare Workers, which would need a partial rewrite. Parth approved it on 26 December 2026.
51. **The server is built in `server/`** with FastAPI and Firestore, and runs on Railway since 26 December 2026. Run its tests with `uv run pytest` in that folder. They need Java 25 and no account.
52. **The crowd curve is built, and switched off in the published game.** Building with `VITE_CROWD=on` turns it on. It is a smooth hill of the day's scores with your torch on it. It draws only real players, and with fewer than 20 others it shows one dot per player, a head count, and no curve or percentage.
53. **The sign-in screens are built, and switched off in the published game.** They turn on with `VITE_CROWD=on` and `VITE_GOOGLE_CLIENT_ID`. Signing out takes the streak off the device, so two people on one phone never mix. Deleting empties the server and leaves the device alone. Real Google sign-in isn't tested yet.
54. **Each account has a tag, and plays keep no scores.** The security check on 26 December found that a shared browser could mix two people's days, and that crowd plays could be matched to players. Both are fixed and tested. Details: `SECURITY-CHECK.md`.
55. **One box holds the game and the server.** The root `Dockerfile` builds the game with sign-in and the crowd curve on, and `server/app/pages.py` delivers it, so both share one address. GitHub Pages still gets the build with both off. The database key comes from the host's private `FIRESTORE_KEY` setting.
56. **Backups are made with `server/backup.py`, and kept 30 days.** (By hand at first; every night since decision 118.) A restore was proved on a fake database with 1,000 players, not on the real one. A copy only works with the same `PLAYER_KEY`, so that key must also be kept somewhere safe outside Railway.

**57 to 62 were made on 26 December 2026, after Parth played the online game.**

57. **Where sign-in is set up, the game opens only after signing in with Google.** Parth's choice. It loses some visitors, because a wall before the first question costs clicks, and Google refuses sign-in inside LinkedIn's and Instagram's own browsers. The page says so there and offers the link to copy. If the server is down, a signed-in device can still play. The wall is for accounts, not secrecy: the questions are public files.
58. **One signed-in device for each account.** Parth's choice. Signing in elsewhere ends the older login, and the old device is told why. A login otherwise lasts until 90 unused days, or one year. Longer logins are a small risk that one-device-only makes smaller.
59. **A clock, and a skip costs 30 seconds.** Both asked for by Parth. It starts at the first typed letter, stops during stories and animations, and changes no points. A skip still gives 0 points. No rule for skipping was found for Wonderhop, Alphabit or Krillion, so 30 seconds is our own number: `RESEARCH.md`.
60. **No background music.** Parth found it irritating and creepy. Only short effects are left, in the punchy style of Criminal Case and Hill Climb Racing, with nothing copied. Every button clicks, and the sound button is just on or off.
61. **Crowd scores need a login.** This stops strangers filling the curve. Whose score it was is still never saved, so one signed-in cheat can send a few made-up scores a day. The curve must never decide a prize.
62. **The end page is a real front page.** The date and headline come first, with a picture of the day's rock: each solved piece breaks off in its topic's colour. The crowd result shows at once instead of waiting for the torch. The graph now names 0, your score and 700. A missed stone in the header is an outline, so it no longer looks like one still to come. A first day shows no chart of one bar. The sign-in hangs in the same cave.

**Later, small things from the review:** small text on tiny or sideways phones; "Official record" is used for constitutionofindia.net, which isn't a government site.

**63 to 69 were made on 26 December 2026, after Parth played again. The design is in Git, before 30 December 2026.**

63. **One answer for each question, then move on.** Parth's choice. Right, wrong, not listed, skipped or out of time all lead to the answers and the story. This replaces decisions 2, 3, 4, 5, 6 and 44. The known cost: a right answer we forgot loses the player that question, so the list has to be good. Small typos still count, and a near miss is asked about first.
64. **30 seconds for each question, shown as a burning strip.** Parth couldn't see the old clock. It starts when the player taps the answer box or types (Parth's change, later the same day; before, it started when the question landed), so reading is free. The cost: someone can look the answer up before tapping. It runs during "Did you mean?" and on a hidden page, and a refresh gives no time back. The story is untimed. It replaces decision 59, and a skip no longer costs time. A Start screen with the rules comes first, so no time is lost while reading them: that screen was Claude's addition.
65. **Common 40, Uncommon 70, Rare 100.** The end page shows how many were answered and in which categories. The server already accepts exactly these points. Without categories (26 and 27 December, the backup day) any right answer is 100.
66. **From 28 December every question is open,** with at least 4 right answers. Parth found "how many people" too objective. `validateDay.ts` refuses a day that breaks this.
67. **Twelve made-up players test each question before the review** (`maker/testers.ts`). They see neither the page nor the answers. Code counts how many thought of each answer: 40% or more is Common, 15% or more is Uncommon, the rest Rare, and the best known one is always Common. These limits are guesses. A new answer needs a real quote from the saved page that mentions it, then the line checker reads it. One AI plays all twelve, so this is an estimate until real players give numbers.
68. **Throws take about a second, and a quiet cave stops drawing.** Measured in Edge at 1440×900: a right answer went from 2.97 to 1.04 seconds, and idle work from 8 to 10% down to 3%. With the processor slowed 4 times, idle work went from 53% to 20%, and a right answer from 38 to 54 frames a second.
69. **Fewer and softer sounds.** Parth found them a little annoying. Only the main buttons, one hit and the result make a noise. A music sample exists for Parth to judge and is not in the game.
70. **A friend's challenge, a true "so close", and the next room's name.** The share button sends a link with a score and a day (`dare.ts`). The score to beat shows at sign-in, on the first card and at the end. It never reaches the server or the curve, because anyone can edit a link. "So close" and "best day" appear only when they are true. No coins, guilt or fake near misses: see `RESEARCH.md`.
71. **Torch light, paper shadows and stop motion** (`light.ts`). Parth picked these three from a list of 11. Each fold is lit or shaded by where the torch is, the shadows slide the other way, and the torch follows a thrown answer, because nobody drags on a phone while typing. Loose paper moves in 12 pictures a second. The camera, words and sign stay smooth, and a tap still shows at once. With reduced motion the light stays still. Still open: a new wall each day, paper texture, crystal glints, dents, dust in the light, layers at different depths, a travelling stone.
72. **One score for each player and day, and four screen changes.** Only the first score of a day counts, whatever device it comes from. The second device still sees the graph. The end page shows one line for each fact and opens the source on a tap. The start card has two short lines, and the empty box says that typing starts the clock. Found answers are pinned to the wall as notes. A Rare answer stops everything for 0.08 seconds and shines. With a phone keyboard open, the message sits over the header, because it used to cover the question.
73. **The cave keeps its torch light; small screen fixes instead.** An evenly lit cave was tried on 28 December. Parth said the earlier light looked better, so it was undone. Fixed after that: each answer list starts with three answers so the news story is closer, long cards fade out instead of cutting a line in half, answers on the last page have room around them, the sound icon lines up with the header, and on short phones the ground rises behind the timer so no rocks or objects sit behind the numbers.
74. **The game fills the whole phone screen.** Parth's phone showed empty strips at both sides, because the cave keeps its shape and the browser's bar makes the screen shorter. Phones now draw a little rock past both edges (`widen(scene, NEAR)`), and the sign uses the extra width. Laptops already filled the window.
75. **A new wall each day** (`dayWall.ts`). The date moves the corners of the paper folds, mixes their shades and mirrors the wall on some days, once, before the cave is drawn. Everyone sees the same wall, and tests check that no gap or flipped fold appears. The answer box also grows on big screens, and the sun's rays reach the edges.
76. **Music is back, with its own button** (`music.ts`; replaces 60). Parth asked for it on 28 December. It is our own light plucked tune at 88 beats a minute in C major: no drones, no low rumble, no sudden sounds. A tune is always followed by a rest from it, and never plays twice in a row. It starts with the first tap, because browsers allow nothing earlier, and steps back for big moments. An iPhone on silent stays quiet on purpose. The header has a music button and a mute button; both choices are remembered. On phones the game's name left the header to make room.
77. **Each result has its own sound** (replaces 69). A kept answer now rings instead of thudding, a rarer answer adds more notes, each extra answer in a question starts a note higher, and every note fits the music. The reward sound never changes by chance, so players learn it. Nothing is copied from another game.
78. **Days are made and published by GitHub, with nobody approving them.** Parth's choice, 28 December 2026: Groq and Gemini make each day in `.github/workflows/daily.yml`, with no laptop and no Claude, and there is no 14-day approval. It replaces decision 38's approval and that part of the daily run plan. Because no person reads the day, a last reader (`maker/kind.ts`) looks at every joke, light line, hint and whole question, with planted bad jokes to catch a careless one. A doubtful joke is cut. A doubtful question sends its topic back. If any check fails, nothing is published and the backup day plays. The cost: a mistake all the checks miss goes live. To stop it, set the repository variable `DAILY_PUBLISH` to `off`. Spare days are not built. The writer has a spare, `gemini-3.1-flash-lite`, because `gemini-4-helium` was overloaded that day.
79. **The checker reads every line twice** (28 December 2026). One reading of Groq sits on the pass mark, so passing the exam was luck, and the first GitHub run failed there. A line now counts only when both readings say yes. Parth raised the limit for rejected true lines from 3 to 4 for this. Real exam: 0 lies, 1 overreach, 4 true lines rejected, exactly on the limit. The pass is kept in `maker/trusted.json` for that exact model, instructions and exam, so a new computer doesn't take it again. Every day's packet still has its own planted lies. Cost: about twice the checking tokens.
80. **The news shelf** (`maker/shelf.ts`, 28 December 2026). Official stories the papers also write about are kept: 30 days when seen on 2 days, a year when seen on 7. Up to 2 topics a day may use one, only when none of their fresh stories is in the papers. The game shows its date ("News from 12 November 2026"), written by code. One subject waits 3 days before it returns, comes at most 3 times in 30 days, and never twice in a day (`maker/subject.ts`). All these numbers are guesses. The shelf is saved with the daily work on GitHub, so it is lost if the daily run stops for a week.
81. **Questions need an end** (28 December 2026). Parth lost right answers to "something you wish scientists could copy" and "something you'd do". No list can hold an endless question, so the code refuses "wish", "want", "you'd do", "feel" and "say" in a question.
82. **A long list that counts but isn't shown** (`also` in a day file). A lister works kind by kind, 12 new people play, and a judge throws out what doesn't fit, shown answers too ("Old lady on the Moon", "Silence"). The judge must also throw out planted nonsense, or its work is ignored. Fairness is measured on the new people before their answers are added, and a question needs 70%.
83. **Shared requests** (`maker/together.ts`). Gemini's best free model takes 20 requests a day, so questions share requests, except for playing as 12 people and the long list, which get lazy when shared. The spare model does these jobs and saves the best one for writing.
84. **A small live judge** (`server/app/checker.py`). Only for answers we still don't know: at most 130 a day for everybody and 25 for one player, each verdict saved once for all, by a scrambled code and never the words. The clock waits up to 4.5 seconds. Without a key, or when the limit is used up, the list decides alone. Rejected: asking an AI for every answer, because a crowd would use up the free limit in minutes.

**85 to 94 were made on 29 December 2026: the ordering game.**

85. **Six events of one true story, in order.** Parth's choice, after a quiz show (Akal Ke Ghode). It replaces typed answers, which could never accept every fair answer. The old game's code is removed.
86. **3 stories (5 since decision 99), 120 seconds each (90 until 29 December 2026, Parth's choice), one try.** 10 m for each right place, 100 for all six, 80 after a Knock. The most is 300 m. One Knock per story shows which cards are right and locks them.
87. **A pixel digging world**, all drawn by code. Parth approved the look, so it gets polish, never a new design.
88. **The clock's end is saved as a moment**, so a reload gives no extra time.
89. **Light changes with depth**: evening sun, daylight down the shaft, the digger's lamp, mist, gems and lava that light the soil near them. Kept soft, because an uneven dark cave was disliked before.
90. **Five tunes with rests, and new layered effects.** Music and effects have their own buttons. A perfect story also gives one short buzz on phones that can.
91. **Stories come from Wikipedia**: this season's events in India, what India suddenly reads, this year's viral moments and the "unusual articles" lists. It is free, needs no key and may be reused with credit. The government feeds and the Currents key are no longer used. The plain "most read" list was tried and gave pages like "Instagram".
92. **AI testers stay, with a new job.** Four blind players find unclear cards and stories that are too easy. One reader with the article must find our order. Then the line checker with planted lies, and the last reader with planted bad jokes.
93. **Writing rules from storytellers**: "but" and "so", a turn in the middle, a real ending, a specific question that hides how. See `RESEARCH.md`.
94. **Spare stories wait on a shelf** (`work/stories.json` in the run's cache): news for 10 days, odd stories for a year.
95. **No page needs scrolling.** Parth said people hate it. "What really happened" shows all six events in full on a computer or tablet. A phone shows six layers of ground, and a tap opens one. The end of the day is three tabs on a phone and side by side on a big screen. Checked with the 12 stories written so far on seven screen sizes from 360 by 640 to 1920 by 940. A longer story, or a phone on its side, can still scroll a little, so words are never cut off.
96. **Dry jokes on the result screens** (`src/dig/jokes.ts`), about the rock and the finds only, never the news or the player.
97. **The five tunes are switched off** (replaces the music part of 90). Parth hated them. No music returns until Parth has picked it by ear.
98. **Laptop and monitor sizes**: the page grows with the window, and short windows get tighter spacing.
99. **5 stories a day**, Parth's choice on 29 December 2026. The most is 500 m. The game also plays a day of 3 or 4, so a short day beats a backup day. 29 December stays at three, because it was already live.
100. **Important issues are in**: new laws, court rulings and rules that touch daily life. A full day aims for one news story, two important ones and two fun ones. Parth asked for this, and asked that no group feels attacked or hurt.
101. **How an important story stays fair**: no leader or party is named, no side is taken, no jokes about the issue, both votes are given when there was a vote, and religion, caste and people's losses are left out. Code drops hot topics, and a reader with planted one-sided lines checks the rest. The rules are in `important.md` and `fair.md`.
102. **The six squares are gone from the "Read the stories again" list.** "6 of 6" already says it, and five rows have to fit without scrolling.
103. **More kinds of stories**: money, trade, space, science, AI, sport, films and memes, from Wikipedia's yearly lists, plus one topic a day from Parth's examples in `maker/topics.json`. Most stories come from the maker's own search. A story must be worth knowing or really fun. Important ones stay at two in five.
104. **A big story can come back as a new chapter**, after 14 days and only with at least three events newer than the last chapter. Funny stories never repeat. Code checks the dates.
105. **The CJP protests are told on 31 December**, written by hand, because people should know about them (Parth, 29 December 2026). Both sides are given, the students who died are left out, and the game makes no joke after it. It opens the day and important news follows.
106. **Trending or evergreen.** Something in the story happened in the last 12 months, or the article has a sentence that shows it still matters. Code checks both, and picks this week first, then this month, three months, the year, and older. Two fresh stories, two important ones and one of any age a day. The number of readers was tried as the test for "evergreen" and dropped: the note ban had 7,663 a month and a dish called toast sandwich 19,490.
107. **No social media tool.** X charges for every post read, Instagram needs a verified business, Reddit's rules file blocks all programs, and YouTube's chart holds only music, films and games. Google Trends is free, but 1 of its 10 topics matched an article on 29 December 2026, and that one was wrong. What India suddenly reads on Wikipedia, ranked by the size of the jump, does the job.
108. **Bias meter.** For important stories a reader says which side each card and note helps. Code turns that into 0 (balanced) to 100, and above 20 the story goes back. The reader must first tell apart four lines that tell the same event from both sides. It stays behind the scenes.
109. **A rumour is called a rumour.** Only fun, harmless ones that a source calls unproven. The label comes before the cards, the question and a card say "people claim", and soft words like "reportedly" are refused.
112. **Parties and politicians may be named** in important news (replaces that part of 101). Without them the game was leaving out real news. Code still stops slogans and symbols, and the bias meter and the fairness reader check the rest.
113. **Instagram can't be searched.** It asked for a login on 29 December 2026. Trend sites list mostly songs, so Parth's own finds are the better source.
114. **A quiet day without the game.** `public/pauses.json` lists such days, each with a `date` and its `words`, one paragraph each, and `sources` if needed. It is empty, so nothing is switched on. On a listed day the page shows only the words: no game, sign-in, sound or buttons. A streak steps over that day without breaking, growing or using the forgiven day. The dates stay in the list for that reason. If the list can't be loaded within 3 seconds, the last one is used and the game opens.
115. **Music plays only during the stories.** It stays silent on the first page, at sign-in and on the end page. The tunes themselves are still switched off (97).
116. **Limits that fit a crowd** (29 December 2026). A local test showed that only 10 of 30 people on one Wi-Fi could sign in, and that the free database would be full after about 4,000 new players, before our own stop. Now 50 of 50 get in, and scores stop before streaks, and streaks before sign-in. The cost: one address may send more calls before it is refused. The count of database writes is kept in memory, so it is right only with one copy of the server, and it starts again after a restart. With more than one copy, or more than about 4,000 new players a day, this needs a shared counter or a paid plan.
117. **An alert when the game is down** (29 December 2026). UptimeRobot's free plan asks `/api/v1/health` every 5 minutes. That address reads the database, but remembers the answer for a moment, so asking often costs little. Tested with a wrong address: the email went out one second after the failure was confirmed. GitHub's timed jobs were rejected for this, because they can start late or be skipped.
118. **A backup every night, in a separate private repo** (29 December 2026). This repo is public, so players' data can't be kept here. The job runs at about 1:07 at night in India, uses one fixed version of this code, and has a key that can only read. GitHub deletes each copy after 30 days. Up to one day of streaks can be lost. A real copy was restored into a test database on the laptop: all records were identical, and the crowd counts matched the live game. If the database gets a new kind of record, update the backup tool and the version that job uses.
119. **Four backup days that take turns** (29 December 2026). Parth's choice, in place of one. They hold 15 more stories that don't get old, such as how a film, a brand or an invention came about. The date picks which one plays, so days missing in a row differ. If that file is missing, the first backup plays. The game doesn't tell players that a day is a backup (Parth, the same day). Every event in the new ones has a saved quote, except where the source can't be read by a program.
124. **The old card game is gone** (31 December 2026). Parth's choice: the new design replaced it, so it should not come back even as a fallback. If a day has no new stories, or its list is broken, an earlier pair plays. If nothing opens at all, the page says so and offers "Try again". The proven facts of the old stories stay in `maker/facts`, because picture stories are made from them, and streaks from old days still count. `npm run day facts` replaced `make` and `publish`: it finds one new true story and proves each line. The AI players, the order check, the shelf and the bias meter only served the card game, so they went too. Important political news has no place in picture stories, so the maker no longer looks for it.
123. **Fairer turns for the story maker** (30 December 2026). Its first full run on GitHub tried 13 articles, 6 news and 7 important, and finished none. Fun never got a turn. Now fun, news and important take turns, fun first. Each run has its own 13 tries, one article about AI or technology a day is enough, and the AI players no longer ask what the Parliament or the Supreme Court is. The checks on facts, fairness and difficulty did not change.
122. **3 stories a day again** (30 December 2026, from 31 December). Parth's choice, after playing a full day of five: it was a lot for one sitting. The most is 300 m. The maker aims for one news story, one important one and one funny one. This replaces decision 99, and the numbers in 100 and 121. The game still accepts days of up to five, because 30 December had five. The backup days are now eight days of three. A story in which people were hurt still opens its day, with important news after it.
120. **One free story before sign-in** (29 December 2026). Parth's choice; it replaces the rule that nobody plays before signing in. People can see what the game is before they give an account, and it also works inside LinkedIn's own browser, where Google's sign-in doesn't. After story 1 the player climbs back to the street and signs in, then goes straight to story 2 with the points kept. A reload gives no second free story.
121. **One fresh story makes a day** (29 December 2026). Parth's choice, after a review found that backup days repeat every four days and that five new stories a day may be more than the free limits allow. For tomorrow's date one fresh story is enough. It opens the day, and `maker/collection.ts` fills the rest with the stories that have waited longest. Important news from dated days is never played again, because it goes out of date. In the evening run the collection may fill the whole day, and the run turns red so Parth gets an email. This replaces the three-story minimum in decision 99 for days the maker makes. The end page says “The next five open at midnight”, because “new stories” would not always be true.
111. **Neighbours differ.** Every story has a subject, such as sport, films or animals. Code gives up a little freshness for a new subject, avoids yesterday's, then tries all 24 orders and keeps the one where neighbours differ most in subject and time. If nothing else is ready, a repeat is better than no day.
110. **A premise before the cards**, for players who never heard of the subject. It needs proof like a card, and four seconds of free reading time.

**Techniques check, 29 December 2026** (Parth asked if any were forgotten)
- Kept from the old game: planted lies, reading each line twice, AI testers, last reader, shelf, backup day, saved replies and token cap, crowd curve, streak with a free day, challenge link, true near misses, impact pauses, reduced motion.
- Added now: turn and ending rules in code, "would you tell a friend", the next story's name after each round, a buzz for a perfect story, the reader with the article.
- Left out on purpose: random rewards and guilt messages (they pressure people), the live AI judge (nothing is typed any more), rare-answer points, realistic 3D light, a leaderboard (scores can be faked).

**Still open:** whether the friends test uses the real game or Google Forms (decision 7). The real game would need a small way to save typed answers. Decide after Phase 1.
125. Hinglish is made by code from the Hindi, word for word: the same recordings, word lights and future stories work without another AI. A story may bring its own spellings of names, and code checks that each is the same word.
126. Hinglish uses everyday English words, Hindi in its own letters doesn't: young readers don't know the schoolbook words, and older ones do. The voice has its own recording for each, and falls back to the Hindi one.
127. New players see one screen with four pictures, once, and one hint: a new player asked what was going on. Longer tutorials didn't help in simple games.
128. Every story says when or where its news is from before it begins: so nobody is dropped into the middle of it.
129. The end is two pages: the score with a graph, then the stories, tomorrow and the streak. One page with everything didn't fit on phones.
130. The graph draws only real players. Under 20 others it shows blocks and a head count, and with nobody else the player's own week. The first try of a day is the one that counts. The server keeps how many got each score, never whose it was.
131. **One play a day** (31 December 2026). Parth's choice. "Play all again" is gone, and a finished day opens on its first result. When the player is signed in, a day finished on one device is over on the others too. Without a sign-in, a cleared browser can still start again.
132. **Every story starts with its own page of context** (31 December 2026): what was in the news, where and when, and who the player is. One short line, "News from July 2022", was not enough. The checker refuses anything under 60 letters, so the automatic maker has to write it too.
133. **Everybody sees how the game works once** (31 December 2026), not only new players, because it was added after many had already played. It is also in the settings.
134. **The voice leads and the picture follows** (31 December 2026). A scene starts when its line can be heard and plays at 0.7 to 1.25 times its speed, so both end close together. Words light up from the recording's own clock and its real pauses.
136. **One page before a story, not two** (31 December 2026, Parth). The page shows the news. Who the player is comes with the first scene, so the first choice is one tap away, or two for a new player. On small phones the letters shrink until the plate covers nobody's face.
137. **A robot plays every new story before players do** (31 December 2026, Parth). It opens the real game on five screens in three languages, always picks the wrong answer so it sees every scene, and code measures the screen: covered faces, cut or overlapping words, small buttons, wrong letters, equal pictures, dead ends, errors. No AI judges a screen. Before each run it has to find 18 faults made on purpose, or nothing is made. A story with a fault isn't saved, and the writer is told why on the next try. Each evening it plays tomorrow once more, counts lines without a voice, and compares both live links with our files. Any of these sends the owner an email.
138. **No five words in a row from an earlier story** (31 December 2026). AI stories repeat themselves. Our own nine never share five words, so the rule has no wrong alarms on them.
139. **A workbench instead of starting over** (31 December 2026). The maker kept throwing away half-done stories: a new day, a limit or one refused line meant a new first draft. Now every finished step is kept and replayed for free, a refused line is repaired in the draft it belongs to, and after two repairs a new draft comes from the next writer. Four Gemini models take turns, because each has its own free limit. One run goes on until five days are ready, the stories or the limits run out, or 50 minutes have passed. A repair asks only for the refused lines, so the lines and scenes that passed can't break, and the answer is short. A scene with a mistake goes back alone too, and code puts right what has only one possible meaning. A screen fault counts only when the robot sees it twice. The checks are as strict as before.
140. **Home** (31 December 2026). Parth's wish. Someone who knows the game opens on a street with today's stories in the earth under it. After playing, it is night there, and the page has the result, both stories to read again, the streak and the countdown. A new player still sees how to play first.
141. **The account is asked before a story opens** (31 December 2026). Another device could start the first story of a day that was already played. Now a signed-in player waits at most five seconds for the account, someone signed out by another device signs in first, and the result of the day travels too. A device that never signed in can still open the free first story, because nobody can know who holds it.
142. **The GitHub Pages copy sends players to the main address** (31 December 2026). It has no accounts, so one play a day could not hold there. It opens the game itself only when the main address doesn't answer. A streak kept by that copy stays in the player's browser there, because taking it from a link would let any link change someone's progress.
143. **The script skips no step** (31 December 2026). Parth felt steps were missing. Most of it was silence: the game leaves out a line without a recording. Three gaps were in the script. After a wrong choice, or when the time runs out, the narrator now names the right answer, and the picture carries the words. A hidden answer is judged after its scene. The full news ends with a closing line that leads into the sources. In the six stories nobody had played, some lines were joined to the one before them. The maker has the same rules, and code sends back a question that only repeats what was just heard. `src/ui/StoryPlay.tsx`, `src/story/host.ts`, `maker/picture.ts`.
144. **What happens decides the mix of a day** (Parth, 31 December 2026). A day can have two fun stories, one fun and one major, or two major ones. Proven stories from the last half year are drawn first, the newest first, major or fun, and then the older ones. Before this, stories marked important that the maker found were skipped, and fresh stories waited behind old ones. The search marks topics that people in India suddenly look up, and new memes, and the picker prefers them when they hold a good story. It can't read Instagram or X, because we know no free and allowed way to do that. Deaths, crimes against people and party politics stay out, and so does any person or animal who died this year or last year. A politician who is a meme may be shown as the meme only: no office, no party, no praise (Parth, about Ravi Kishan). Major news is a must: it is tried first and drawn first, with a lighter story next to it. Trending topics come next, when they hold a real story. No side is taken until a court or an official body has decided. `maker/picture.ts`, `maker/wiki.ts`, `maker/story.ts`.
145. **The truth is announced once, and the phone stays awake** (31 December 2026, after two older players tried it). After a wrong answer the narrator said "but really, this happened", then "the right answer is", and then the news gave the answer a third time. Now there is one tease, it always leads on to the truth, and the news itself says the answer. Only a hidden answer is still named after its scene. This replaces that part of decision 143. "If it were up to you" is said only when the player decided something. A guess about somebody else gets "suppose it went like that". Every story says which button to press, not only the first. While a story is open the game asks the phone to keep its screen on, and lets go after five minutes without a tap. `src/story/host.ts`, `src/ui/StoryPlay.tsx`, `src/ui/awake.ts`.

## Rejected ideas, each with its reason

- Burning and folding 3D paper: heavy for cheap phones, and not needed.
- Random surprises on every tap: variety on its own did not keep people playing.
- Free tries for unlisted answers, hints and a time penalty for skipping: used until 26 December 2026, replaced by decisions 63 to 65.
- Waiting for FrictionLabs to ship first: Parth chose to run both.

## Approvals

- **25 December 2026:** Parth approved all 14 questions, in `2026-12-26.json` and `backup.json`, as they stood at commit `e0add08`. Any later change to their wording, answers or sources needs a new yes.
- **25 December 2026:** Parth played it on a phone and said it runs smoothly.

## Next action

1. Read the first story the maker finishes alone, before 3 January 2027.
2. Three people play without help, and we watch where they stop.
3. Record the lines that have no voice yet, the context pages first.
4. Still open: going back to an older version, a separate test database.
