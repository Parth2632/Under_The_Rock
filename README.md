# Under the Rock

A daily Indian news game. Seven questions, about five minutes, and **every fact links to its source**.

You type an answer, it gets thrown at a cave wall, and the wall cracks if you're right. Crack all seven and a rocket leaves the cave.

<img src="docs/images/play.gif" width="260" alt="Typing an answer, the word cracking the cave wall, the sourced story, and the next room">

[![checks](../../actions/workflows/checks.yml/badge.svg)](../../actions/workflows/checks.yml)

## The hard part: AI that isn't allowed to make things up

AI models draft the questions from official news. A made-up fact in a news game is the worst possible bug, so nothing an AI writes is trusted:

1. **Code checks the proof.** Each line must carry an exact quote from its source page. Code confirms that the quote is really there and that the line's numbers appear in it.
2. **A second AI checks the meaning**, and lies are planted in its work. The program changes one thing in a true line and mixes it in. If the checker misses a planted lie, its whole round is thrown away.
3. **A third pass plays the question blind,** to find questions with more than one right answer.
4. **A person approves each day.** Nothing is published automatically.

```mermaid
flowchart LR
  A[Official news pages] --> B[AI writes drafts]
  B --> C{Code: is the quote on the page?}
  C -- no --> X[Dropped]
  C -- yes --> D{Second AI, with planted lies}
  D -- misses a lie --> Y[Round thrown away]
  D -- catches them all --> E[I read and approve]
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

## Other parts worth a look

- **Typed answers, not multiple choice.** Spelling mistakes are matched with a hand-written edit distance ([`editDistance.ts`](src/judge/editDistance.ts)). An answer we didn't list never costs a try, because the gap may be ours.
- **A room for each kind of news.** One SVG cave is recoloured by code, so seven rooms cost no extra images ([`rooms.ts`](src/cave/rooms.ts)).
- **Sound with no audio files.** The seven cracks are the seven notes of one tune in Raag Bhupali's scale. Each right answer adds a note and one more voice to the music, and seven out of seven earns the full ending with the rocket. Any other day gets a softer one. It is all made in the browser ([`tune.ts`](src/sound/tune.ts), [`sound.ts`](src/sound/sound.ts)).
- **Built for cheap phones.** One small animation class, no animation library. It held 60 frames a second in Edge with the processor slowed 4 times. Reduced motion is respected.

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

## How it's organised

| Folder | Job |
|---|---|
| `src/judge` | Decides if a typed answer is right |
| `src/game` | Rules, points and saved progress |
| `src/cave` | The cave, its motion and its rooms |
| `src/sound` | Music and effects |
| `src/day` | Loads a day and checks its shape |
| `maker` | Finds news, drafts questions, plants lies and scores the checker |
| `public/days` | One approved JSON file per day |

There's no server or database: everyone gets the same questions, so a day is one static file. If a day is missing, a backup day is shown and labelled as one. Progress stays in the player's browser.

Every decision and rejected idea, with its reason, is in [`PROJECT.md`](PROJECT.md). Sources and their limits are in [`RESEARCH.md`](RESEARCH.md).

## What isn't done

- It isn't online yet, and hasn't been tested with a group of real players.
- Making a full day with the free AI limits has not finished in one go yet.
- Questions aren't made automatically. The next step is a daily run on GitHub Actions, still with a person approving each day.

## Credits

- Built by Parth with Claude Code. The idea, the decisions and the approval of every question are mine. Most of the code was written with AI help.
- The tune that climbs with each hit follows an idea from [Peggle Blast's sound team](https://www.audiogang.org/?p=3095). Music from loops of different lengths follows Brian Eno, by way of [Tero Parviainen's article](https://teropa.info/blog/2016/07/28/javascript-systems-music). The notes and code here are our own.
- Fonts: Baloo 2 and Rozha One, under the SIL Open Font License.
- Quotes from news and government pages belong to their publishers. They are kept short, as proof, with a link.

Code: [MIT](LICENSE).
