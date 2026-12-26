# The crowd curve, the streak and a small backend

Status: Parth approved the design on 26 December 2026, then ruled out adding a card and using Vercel. The new pick is Railway and Firebase's free plan, and it waits for Parth's yes. The streak is live. The server, the crowd curve and the sign-in screens are built and tested on the laptop, and are not online.

## What the player gets

1. **The crowd curve (main idea).** The end page shows today's scores as a smooth hill, from Bedrock to Sky. Your torch stands on it at your score, and it lights up the scores below yours. The hill is folded paper inside a dark cave window. Only Bedrock, Sky and your own layer are named, because seven names do not fit a phone; screen readers get all seven. The line above says: "You got out further than 72% of players today." The first version used rows of dots. Parth asked for a real curve.
2. **Your rarest crack.** "Only 18% cracked the rupee question. You did." It uses the same data, and gives a player with a low score something to be proud of too. If you cracked none that were rare, it names the question that beat the most people.
3. **A streak that forgives.** Days in a row, with one missed day allowed in any seven. The total, "days out of the rock", stays beside it and never goes down. Reason: 7 studies found that people did less after seeing a broken streak (see RESEARCH.md).

## Honest numbers

- We draw the real shape. Each player is a small bell and the curve is their sum (a kernel density estimate, a known method). It may not be a neat bell curve, and we never bend it into one.
- Percentile = players with a lower score / all other players. Ties are not counted as beaten.
- Fewer than 20 other players: no percentage and no curve. Each player is a dot, and the line says "9 people so far".
- No made-up players, ever.
- Backup days are kept apart from real days.

## Motion

- The hill is simply there. Only your torch moves: it walks along the hill to your score once, in 0.45 to 1.1 seconds (longer for a higher score), and lights the hill behind it. Then the sentence appears.
- Once per day. A reload or a second look shows the finished picture. Reduced motion shows it at once.
- `transform` and `opacity` only. Nothing blocks a tap.

## Sign-in

- **Never needed to play.** The game, the curve and the streak all work without it.
- **It does one job:** it keeps your streak and scores if you change phone or clear the browser.
- **When we ask:** on the end page, from your third day played, as one quiet line. Never before or during a question. Before day three, a small "Played on another phone? Sign in" sits at the bottom of the page, for someone with a new phone.
- **Google loads only after a tap** on "Sign in". Until then the page never contacts Google.
- **Inside another app's browser** (LinkedIn, Instagram, Facebook, Android web views) it says to open the page in Chrome or Safari, because Google doesn't support sign-in there.
- **Sign out** saves first, then takes the days off the device. On a shared phone, the next person's account can't pick them up. Today's page stays, and is never sent to another account.
- **What we keep:** a scrambled form of the Google account id, the dates played and the points. Google also sends a name, email and picture. We don't store or log them.
- **Delete my data** removes it from the server at once and ends every login. The streak on the device stays. `public/privacy.html` says all this.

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
      +-- one address --> Railway (free plan, no card)
                            |-- /        the game (saved files)
                            +-- /api/**  FastAPI --> Firestore (Firebase's free plan, no card)

**One address for the game and the server** is the main security choice. The login can then sit in a cookie that page scripts can't read. On GitHub Pages it would have to sit in browser storage, which OWASP warns against. Every project on `parth2632.github.io` also shares that storage.

| Call (all under `/api/v1`) | Sends | Gets back |
|---|---|---|
| `PUT /days/{date}/plays/{id}` | seven scores, each 0, 40, 70 or 100 | the day's counts |
| `GET /days/{date}` | nothing | the day's counts. Also wakes the server |
| `POST /session` | Google's token | a login cookie, and the account's tag |
| `PUT /me/days` | the tag, and up to 60 dates and scores not sent before. Backup days are left out | all saved days |
| `DELETE /session` | cookie | signed out |
| `DELETE /me` | cookie and the tag | everything about the player is deleted |

## Data

| Collection | Key | Holds |
|---|---|---|
| `plays` | date + random id for that day | the date only |
| `days` | date | players per total score, and cracks per question |
| `players` | keyed hash of Google's `sub` | dates and scores |
| `sessions` | SHA-256 of the login token | player key, last used, end date |

`plays` and `players` are never linked, so the curve stays anonymous. A play once held its seven scores, and those could be matched with a player's own saved scores. Now they only go into the day's totals.

## The ideas behind it

- **Safe to repeat (idempotency).** The browser makes the play id. A new id saves the play and adds to the counts, together or not at all. A repeated id changes nothing.
- **Count once, read cheaply.** One `days` record holds the finished counts, so a page view reads one record, not every play.
- **Merging streaks (set union).** Two phones both send their dates and the server keeps all of them. Order and repeats don't matter. For the same date, the first saved score stays. The streak is worked out from the dates, never stored as a number that can go wrong.
- **Save without locks (optimistic concurrency).** Read, then save only if nobody changed the player since, else try again. The first version used locks: with six phones at once, 46 of 72 saves failed and some took 10 seconds. Now a test with six phones passes.
- **Sync after each finished day, not weekly.** Weekly could lose six days with a lost phone. One small write a day costs nothing at our size.
- **Fail softly.** 3 second limit, then the end page shows your own graph. Unsent scores wait on the device. Retries wait longer each time.
- **Hide the wake-up.** The server sleeps when idle. The game calls it at question 1, minutes before the curve is needed.
- **Limits in code.** A small request size, a rate limit, only today and yesterday for the curve.

## Security

Checked against the OWASP API Top 10 (2023). Sources and grades are in `RESEARCH.md`. Each protection has a test that must pass before launch.

| Risk | Protection | Test |
|---|---|---|
| Fake or old Google login | Google's own Python library checks signature, audience and end time. We also check the issuer. The id is `sub`, never the email | Wrong key, wrong audience, wrong issuer and expired tokens all get 401 |
| Stolen login | Random 256-bit token in a `__session` cookie: HttpOnly, Secure, SameSite=Lax. Only its hash is stored. New token at each sign-in. Ends after 30 unused days, or 90 days in total | Page script can't read it. Old and signed-out tokens get 401 |
| Another site acting as you | Every change needs our own address in `Origin` and a JSON body | Other or missing `Origin` gets 403 |
| Reading another player's data | No call takes a player id. The server gets it only from the cookie | Player A can never get, change or delete player B |
| Two people on one device | The server gives each account a tag. Every save and delete must carry the tag that matches the cookie. The game keeps one person's days apart from the next person's | After a sign out, an ended login, a delete, or in an old tab, the next account gets nothing |
| Bad input | Strict shapes, unknown fields refused, 16 KB limit, real dates only | Wrong types, extra fields, huge bodies and old dates get 4xx, never 500 |
| Floods and cost | Limits per visitor and per login, held in memory. Saving stops at 8,000 plays a day. An off switch. No card on file, so there is no bill to run up | Too many calls get 429, and the game still finishes |
| Bad script in the page | Content policy: only our files and Google's sign-in run. No HTML from the server is ever inserted | Injected scripts don't run, in a real browser |
| Our page inside a fake site | `frame-ancestors 'none'` as a real header | Loading it in a frame fails |
| Stolen cloud key | One key that can only reach Firestore, kept in the host's secret settings and never in Git | The key can't open anything else |
| Server breaks out | Its own account with access to Firestore only. Database closed to browsers | Direct database access from a browser is refused |
| Bad package or action | Exact versions, GitHub Actions pinned to a commit, known problems checked on every push | The check fails on a known bad package |
| Leaks in logs | No tokens, cookies, names or emails in logs. Errors say little to users | Search the logs after the tests |

**What this can't do**

- If a bad script ever runs in the page, it can still act as the signed-in player, even with a safe cookie. So stopping scripts matters most.
- Scores can be faked, because the browser works them out. Fine with no prizes. A leaderboard would need the server to judge the answers.
- The limits are held in memory, so they start again when the server restarts.
- A big flood could use up the month's free credit and stop the server. The copy of the game on GitHub Pages stays as a spare.

## Working properly

- The game never waits for the server. If it is slow or down, you play and finish as today.
- A test copy and the live copy use separate projects, so tests never touch real players.
- One command goes back to the last good version. We try it once before launch.
- Automatic backups aren't in the free limits. We save a copy by hand each week, and restore one before launch to prove it works.
- After each release, an automatic check opens the live game, saves a test play and signs in with a test login, on the test copy first.

## Hosting, read on official pages on 26 December 2026

Parth's rule: **no card, ever.**

| Choice | Free | Problem |
|---|---|---|
| **Railway + Firestore on Firebase's free plan (pick)** | $5 of credit a month, "No credit card required". Stops when the credit ends. Firestore: 1 GB, 50,000 reads and 20,000 writes a day, "No payment method needed" | Sleeps when idle, and the wake-up time isn't stated. A new account must be verified with GitHub, or its outside network is limited |
| Cloudflare Workers + D1 | 100,000 calls a day | Our server would need its storage and sign-in rewritten. 10 ms of work per call. Its own pages don't say whether a card is needed |
| Render | 750 hours a month | About a minute to wake. Reports disagree on whether it asks for a card |
| Browser straight to Firestore, no server | Same Firestore limits | The database rules must do all the security. A similar game ran this way for years, then moved to a server in December 2026 |
| Vercel, Google Cloud Run | | Ruled out by Parth |

**Why this one:** the FastAPI server runs there as it is, and one address can hold the game and the server. Never link a billing account to the Firebase project, because that moves it to the paid plan.

**Moving:** the address will change. Progress saved on `github.io` doesn't move by itself, so move before sharing the game widely.

**Load:** a play uses 2 writes, and a synced day 2 more. 20,000 writes a day is about 5,000 plays if everyone signs in, or 10,000 if nobody does. Measured on this laptop with a copy of Firestore, 25 players at a time: 200 of 200 saved, half within 129 ms and 95% within 225 ms, using 66 MB. The internet will add to that.

**Not checked yet:** Railway's wake-up time, how much of the $5 a real day uses, whether it passes our cookie, headers and the visitor's address as expected, real Google sign-in on any device (one of Google's pages says iPhones need its redirect style, and ours uses a pop-up), Google's newer browser sign-in (FedCM), whether the in-app browser check catches them all, and the final rules for Google's consent screen.

## Order

1. **Done:** streak on the device, with tests. No server.
2. **Done:** FastAPI on this laptop, with a local copy of Firestore. 119 tests. 18 protections were broken on purpose, and the tests caught each one.
3. **Done:** the crowd curve on the end page, played against the local server. It stays off in the published game until the server is online (`VITE_CROWD=on` turns it on).
4. **Done:** sign-in, merge from two devices, sign out and delete, played in a browser against the local server with a test login. It turns on when the game is built with `VITE_CROWD=on` and `VITE_GOOGLE_CLIENT_ID`.
5. Parth makes the free Railway and Firebase accounts and the sign-in screen. First the test copy: cookies, headers, going back, restore, and a small load test.
6. A security review of the whole change by a fresh reviewer. Fix what it finds. Then live, after Parth's yes.

## Later

- A leaderboard, only with server-side judging.
- Before a wide launch: check India's data law, above all for players under 18.
