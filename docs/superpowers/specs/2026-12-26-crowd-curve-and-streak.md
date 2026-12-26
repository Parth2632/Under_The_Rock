# The crowd curve, the streak and a small backend

Status: updated on 26 December 2026, because Parth asked for Google sign-in and a free cloud. This version waits for Parth's yes. It replaces the Render choice from the same day. Nothing here is built.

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

## Sign-in

- **Never needed to play.** The game, the curve and the streak all work without it.
- **It does one job:** it keeps your streak and scores if you change phone or clear the browser.
- **When we ask:** on the end page, from your third day played, as one quiet line. Never before or during a question.
- **What we keep:** a scrambled form of the Google account id, the dates played and the points. Google also sends a name, email and picture. We don't store or log them.
- **Delete my data** removes it at once. A short privacy page says all this.

## Needs

| Need | Target |
|---|---|
| Cost | ₹0. Stay inside free limits |
| End page | Never waits for the server |
| Players | 0 to 10,000 plays a day, without a redesign |
| Lost server | The game still works. Only the curve and syncing pause |
| Private data | No names, emails or IP addresses stored |

## System

    Browser (GitHub Pages)
      |  Google button --> Google gives a signed token
      |
      +-- HTTPS --> FastAPI on Cloud Run --> Firestore
                      checks the token        plays, counts, players

    GitHub Actions --> tests --> Cloud Run (no saved cloud key)

| Call | Sends | Gets back |
|---|---|---|
| `PUT /v1/days/{date}/plays/{id}` | seven scores, each 0, 40, 70 or 100 | the day's counts |
| `GET /v1/days/{date}` | nothing | the day's counts. Also wakes the server |
| `POST /v1/session` | Google's token | our own session token |
| `PUT /v1/me/days` | dates and scores saved on this device | all saved days |
| `DELETE /v1/session` | session token | signed out |
| `DELETE /v1/me` | session token | everything about the player is deleted |

## Data

| Collection | Key | Holds |
|---|---|---|
| `plays` | date + random id for that day | seven scores |
| `days` | date | players per total score, and cracks per question |
| `players` | keyed hash of Google's `sub` | dates and scores |
| `sessions` | hash of the session token | player key, end date |

`plays` and `players` are never linked, so the curve stays anonymous.

## The ideas behind it

- **Safe to repeat (idempotency).** The browser makes the play id. In one transaction, a new id saves the play and adds to the counts. A repeated id changes nothing.
- **Count once, read cheaply.** One `days` record holds the finished counts, so a page view reads one record, not every play.
- **Merging streaks (set union).** Two phones both send their dates and the server keeps all of them. Order and repeats don't matter. For the same date, the first saved score stays. The streak is worked out from the dates, never stored as a number that can go wrong.
- **Sync after each finished day, not weekly.** Weekly could lose six days with a lost phone. One small write a day costs nothing at our size.
- **Fail softly.** 3 second limit, then the end page shows your own graph. Unsent scores wait on the device. Retries wait longer each time.
- **Hide the wake-up.** The server sleeps when idle. The game calls it at question 1, minutes before the curve is needed.
- **Limits in code.** One server copy at most, a small request size, a rate limit, only today and yesterday for the curve.

## Security

- The server checks the token's signature, audience, issuer and end time with Google's own Python library, and uses `sub`, never the email, as the id.
- The game and the server have different addresses, so a login cookie would be a third-party cookie, which browsers may block. The session token is sent in a header and kept in the browser instead. Any script on the page could read it, so we add a content policy and load no other scripts except Google's. It opens only dates and scores, and ends after 90 days.
- Only our game's address may call the server from a browser. That is not a login check, so every private call also checks the session.
- **Cheating is still possible,** because the browser works out the score. Fine with no prizes. A leaderboard would need the server to judge the answers.

## Hosting, read on official pages on 26 December 2026

| Choice | Free | Problem |
|---|---|---|
| **Google Cloud: Cloud Run + Firestore (pick)** | 2 million requests a month. Firestore: 1 GB, 50,000 reads and 20,000 writes a day. No end date | Needs a billing account with a card or other payment method. Going over is charged, and a budget only warns |
| Render + Neon | 750 hours a month, 1 GB. Neon needs no card | About a minute to wake. Not one of the big clouds |
| Railway | $5 of use a month | Stops for the month when it is used |

**Why Google Cloud:** sign-in and the server sit in one project, and Cloud Run runs an ordinary container, so FastAPI can move elsewhere. Firestore is the part that ties us in, so all database code stays in one file.

**Staying at ₹0:** at most one server copy, no always-on copy, budget alerts, old container images deleted, and a US region, because free outgoing data is North America only. India players wait a little longer, which the early call hides. The database's place is hard to change later. A new account's free trial cannot charge the card. After it ends, going over the limits on a paid account can.

**Load:** a play uses 2 writes, and a synced day 1 more. 20,000 writes a day is about 6,000 plays a day if everyone signs in, or 10,000 if nobody does. All plays update one `days` record, so a sudden rush could slow it. Split the counts into several records if tests show that.

**Not checked yet:** Cloud Run's real wake-up time, Google's sign-in inside Instagram and other in-app browsers, and the final rules for Google's consent screen.

## Order

1. Streak on the device, with tests. No server.
2. FastAPI on this laptop, with a local copy of Firestore. Tests for repeats, bad scores, wrong dates, fake and old tokens, and one player reading another's data.
3. The curve, tested with 0, 1, 19, 20 and 5,000 players, everyone tied, and the server off.
4. Sign-in, merge from two devices, sign out and delete.
5. Load test, then Parth sets up Google Cloud and the sign-in screen. Then it goes live.

## Later

- A leaderboard, only with server-side judging.
- Before a wide launch: check India's data law, above all for players under 18.
