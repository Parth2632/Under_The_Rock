---
name: make-tomorrow
description: Use when Parth asks to make tomorrow, make the next day, or draft stories for a date in Under the Rock.
---

# Make tomorrow

GitHub makes the stories by itself (`.github/workflows/daily.yml`), with no laptop and no approval. Use this only to look at a run, repair a day or write a story by hand.

| Command | What it does |
|---|---|
| `npm run day usage` | What is left of today's free AI limits. Look here first |
| `npm run day picture` | Turns one proven story into a picture story, then fills the coming days |
| `npm run day voice` | Records the lines that have no voice yet |
| `npm run day facts` | Finds one new true story, proves every line, and saves it in `maker/facts` |
| `npm run day trial <groq or gemini>` | Tests a checker on the locked lines in `maker/answer-key.json` |
| `npm run check-quotes` | Opens every source again and looks for each quote |

Every reply is saved in `work`, so a command that stopped goes on from there when it runs again.

- The rules each AI gets are in this folder: `picture.md` and `writer.md` write, `checker.md` checks facts, `kind.md` reads for harm.
- Fix the story, never the check. Never open a key file or print a key.
- A story written by hand needs a source for every fact, the `writing` skill for its words, and `npm test`.
- Deaths, crimes against people and serious politics are never picture stories.
