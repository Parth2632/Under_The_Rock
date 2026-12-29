---
name: make-tomorrow
description: Use when Parth asks to make tomorrow, make the next day, or draft stories for a date in Under the Rock.
---

# Make tomorrow

GitHub makes each day by itself (`.github/workflows/daily.yml`), so this is only for making or fixing a day by hand. A day is five true stories with six events each (one news, two important, two fun; three or four on a short day), in the shape of `src/day/types.ts`.

**With Groq and Gemini:** `npm run day make <date>`. It finds articles, writes, lets AI players test, checks every line and stops with `work/<date>/review.md`. Run it again if it stops: finished work is saved. Add `last` to use the tokens kept back. `npm run day usage` shows what is left. Then `npm run day publish <date>` saves it, and `npm run check-quotes <date>` opens every source again.

**By hand:** follow `writer.md` in this folder (and `important.md` with `fair.md` for an important issue), put the file in `public/days`, then run `npm test` and `npm run check-quotes <date>`. Never change a day that is already published. Show Parth the stories first, and push only after a yes.

- Never repeat a story: a test compares ids and sources across all days.
- Each day mixes fresh news with something odd. The newest comes first.
- Parties and politicians only in important news, plainly, with both sides and no praise. No symbols, slogans or maps. Never a story with victims of rape, terror or violence. And no jokes about death, crime victims, religion, caste, bodies or groups.

**Changing the checker:** `maker/answer-key.json` is locked by a test. `npm run day trial <groq|gemini>` scores a checker on it: 0 lies accepted, at most 1 overreach, at most 4 true lines rejected. `maker/log.jsonl` keeps every real run. Read its failures and fix the most common kind first.
