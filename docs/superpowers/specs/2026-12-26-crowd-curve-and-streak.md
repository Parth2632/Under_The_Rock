# The crowd curve, the streak and a small backend

Status: a design for Parth to approve. Nothing here is built.

## What the player gets

1. **The crowd in the rock (main idea).** The end page shows a cut through the rock with the seven layers it already has, Bedrock to Sky. Each dot is a player, or a group of players on busy days, sitting where their score left them. It is a score distribution turned on its side. Your dot is the yellow torch. The line above says: "You got out further than 72% of players today."
2. **Your rarest crack.** "Only 18% cracked the rupee question. You did." It uses the same data, and gives a player with a low score something to be proud of too. If you cracked none that were rare, it names the question that beat the most people.
3. **A streak that forgives.** Days in a row, with one missed day allowed in any seven. The total, "days out of the rock", stays beside it and never goes down. Reason: 7 studies found that people did less after seeing a broken streak (see RESEARCH.md).

## Honest numbers

- We draw the real shape. It may not be a neat bell curve, and we never bend it into one.
- Percentile = players with a lower score / all other players. Ties are not counted as beaten.
- Fewer than 20 other players: no percentage. Show the dots and "9 people so far".
- No made-up players, ever.
- Backup days are kept apart from real days.

## Motion

- The dots are simply there. Only your torch moves: it climbs from Bedrock to your layer once, in 600 ms, then the sentence appears.
- Once per day. A reload or a second look shows the finished picture. Reduced motion shows it at once.
- `transform` and `opacity` only. Nothing blocks a tap.

## System

    Game (GitHub Pages) --HTTPS--> FastAPI (Vercel, free) --> Postgres (Neon, free)

| Call | Sends | Gets back |
|---|---|---|
| `PUT /v1/days/{date}/plays/{id}` | seven scores, each 0, 40, 70 or 100 | the day's counts |
| `GET /v1/days/{date}` | nothing | the day's counts |

Counts: players per total score, and how many cracked each question. The game works out the percentile from them.

One table: `plays(date, id, points[7], total, created_at)`, with `(date, id)` as its key.

- **Safe to send twice.** The browser makes a random id for each day. A retry sends the same id and changes nothing.
- **Private.** No name, email or account. A new id each day, so days can't be joined into a history of one person. We do not store IP addresses.
- **The game never waits.** If the server is slow, asleep or over its limit, the end page shows your own graph, as today, and sends the score next time.
- **Only today and yesterday** (India dates) accept scores. The date must be a real day file.
- **Cheating is possible,** because the score is worked out in the browser. Checks on values and a rate limit stop floods, not a determined cheat. That is fine while there are no prizes or names. Revisit before any leaderboard.

**The streak needs no backend.** The game already saves the dates you played. It stays on one device. Moving it between devices needs accounts, which we leave out for now.

## Hosting, read on official pages on 26 December 2026

| Host | Free plan | Problem |
|---|---|---|
| **Vercel + Neon (pick)** | FastAPI runs as one function, 1,000,000 calls a month. Neon: 1 GB, no card, not a trial | Two services. First call after a rest can be slow; not measured. Read Vercel's fair-use terms before launch |
| Railway (runner-up) | $5 of use a month, app and database together | Sleeps after 5 to 10 idle minutes. Stops for the month when the $5 is used |
| Render | 750 hours a month | About a minute to wake. The free database is deleted after 30 days plus 14 |

Python adds a second language. A TypeScript function would be simpler. FastAPI is Parth's choice, and it is a fair one to learn from.

## Order

1. Streak, with tests. No server.
2. FastAPI and the table, tested here with a local database.
3. The curve, tested with 0, 1, 19, 20 and 5,000 players, a tie of everyone, and the server switched off.
4. Parth makes the Vercel and Neon accounts. Then it goes live.

## What we would change later

- Store running counts instead of counting rows, if a day passes about 10,000 plays.
- Accounts, only if players ask to keep a streak across devices.
