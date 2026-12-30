# Under the Rock

A daily Indian news game where **you are the person in the news**. Two true stories a day, about five minutes, and **every story links to its source**.

It's 1904 and you are running the Olympic marathon. After nine miles your legs give up. Do you walk the rest, or get into a car? You get 45 seconds. Pick what the real runner did and the story goes on. Pick the other one and you see where your version would have gone, then what really happened. After five choices you read the full news on one screen.

**[Play it here](https://undertherock-production.up.railway.app)**. The first story needs no sign-in. After it, you sign in with Google to play the next one and keep your streak. The game is in English and Hindi, and it can read itself aloud.

**Where it stands:** an early version. This form started on 30 December 2026. The first nine picture stories were written by hand with Claude and read against their sources. The maker for new ones is built and tested with pretend AIs, but it hasn't made a real story yet. A day without new stories plays a pair from an earlier day again. The older ordering game is only the last fallback, for when no picture story opens.

<img src="docs/images/story.jpg" width="780" alt="Four screens of one story: a choice with two pictures, the player's own version, what really happened, and the full news with its source">

[![checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

## Why the game changed

The first version asked players to put six events in order. Friends left early, because it was too much reading. So the reading became scenes, and the question became "what would you do?"

An older player then tried it. The pictures helped, but the English didn't, and a wrong choice was confusing. That led to four changes:

- **Hindi as people speak it**, not a word-for-word translation.
- **A voice that reads every line** and lights up each word as it's said. It's off until the player asks for it.
- **A wrong choice is a scene, not a red cross.** It has a blue frame and says "If it were up to you", so nobody takes it for the news.
- **A narrator who notices how you play.** It teases a little and praises only what you earned, and it never says the same line twice in a story.

This is a handful of friends and family, not a study. Whether people come back the next day is still unknown.

## The hard part: AI that isn't allowed to make things up

A news game needs new stories, and nobody has time to write them every day. So I built a maker that should do it alone. AI models draft them from Wikipedia articles about real events. A made-up fact in a news game is the worst possible bug, so nothing an AI writes is trusted:

1. **Code checks the proof.** Each event carries an exact quote. Code confirms that the quote is really in the article, that numbers match, that every card is clear when read alone, and that the story has a real turn.
2. **Four blind players go first.** An AI plays the shuffled cards as four people who don't know the story, such as a 15-year-old who never reads news. If two of them ask "who?" or "which one?" about a card, it goes back to the writer. If all four get everything right, the story is too obvious.
3. **One reader plays with the article open.** If it can't find our order, the article doesn't settle the order, and the story is dropped.
4. **A second AI checks the meaning**, and lies are planted in its work, together with real mistakes from our past. If it misses one, its whole round is thrown away.
5. **A last reader** looks for unkind jokes and sensitive subjects. It gets planted bad jokes too.
6. **An important issue gets one more reader**, who looks for a line that takes a side or could hurt a group. One-sided lines are planted in its work, and any doubt sends the story back.
7. **One fresh story is enough for a day.** Older stories from our own collection fill the other places, the longest unplayed first. In a test of 60 days, no story came back within two weeks. If nothing new passes the checks, the whole day comes from the collection, and stories can come back after nine days. If the run itself fails, one of eight backup days plays.

```mermaid
flowchart LR
  A[Events in India, viral moments, odd articles] --> B[AI writes six linked events]
  B --> C{Code: quotes, numbers, clear cards}
  C -- no --> B
  C -- yes --> P{4 blind AI players}
  P -- unclear or too easy --> B
  P --> O{Reader with the article finds the same order}
  O -- no --> B
  O -- yes --> D{Line checker with planted lies}
  D -- not proved --> B
  D -- yes --> K{Last reader: kind and safe}
  K --> E[Shelf, then one JSON file for the day]
```

The blind players are not real people. They catch unclear cards, and their difficulty score is only an estimate.

### From a proven story to a picture story

Pictures come last. Only a story that already passed the checks above, or one from our own collection, is turned into scenes:

1. **An AI writes words and picks names from fixed lists**: who walks in, which pose, which sound. It never writes code.
2. **Code plays every scene first.** If a goat leaves before it came in, or a line is too long for a small phone, it goes back.
3. **The same two readers check it**, with planted lies and planted bad jokes. Each factual line has to name the facts that prove it.
4. **A blind player guesses.** If it gets all five choices right, the story is too easy and goes back once.
5. **It is told again in Hindi.** Code compares every number in the two languages.
6. **Then it is recorded**, and the coming day gets its two stories. If anything fails, nothing is saved and an earlier pair of stories plays again.

The code is in [`picture.ts`](maker/picture.ts) and the writer's rules are in [`picture.md`](.claude/skills/make-tomorrow/picture.md).

### How well does the checker work?

Scored on 58 lines from this project's own corrections, one run each:

| Checker (Groq `gpt-oss-120b`) | Right | Lies accepted | Overstated lines accepted | True lines rejected |
|---|---|---|---|---|
| Low thinking | 54 of 58 | 0 of 16 | 2 of 19 | 2 of 23 |
| **Medium thinking, in use** | 54 of 58 | **0 of 16** | 1 of 19 | 3 of 23 |

**What this doesn't prove:** 58 lines is a small test, each setting ran once, and an AI drafted the answer key. The limit on rejected true lines was raised from 2 to 3 after seeing these scores, because a rejected true line only gets rewritten. The limit on lies stayed at zero.

## The server: a crowd curve and streaks that can't get lost

The game works without its server. If the server is slow or down, you play and finish as usual. When it's there, it does two jobs: it draws how everyone scored today, and it keeps a signed-in player's streak across devices.

```mermaid
flowchart LR
  P[Player's browser] -- game and /api, one address --> S[FastAPI in a container]
  S -- the only one with access --> D[(Firestore)]
  P -- sign in --> G[Google]
  G -- signed login --> P
  S -- checks it with Google's public keys --> G
```

- **It keeps very little.** No names, emails or photos: only a scrambled account number, dates and points. Crowd totals aren't linked to anyone.
- **The login is a cookie that page scripts can't read.** The database holds only a hash of it, and refuses browsers completely.
- **Saving twice counts once.** Ten copies of the same play sent together added one player.
- **Testing online found what local tests missed.** The limit for each visitor did nothing on the real host, because the host sends the visitor's address in a different header. It works now, and faking the address didn't get around it.
- **A test with made-up players found limits that were too strict.** 30 people on one Wi-Fi arrived in the same minute, and only 10 could sign in. Now 50 of 50 get in, while one Google account still can't sign in over and over, and made-up logins are stopped after 20 tries a minute.
- **When the free database runs low, the least important part stops first.** Crowd scores pause, then streaks wait safely on the device, and signing in stops last. In the tests a new player used 5 of the 20,000 free writes a day.
- **Backups are tested by restoring them.** In a drill, a database with 1,000 made-up players was destroyed and came back exactly the same ([`backup.py`](server/backup.py)). The real database is copied every night to a private place, with a key that can only read, and a real copy was restored on a laptop on 29 December 2026.
- **An outside service checks the game every 5 minutes.** It asks one small address that answers only when the server and the database both work, and sends an email when it doesn't.

Every attack tried, what it found and what is still unchecked is in [`SECURITY-CHECK.md`](SECURITY-CHECK.md). It's a student-level check, not a professional audit.

## Other parts worth a look

- **A scene is a list, not code.** A picture story says who walks in, from where, in which pose, with which sound. The game draws it from a library of pixel people, places and things, so an AI can write a scene without ever writing code ([`stage.ts`](src/story/stage.ts), [`plan.ts`](maker/plan.ts)).
- **The voice costs nothing.** Every line is recorded once with Gemini's free speech model and saved as a small file. When a line has no recording yet, its words are on the screen and nothing is read.
- **The ground is drawn by code.** Soil, holes, lava, finds and the digger are pixels painted once on small canvases, with no image files ([`src/dig`](src/dig)). Holes darken the soil around them, and light changes with depth: daylight down the shaft, then the digger's lamp, mist and glowing gems.
- **Weight.** A hit stops time for a moment, cracks the card, and pushes the stack below it like springs ([`world.ts`](src/dig/world.ts)).
- **Sound effects and music with no audio files.** The browser makes them ([`sound.ts`](src/sound/sound.ts), [`tune.ts`](src/story/tune.ts)). Only the voice is recorded.
- **It can't be reloaded for more time.** The end of the clock is saved as a moment, so closing the page gains nothing ([`rules.ts`](src/game/rules.ts)).
- **The game can stay quiet for a day.** One small file, [`pauses.json`](public/pauses.json), replaces the game with a few plain words on days when playing would feel wrong. Streaks carry over ([`pauses.ts`](src/day/pauses.ts)).
- **Reduced motion is respected**, and the whole game works with a keyboard.

## Run it

Needs Node 22.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | All tests |
| `npm run build` | Type check and build |
| `npm run check-quotes` | Opens every source and checks that each saved quote is still there |
| `npm run day picture` | Makes one picture story. Needs the keys in `.env.example` |
| `npm run day voice` | Records the lines that have no voice yet |
| `npm run day make <date>` | Makes one day of the ordering game |

The server needs [uv](https://docs.astral.sh/uv/) and Java 25, for Google's local copy of Firestore. It needs no account.

```bash
cd server
uv run pytest
```

## How it's organised

| Folder | Job |
|---|---|
| `src/story` | Picture stories: scenes, people, voice, narrator |
| `src/dig` | The ordering game: the ground, the digger and one round of play |
| `src/game` | Rules, points, streak and saved progress |
| `src/ui` | The pages around the game |
| `src/sound` | Effects and music |
| `src/day` | Loads a day and checks its shape |
| `maker` | Finds stories, writes, tests and checks them |
| `public/stories`, `public/tales` | The picture stories, their voices, and which two play on which day |
| `public/days` | One JSON file per day of the ordering game |
| `server` | The API, the login, the database code and the backup |

Everyone gets the same stories, so a day is one static file. The GitHub Pages copy has no sign-in, so progress there stays in the player's browser.

Every decision and rejected idea, with its reason, is in [`PROJECT.md`](PROJECT.md). Sources and their limits are in [`RESEARCH.md`](RESEARCH.md).

## What isn't done

- Picture stories are ready up to 2 January 2027. After that it depends on the maker, which has only been tested with pretend AIs.
- Some lines have no recorded voice yet.
- It hasn't been tested on an iPhone.
- The first three days and the eight backup days were written by hand with Claude and read against their sources. The AI players haven't tested those stories.
- **No AI-made story has passed every check yet.** In the first real tries on 29 December 2026, the checks dropped every ordering draft and then the free AI limits ran out. Until one passes, there is no fresh news in the game.
- It hasn't been tested with a big group of real players.
- Orders are checked in the browser, so scores can be faked. The curve is for fun, and there's no leaderboard.
- The last page can show how many players picked each answer. It says nothing until 20 other signed-in people have played that day, and it keeps only totals, never who picked what.
- A challenge link carries only a score and a day. Anyone can edit it, so it's a dare between friends, not a record.

## Credits

- Built by Parth with Claude Code. The idea and the decisions are mine. Most of the code was written with AI help.
- Fonts: Jersey 15 and Mukta, under the SIL Open Font License.
- Ideas, not code or art: a narrator who reacts to how you play comes from the game Bastion, going deeper with each right answer from Krillion, and ordering answers from the quiz show Akal Ke Ghode.
- Voices: made with Google's Gemini speech model. They are not real people.
- Story facts made by the daily run come from [Wikipedia](https://en.wikipedia.org), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each story links its article.
- Quotes from news pages belong to their publishers. They are kept short, as proof, with a link.

Code: [MIT](LICENSE).
