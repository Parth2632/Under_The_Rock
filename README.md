# Under the Rock

A daily Indian news game. Seven questions, about five minutes, and **every fact links to its source**.

**You don't need to know the news, but you do read some.** Real news sets a scene, and the question carries it on: "NASA's next Moon drones are getting a dashcam. There is no traffic up there. Name something a Moon drone could film with its dashcam." You get 30 seconds and as many tries as you like. A right answer is kept while you dig for a rarer one, and your best one counts. Then you get the real story. The clock starts when you tap the answer box, and the wall cracks when you're right. Crack all seven and a rocket leaves the cave.

**[Play it here](https://undertherock-production.up.railway.app)**. It's an early version. You sign in with Google to play, which also saves your streak.

<img src="docs/images/play.gif" width="260" alt="Typing an answer, the word cracking the cave wall, the sourced story, and the next room">

[![checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

## The hard part: AI that isn't allowed to make things up

AI models draft the questions from official news. A made-up fact in a news game is the worst possible bug, so nothing an AI writes is trusted:

1. **Code checks the proof.** Each line must carry an exact quote from its source page. Code confirms that the quote is really there and that the line's numbers appear in it.
2. **A second AI checks the meaning**, and lies are planted in its work. The program changes one thing in a true line and mixes it in. If the checker misses a planted lie, its whole round is thrown away.
3. **Everyday answers need no proof, so they may not claim anything.** The jokes can't hold a number, and every line of news still needs its quote.
4. **The question has to be clear and carry its news.** Another AI sees only the question, with the news covered up. If it has to ask "what do you mean?", or if the question could be asked on any day, it goes back.
5. **Twelve made-up players go first.** An AI plays each question as a class 7 gamer, a hostel student who never reads news, a delivery rider and nine others aged 12 to 36, without seeing the page or the answers. What they type shows which answers we forgot, and an answer many of them think of becomes worth less. If all twelve say the same things, the round is thrown out. Another AI then says every answer in other words, and code adds the ones the game would have refused. A lister writes down many more right answers, which count but aren't shown. Twelve new people play, and a judge throws out every answer that doesn't fit. If we had less than 70% of the fair answers those new people typed, the question is thrown away. Nearly all of this happens before the day opens. Only an answer we still don't know is judged while people play, with a small daily limit, and each verdict is kept for everybody. They aren't real people, so the game calls these categories estimates.
6. **Each day is reviewed before it goes in.** I approved the first 14 questions myself. Since 28 December 2026 the checks decide: a day that passes all of them is published by itself, and otherwise a labelled backup day plays.

```mermaid
flowchart LR
  A[Official news pages] --> B[AI writes drafts]
  B --> P[12 made-up players: missing answers and categories]
  P --> C{Code: is the quote on the page?}
  C -- no --> X[Dropped]
  C -- yes --> D{Second AI, with planted lies}
  D -- misses a lie --> Y[Round thrown away]
  D -- catches them all --> T[Played from the page]
  T --> E[Reviewed, doubtful ones held back]
  E --> F[One JSON file for the day]
  F --> G[The game]
```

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
- **Testing online found what local tests missed.** The limit of 60 calls a minute did nothing on the real host, because the host sends the visitor's address in a different header. It now stops at 60, and faking the address in six ways didn't get around it.
- **Backups are tested by restoring them.** In a drill, a database with 1,000 made-up players was destroyed and came back exactly the same ([`backup.py`](server/backup.py)).

Every attack tried, what it found and what is still unchecked is in [`SECURITY-CHECK.md`](SECURITY-CHECK.md). It's a student-level check, not a professional audit.

## Other parts worth a look

- **Typed answers, not multiple choice.** Spelling mistakes are matched with a hand-written edit distance ([`editDistance.ts`](src/judge/editDistance.ts)). Small typos are forgiven, word order doesn't matter, and a word that is too wide gets a hint ("fruit" is close, which one?).
- **A room for each kind of news.** One SVG cave is recoloured by code, so seven rooms cost no extra images ([`rooms.ts`](src/cave/rooms.ts)).
- **Sound with no audio files.** A few short, soft effects, all made in the browser ([`sound.ts`](src/sound/sound.ts)). Each right answer plays a higher wooden note than the last. There's no background music.
- **Rarer answers earn more.** Common is 40 points, Uncommon 70 and Rare 100. A question has several right answers, so there is something to think about in the 30 seconds ([`game.ts`](src/game/game.ts)). Days before 28 December 2026 have no categories, and any right answer there is 100.
- **Built for cheap phones.** One small animation class, no animation library, and it stops drawing completely when nothing moves. In Edge with the processor slowed 4 times it held 60 frames a second while reading and typing, and 43 to 60 while an answer flies. Reduced motion is respected.

![All seven rooms and the launch](docs/images/rooms.png)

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
| `npm run day` | The question maker. Needs the keys in `.env.example` |

The server needs [uv](https://docs.astral.sh/uv/) and Java 25, for Google's local copy of Firestore. It needs no account.

```bash
cd server
uv run pytest
```

## How it's organised

| Folder | Job |
|---|---|
| `src/judge` | Decides if a typed answer is right |
| `src/game` | Rules, points and saved progress |
| `src/cave` | The cave, its motion and its rooms |
| `src/sound` | Sound effects |
| `src/day` | Loads a day and checks its shape |
| `maker` | Finds news, drafts questions, plants lies and scores the checker |
| `public/days` | One reviewed JSON file per day |
| `server` | The API, the login, the database code and the backup |

Everyone gets the same questions, so a day is one static file. If a day is missing, a backup day is shown and labelled as one. The GitHub Pages copy has no sign-in, so progress there stays in the player's browser.

Every decision and rejected idea, with its reason, is in [`PROJECT.md`](PROJECT.md). Sources and their limits are in [`RESEARCH.md`](RESEARCH.md).

## What isn't done

- The GitHub Pages copy runs without the server. The full version, with the curve and sign-in, is [on Railway](https://undertherock-production.up.railway.app).
- It hasn't been tested with a group of real players, and real Google sign-in isn't tested yet.
- A challenge link carries only a score and a day. Anyone can edit it, so it's a dare between friends, not a record.
- Answers are checked in the browser, so scores can be faked. The curve is for fun, and there's no leaderboard.
- Making a full day with the free AI limits has not finished in one go yet.
- Questions aren't made automatically. The next step is a daily run on GitHub Actions.

## Credits

- Built by Parth with Claude Code. The idea and the decisions are mine. Most of the code was written with AI help.
- Fonts: Baloo 2 and Rozha One, under the SIL Open Font License.
- Quotes from news and government pages belong to their publishers. They are kept short, as proof, with a link.

Code: [MIT](LICENSE).
