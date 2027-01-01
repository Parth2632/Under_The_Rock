# Under the Rock

A daily Indian news game where **you are the person in the news**. One true story a day, about two or three minutes, and **every story links to its source**.

It's 1904 and you are running the Olympic marathon. After nine miles your legs give up. Do you walk the rest, or get into a car? You get 45 seconds. Pick what the real runner did and the story goes on. Pick the other one and you see where your version would have gone, then what really happened. After five choices you read the full news on one screen.

**[Play it here](https://undertherock-production.up.railway.app)**. The first story needs no sign-in. After it, you sign in with Google to play the next one and keep your streak. The game is in English, Hindi and Hinglish, and it can read itself aloud.

**Where it stands:** an early version. This form started on 30 December 2026. The first nine picture stories were written by hand with Claude and read against their sources. The maker for new ones finished its first story on 31 December 2026, about a lost dog in Mexico. It passed every check. A person then fixed its opening page and a few Hindi lines. A day without new stories plays a pair from an earlier day again.

<img src="docs/images/story.jpg" width="780" alt="Four screens of one story: a choice with two pictures, the player's own version, what really happened, and the full news with its source">

[![checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

## Why the game changed

The first version asked players to put six events in order. Friends left early, because it was too much reading. So the reading became scenes, and the question became "what would you do?" The old game has been removed.

An older player then tried it. The pictures helped, but the English didn't, and a wrong choice was confusing. That led to four changes:

- **Hindi as people speak it**, not a word-for-word translation.
- **Hinglish** for people who understand Hindi but don't read it. Code changes the letters word by word, so no name or number can change, and swaps schoolbook words for the ones people say.
- **A voice that reads every line** and lights up each word as it's said. A button on top turns it off or on at any moment.
- **One short screen for new players**, read aloud. How to play stays in the settings.
- **A wrong choice is a scene, not a red cross.** It has a blue frame and says "If it were up to you", so nobody takes it for the news.
- **A narrator who notices how you play.** It teases a little and praises only what you earned, and it never says the same line twice in a story.

This is a handful of friends and family, not a study. Whether people come back the next day is still unknown.

## The hard part: AI that isn't allowed to make things up

A news game needs new stories, and nobody has time to write them every day. So I built a maker that should do it alone. AI models draft them from Wikipedia articles about real events. A made-up fact in a news game is the worst possible bug, so nothing an AI writes is trusted:

1. **Code checks the proof.** A story starts as six events, and each one carries an exact quote. Code confirms that the quote is really in the article, that numbers match, that every line is clear when read alone, and that the story has a real turn.
2. **A second AI checks the meaning**, and lies are planted in its work, together with real mistakes from our past. If it misses one, its whole round is thrown away.
3. **A last reader** looks for unkind jokes and sensitive subjects. It gets planted bad jokes too.
4. **The proven facts wait in [`maker/facts`](maker/facts)** until they are drawn. Up to three new stories wait at a time.

```mermaid
flowchart LR
  A[Events in India, viral moments, odd articles] --> B[AI writes six linked events]
  B --> C{Code: quotes, numbers, clear lines}
  C -- no --> B
  C -- yes --> D{Line checker with planted lies}
  D -- not proved --> B
  D -- yes --> K{Last reader: kind and safe}
  K --> F[Proven facts]
  F --> G[AI picks scenes from a fixed library]
  G --> H{Code plays every scene, the readers check again}
  H -- no --> G
  H -- yes --> I[Hindi, voice, then a coming day]
```

### From a proven story to a picture story

Pictures come last. Only a story with proven facts is turned into scenes:

1. **An AI writes words and picks names from fixed lists**: who walks in, which pose, which sound. It never writes code.
2. **Code plays every scene first.** If a goat leaves before it came in, or a line is too long for a small phone, it goes back.
3. **The same two readers check it**, with planted lies and planted bad jokes. Each factual line has to name the facts that prove it.
4. **An AI that hasn't read the story guesses.** If it gets all five choices right, the story is too easy and goes back once. It isn't a real person, so this is only an estimate.
5. **It is told again in Hindi.** Code compares every number in the two languages.
6. **A robot plays it** in the real game, on five screen sizes and in three languages. It looks for covered faces, cut words, small buttons and dead ends. Before its answer counts, it has to find 18 faults made on purpose.
7. **Then it is recorded**, and the next free day gets it, up to five days ahead. Major news goes first. If anything fails, nothing is saved, and a day without a new story plays an earlier day again.

The code is in [`picture.ts`](maker/picture.ts) and the writer's rules are in [`picture.md`](.claude/skills/make-tomorrow/picture.md).

### How well does the checker work?

Scored on 58 lines from this project's own corrections, one run each:

| Checker (Groq `gpt-oss-120b`) | Right | Lies accepted | Overstated lines accepted | True lines rejected |
|---|---|---|---|---|
| Low thinking | 54 of 58 | 0 of 16 | 2 of 19 | 2 of 23 |
| **Medium thinking, in use** | 54 of 58 | **0 of 16** | 1 of 19 | 3 of 23 |

**What this doesn't prove:** 58 lines is a small test, each setting ran once, and an AI drafted the answer key. The limit on rejected true lines was raised from 2 to 3 after seeing these scores, because a rejected true line only gets rewritten. The limit on lies stayed at zero.

## The server: what others picked, and streaks that can't get lost

The game works without its server. If the server is slow or down, you play and finish as usual. When it's there, it does two jobs: it counts how many players picked each answer, and it keeps a signed-in player's streak across devices.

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
- **Saving twice counts once.** Ten copies of the same day sent together added one player.
- **Testing online found what local tests missed.** The limit for each visitor did nothing on the real host, because the host sends the visitor's address in a different header. It works now, and faking the address didn't get around it.
- **A test with made-up players found limits that were too strict.** 30 people on one Wi-Fi arrived in the same minute, and only 10 could sign in. Now 50 of 50 get in, while one Google account still can't sign in over and over, and made-up logins are stopped after 20 tries a minute.
- **When the free database runs low, the least important part stops first.** Counting answers pauses, then streaks wait safely on the device, and signing in stops last. In the tests a new player used 5 of the 20,000 free writes a day.
- **Backups are tested by restoring them.** In a drill, a database with 1,000 made-up players was destroyed and came back exactly the same ([`backup.py`](server/backup.py)). The real database is copied every night to a private place, with a key that can only read, and a real copy was restored on a laptop on 29 December 2026.
- **An outside service checks the game every 5 minutes.** It asks one small address that answers only when the server and the database both work, and sends an email when it doesn't.

Every attack tried, what it found and what is still unchecked is in [`SECURITY-CHECK.md`](SECURITY-CHECK.md). It's a student-level check, not a professional audit.

## Other parts worth a look

- **A scene is a list, not code.** A picture story says who walks in, from where, in which pose, with which sound. The game draws it from a library of pixel people, places and things, so an AI can write a scene without ever writing code ([`stage.ts`](src/story/stage.ts), [`plan.ts`](maker/plan.ts)).
- **The voice costs nothing.** Every line is recorded once with Gemini's free speech model and saved as a small file. When a line has no recording yet, its words are on the screen and nothing is read.
- **The world is drawn by code.** People, animals, places and the ground are pixels painted on small canvases, with no image files ([`library.ts`](src/story/library.ts)).
- **Sound effects and music with no audio files.** The browser makes them ([`sound.ts`](src/sound/sound.ts), [`tune.ts`](src/story/tune.ts)). Only the voice is recorded.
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
| `npm run day facts` | Finds one new true story and proves every line of it |

The server needs [uv](https://docs.astral.sh/uv/) and Java 25, for Google's local copy of Firestore. It needs no account.

```bash
cd server
uv run pytest
```

## How it's organised

| Folder | Job |
|---|---|
| `src/story` | Picture stories: scenes, people, voice, narrator |
| `src/game` | Points, streak and saved progress |
| `src/ui` | The pages around the game |
| `src/sound` | Effects and music |
| `src/day` | Today's date in India, and days without a game |
| `maker` | Finds stories, writes, tests and checks them |
| `public/stories`, `public/tales` | The picture stories, their voices, and which two play on which day |
| `maker/facts` | Proven facts that a picture story can be made from |
| `server` | The API, the login, the database code and the backup |

Everyone gets the same stories, so a day is one static file. The GitHub Pages copy has no accounts, so it sends players to the main address. It opens the game itself only when that address is down.

Every decision and rejected idea, with its reason, is in [`PROJECT.md`](PROJECT.md). Sources and their limits are in [`RESEARCH.md`](RESEARCH.md).

## What isn't done

- Picture stories are ready up to 3 January 2027. After that it depends on the maker, which has finished only one story so far. Since 31 December it keeps every finished step, writes only the refused lines again, and lets four Gemini models take turns.
- One play a day holds for an account on every device. A device that has never signed in can still open the free first story.
- A new story has no voice until its lines are recorded, which depends on a free daily limit. Until then those lines are only shown.
- It hasn't been tested on an iPhone.
- **The automatic maker is new.** One story it made is in the game, and a person fixed a few of its lines. The maker now takes news from the last half year first, but no fresh news story of its own has passed every check yet.
- It hasn't been tested with a big group of real players.
- Choices are checked in the browser, so scores can be faked. There's no leaderboard.
- Each story opens with a short page about the news behind it, and each day can be played once.
- The end shows a graph of everybody's scores that day with yours marked. It draws only real signed-in players: a hill from 20 others, one block for each before that, and your own last seven days when nobody else has played. The server keeps only totals, never who picked what.
- A challenge link carries only a score and a day. Anyone can edit it, so it's a dare between friends, not a record.

## Credits

- Built by Parth with Claude Code. The idea and the decisions are mine. Most of the code was written with AI help.
- Fonts: Jersey 15 and Mukta, under the SIL Open Font License.
- Ideas, not code or art: a narrator who reacts to how you play comes from the game Bastion.
- Voices: made with Google's Gemini speech model. They are not real people.
- Story facts made by the daily run come from [Wikipedia](https://en.wikipedia.org), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each story links its article.
- Quotes from news pages belong to their publishers. They are kept short, as proof, with a link.

Code: [MIT](LICENSE).
