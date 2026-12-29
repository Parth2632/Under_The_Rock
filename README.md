# Under the Rock

A daily Indian news game. Five true stories, each broken into six events. Put them in order, then dig. About eight minutes, and **every story links to its source**.

One round is one real story, such as "How did thieves steal a 60-foot iron bridge in daylight?" You get 120 seconds. Each event in its right place digs 10 metres. All six dig 100. If you're stuck, one knock shows which cards are right, and then a perfect story digs 80. After the dig you read what really happened. The stories mix fresh news, important issues such as new laws and court rulings, and odd stories from any year. Important issues are told plainly: a party or leader is named only when the story needs it, both sides are given, and there are no jokes about them.

**[Play it here](https://undertherock-production.up.railway.app)**. The first story needs no sign-in. After it, you sign in with Google to play the rest and keep your streak.

**Where it stands:** this is an early version, and every story in it so far was written by hand with Claude, not by the automatic story maker described below. That maker has not finished a story yet. Of the 198 events in the 33 stories, 93 have a saved quote that a program can look up in the source again. The other 105 have only a link. The rule that every event needs an exact quote applies to stories the maker writes.

<img src="docs/images/play.jpg" width="780" alt="Six cards to put in order, the stone digger breaking them, the result, and the true story with its source">

[![checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

## The hard part: AI that isn't allowed to make things up

A news game needs new stories, and nobody has time to write them every day. So I built a maker that should do it alone. AI models draft them from Wikipedia articles about real events. A made-up fact in a news game is the worst possible bug, so nothing an AI writes is trusted:

1. **Code checks the proof.** Each event carries an exact quote. Code confirms that the quote is really in the article, that numbers match, that every card is clear when read alone, and that the story has a real turn.
2. **Four blind players go first.** An AI plays the shuffled cards as four people who don't know the story, such as a 15-year-old who never reads news. If two of them ask "who?" or "which one?" about a card, it goes back to the writer. If all four get everything right, the story is too obvious.
3. **One reader plays with the article open.** If it can't find our order, the article doesn't settle the order, and the story is dropped.
4. **A second AI checks the meaning**, and lies are planted in its work, together with real mistakes from our past. If it misses one, its whole round is thrown away.
5. **A last reader** looks for unkind jokes and sensitive subjects. It gets planted bad jokes too.
6. **An important issue gets one more reader**, who looks for a line that takes a side or could hurt a group. One-sided lines are planted in its work, and any doubt sends the story back.
7. **One fresh story is enough for a day.** Older stories from our own collection fill the other places, the longest unplayed first. In a test of 60 days, no story came back within a week. If nothing new passes the checks, the whole day comes from the collection, and stories can come back after five days. If the run itself fails, one of four backup days plays.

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

- **The ground is drawn by code.** Soil, holes, lava, finds and the digger are pixels painted once on small canvases, with no image files ([`src/dig`](src/dig)). Holes darken the soil around them, and light changes with depth: daylight down the shaft, then the digger's lamp, mist and glowing gems.
- **Weight.** A hit stops time for a moment, cracks the card, and pushes the stack below it like springs ([`world.ts`](src/dig/world.ts)).
- **Sound with no audio files.** Every effect is made in the browser ([`sound.ts`](src/sound/sound.ts)). Music is built to play only during the stories, and stays switched off until we pick better tunes.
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
| `npm run day` | The story maker. Needs the keys in `.env.example` |

The server needs [uv](https://docs.astral.sh/uv/) and Java 25, for Google's local copy of Firestore. It needs no account.

```bash
cd server
uv run pytest
```

## How it's organised

| Folder | Job |
|---|---|
| `src/dig` | The ground, the digger and one round of play |
| `src/game` | Rules, points, streak and saved progress |
| `src/ui` | The pages around the game |
| `src/sound` | Effects and music |
| `src/day` | Loads a day and checks its shape |
| `maker` | Finds stories, writes, tests and checks them |
| `public/days` | One JSON file per day |
| `server` | The API, the login, the database code and the backup |

Everyone gets the same stories, so a day is one static file. The GitHub Pages copy has no sign-in, so progress there stays in the player's browser.

Every decision and rejected idea, with its reason, is in [`PROJECT.md`](PROJECT.md). Sources and their limits are in [`RESEARCH.md`](RESEARCH.md).

## What isn't done

- The first three days and the four backup days were written by hand with Claude and read against their sources. The AI players haven't tested those stories.
- **The new story maker has not finished a story yet.** In its first real tries on 29 December 2026, the checks dropped every draft and then the free AI limits ran out. Until it can, days are made from older stories, so there is no fresh news in them.
- It hasn't been tested with a big group of real players.
- Orders are checked in the browser, so scores can be faked. The curve is for fun, and there's no leaderboard.
- A challenge link carries only a score and a day. Anyone can edit it, so it's a dare between friends, not a record.

## Credits

- Built by Parth with Claude Code. The idea and the decisions are mine. Most of the code was written with AI help.
- Fonts: Jersey 15 and Mukta, under the SIL Open Font License.
- Ideas, not code or art: going deeper with each right answer comes from Krillion, and ordering answers from the quiz show Akal Ke Ghode.
- Story facts made by the daily run come from [Wikipedia](https://en.wikipedia.org), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each story links its article.
- Quotes from news pages belong to their publishers. They are kept short, as proof, with a link.

Code: [MIT](LICENSE).
