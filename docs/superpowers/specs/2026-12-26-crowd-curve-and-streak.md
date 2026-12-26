# The crowd curve, the streak and a small backend

Status: updated on 26 December 2026, because Parth asked for Google sign-in and a free cloud. Parth approved this version the same day. It replaces the Render choice. Step 1, the streak, is built. The rest isn't.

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

    Browser
      |  Google button --> Google gives a signed token
      |
      +-- one address --> Firebase Hosting
                            |-- /        the game (saved files)
                            +-- /api/**  FastAPI on Cloud Run --> Firestore

    GitHub Actions --> tests --> Google Cloud (no saved cloud key)

**One address for the game and the server** is the main security choice. The login can then sit in a cookie that page scripts can't read. On GitHub Pages it would have to sit in browser storage, which OWASP warns against. Every project on `parth2632.github.io` also shares that storage.

| Call (all under `/api/v1`) | Sends | Gets back |
|---|---|---|
| `PUT /days/{date}/plays/{id}` | seven scores, each 0, 40, 70 or 100 | the day's counts |
| `GET /days/{date}` | nothing | the day's counts. Also wakes the server |
| `POST /session` | Google's token | a login cookie |
| `PUT /me/days` | dates and scores saved on this device | all saved days |
| `DELETE /session` | cookie | signed out |
| `DELETE /me` | cookie | everything about the player is deleted |

## Data

| Collection | Key | Holds |
|---|---|---|
| `plays` | date + random id for that day | seven scores |
| `days` | date | players per total score, and cracks per question |
| `players` | keyed hash of Google's `sub` | dates and scores |
| `sessions` | SHA-256 of the login token | player key, last used, end date |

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

Checked against the OWASP API Top 10 (2023). Sources and grades are in `RESEARCH.md`. Each protection has a test that must pass before launch.

| Risk | Protection | Test |
|---|---|---|
| Fake or old Google login | Google's own Python library checks signature, audience and end time. We also check the issuer. The id is `sub`, never the email | Wrong key, wrong audience, wrong issuer and expired tokens all get 401 |
| Stolen login | Random 256-bit token in a `__session` cookie: HttpOnly, Secure, SameSite=Lax. Only its hash is stored. New token at each sign-in. Ends after 30 unused days, or 90 days in total | Page script can't read it. Old and signed-out tokens get 401 |
| Another site acting as you | Every change needs our own address in `Origin` and a JSON body | Other or missing `Origin` gets 403 |
| Reading another player's data | No call takes a player id. The server gets it only from the cookie | Player A can never get, change or delete player B |
| Bad input | Strict shapes, unknown fields refused, 16 KB limit, real dates only | Wrong types, extra fields, huge bodies and old dates get 4xx, never 500 |
| Floods and cost | Limits per visitor and per login, held in memory. One server copy. Budget alert. An off switch for the server | Too many calls get 429, and the game still finishes |
| Bad script in the page | Content policy: only our files and Google's sign-in run. No HTML from the server is ever inserted | Injected scripts don't run, in a real browser |
| Our page inside a fake site | `frame-ancestors 'none'` as a real header | Loading it in a frame fails |
| Stolen cloud key | There is none. GitHub proves who it is for each release, for this repo and `main` only | A run from another branch is refused |
| Server breaks out | Its own account with access to Firestore only. Database closed to browsers | Direct database access from a browser is refused |
| Bad package or action | Exact versions, GitHub Actions pinned to a commit, known problems checked on every push | The check fails on a known bad package |
| Leaks in logs | No tokens, cookies, names or emails in logs. Errors say little to users | Search the logs after the tests |

**What this can't do**

- If a bad script ever runs in the page, it can still act as the signed-in player, even with a safe cookie. So stopping scripts matters most.
- Scores can be faked, because the browser works them out. Fine with no prizes. A leaderboard would need the server to judge the answers.
- Cloud Run's own address stays open, because this kind of hosting needs that. So the server repeats every check and never trusts the front.
- A big attack could still cost money. One server copy limits it, and alerts can come hours late. Turning billing off by itself may delete things, so we use the off switch instead.

## Working properly

- The game never waits for the server. If it is slow or down, you play and finish as today.
- A test copy and the live copy use separate projects, so tests never touch real players.
- One command goes back to the last good version. We try it once before launch.
- Automatic backups aren't in the free limits. We save a copy by hand each week, and restore one before launch to prove it works.
- After each release, an automatic check opens the live game, saves a test play and signs in with a test login, on the test copy first.

## Hosting, read on official pages on 26 December 2026

| Choice | Free | Problem |
|---|---|---|
| **Google Cloud: Firebase Hosting + Cloud Run + Firestore (pick)** | Hosting: 10 GB saved. Cloud Run: 2 million requests a month. Firestore: 1 GB, 50,000 reads and 20,000 writes a day | Needs a billing account with a card or other payment method. Going over is charged, and a budget only warns |
| GitHub Pages + Cloud Run | Same server | Two addresses, so no safe login cookie. No real security headers |
| Render + Neon | 750 hours a month, 1 GB. Neon needs no card | About a minute to wake. Not one of the big clouds |

**Free downloads:** Google's two pages disagree: 360 MB a day or 10 GB a month. A first visit is likely 0.2 to 0.4 MB (an estimate from file sizes), so either is roughly 900 or more new visitors a day. Above it costs $0.15 a GB.

**Moving:** the new address will be `<project>.web.app`. Progress saved on `github.io` doesn't move by itself. The game went live today, so moving now costs almost nothing. The old address will show a link to the new one.

**What ties us to Google:** Firestore. All database code stays in one file, and FastAPI runs in an ordinary container.

**Staying at ₹0:** at most one server copy, none kept awake, budget alerts, old container images deleted, and region `us-central1`, because free outgoing data is North America only. India players wait a little longer, which the early call hides. The database's place is hard to change later. A new account's free trial can't charge the card. After it ends, a paid account can.

**Load:** a play uses 2 writes, and a synced day 1 more. 20,000 writes a day is about 6,000 plays a day if everyone signs in, or 10,000 if nobody does. All plays update one `days` record, so a sudden rush could slow it. Split the counts into several records if tests show that.

**Not checked yet:** Cloud Run's real wake-up time, whether Hosting passes our cookie and headers exactly as we set them, Google's sign-in inside Instagram and other in-app browsers, and the final rules for Google's consent screen.

## Order

1. Streak on the device, with tests. No server.
2. FastAPI on this laptop, with a local copy of Firestore. Every test in the security table that can run here.
3. The curve, tested with 0, 1, 19, 20 and 5,000 players, everyone tied, and the server off.
4. Sign-in, merge from two devices, sign out and delete.
5. Parth makes the Google Cloud project and the sign-in screen. First the test copy: cookies, headers, going back, restore, and a small load test.
6. A security review of the whole change by a fresh reviewer. Fix what it finds. Then live, after Parth's yes.

## Later

- A leaderboard, only with server-side judging.
- Before a wide launch: check India's data law, above all for players under 18.
