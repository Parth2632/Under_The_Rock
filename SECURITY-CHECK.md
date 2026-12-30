# Security check: 26 December 2026

**Verdict: no proved holes left open in what was tested.** A test copy of the server is online now and was checked too. Real Google sign-in there is not tested yet. This is a strong student-level check, not a professional audit.

## Holes found and fixed

None of these let a stranger in. They matter when two people share one browser.

| # | What went wrong | Why | Fix | Proof |
|---|---|---|---|---|
| 1 | After a login ended or a delete, the next person to sign in got the last person's days | The game did not remember whose days it held | The server gives each account a tag. Days with another tag are kept apart (`src/game/account.ts`) | "when a login has ended / erased, the next person does not get those days" |
| 2 | An old tab could bring days back after a sign out, and could save or delete as the next person | Each tab trusted its own memory, and the server only looked at the cookie | Tabs read the saved state before every step. The server refuses a tag that does not match the cookie, with 409 (`server/app/main.py`) | "an old tab never saves or deletes as the next person", `test_a_page_opened_by_one_player_cannot_save_or_delete_as_the_next` |
| 3 | Someone who could read the database could match a crowd play to a player | Both places held the same scores | A play now keeps only its date. Scores go straight into the day's totals (`server/app/store.py`) | `test_scores_in_the_crowd_cannot_be_traced_to_a_player` |
| 4 | The privacy page did not say that crowd totals stay after a delete | Wording | `public/privacy.html` says it now | Read again |

Tests for 1 to 3 failed before the fix and pass now. Seven protections were then broken on purpose. The tests caught five at first, and all seven after two tests were made stricter.

## Attacks that failed

Run on a local copy of the server in its container, with made-up players.

- **Login:** a fake Google login, no cookie, a wrong cookie, and a cookie used after sign out, delete, or running out.
- **Other people's data:** naming another player, and using an old page with the next person's cookie.
- **Another website:** calls with a wrong origin or two origins.
- **Bad input:** minus, decimal, huge and text scores, extra fields, old days, broken bytes and climbing paths.
- **Repeats:** the same play sent 10 times at once counted once.
- **Flood:** 700 calls at once. 333 were refused, and the server kept working.
- **Left open:** API docs, `.env`, `.git`, admin and debug pages all gave 404.
- **Logs:** no keys, logins, emails or addresses.
- **Normal use:** 200 players were all saved.

## Second look: the box that delivers the game and server

A fresh reviewer read the new code on the same day and found nothing serious. Three small slips were fixed, each with a test that failed first (`server/app/pages.py`):

- Broken requests for part of a file got an answer without the safety headers.
- An odd address such as `/assets/..%2findex.html` could keep an old game page in a browser for a year.
- On Windows only, impossible file names gave a crash page instead of "Nothing here".

## Third look: the test copy online

Run gently against the real test copy on Railway, with made-up plays and the real test database.

**One hole found and fixed.** The limit of 60 calls a minute for each visitor did nothing online. 75 calls from one visitor all got through. The server looked for the visitor's address at the end of `X-Forwarded-For`, but Railway writes it in `X-Real-IP`. One person could have used up the day's free limit for everyone. No private data was open. The fix is in `server/app/guard.py`, with tests that failed first.

After the fix, 60 of 75 calls got through. Then 32 more calls with faked addresses, in six different headers, were all refused.

These also failed online: calls from another website, two origins, old and future days, broken scores, extra fields, made-up logins, climbing paths, and a stranger reading the database directly. The same play sent 10 times at once counted once. The safety headers were on every answer that was checked.

## Fourth look: sign-in before play

The sign-in changed: it now comes before the game, lasts up to 90 unused days or one year, and works on one device at a time. Tested on a local copy with the real server code, a test database and a fake Google. It isn't tested with real Google yet.

These failed, as they should: opening the game without a login, sending a score or days without one, a made-up Google login, and using the first device's old cookie after a second device signed in. Eight sign-ins at the same moment left one login. With the server down, a signed-in device still plays and a new one stays out with a clear message.

Limits: someone who changes the page's code in their own browser can open the game without signing in, but can't send a score. A stolen cookie would work for longer than before, until its owner signs in again anywhere.

## Fifth look: the seven changes of 28 December

Quick size. The server, packages and build steps did not change. What is new to an attacker is the challenge link and the answer box.

**One weakness proved and fixed.** One signed-in player could add many scores to the same day by making up a new play id each time: 30 a minute. That bent the curve. About 4.5 hours of it would have used up the day's 8,000 plays, so nobody else's score would have counted. No private data was exposed. Now the record of a play is named after a scrambled code of the player and the date (`play_key` in `server/app/login.py`), so the database itself refuses a second one. Repeats no longer use up the day's plays. Six tests failed before the fix and pass now: many ids, the same moment, a restarted server, a new login, and deleting the account and coming back.

Safe, proved on a local copy:

- **Challenge link:** 11 bad links (HTML, scripts, too big, minus, other number styles, a bad date) were ignored, and a normal link worked. The friend's score is not sent to the server.
- **Answer box:** HTML typed as an answer shows as plain text.

Safe, on the live copies: no keys or source maps in the browser files, `.env`, `.git`, docs and admin pages give 404, and the server refuses a score without a login, a made-up login, a delete without a login and a sign-in from another website.

Tools: npm audit and pip-audit found nothing. An own search of the whole Git history for key shapes found nothing. Gitleaks and Semgrep were not run this time. All 173 server tests pass after the fix.

## Tools

| Tool | Result |
|---|---|
| Gitleaks, all 50 commits | No leaks |
| Own check for the 4 real keys in Git history | 0 found |
| npm audit, pip-audit | No known problems |
| Semgrep | 2 notes. One is a false alarm in a test-only file. One is small hardening, below |
| Published build | No keys, no source maps |

## Known limits

- **A player can send a made-up score.** Answers are checked in the browser, so the curve is for fun and must never decide a prize. Each player counts once a day, so faking many scores takes many Google accounts.
- **Later:** make `uv` wait 7 days before accepting brand-new package versions.

## Not checked

- Real Google sign-in, deleting a real account, a real phone and Safari.
- Many players at once on the online copy. The container on the laptop handled 200.
- Restoring a backup of the real online database. (Done on 29 December 2026: a real copy went into a test database on the laptop and matched. The live database itself was never replaced.)
- Does not apply: payments, coupons, file uploads, admin roles, SQL, and AI replies to players.

## 29 December 2026: the ordering game, quick check

- **Less to attack.** Players no longer type answers, so the live AI check and its address (`/api/.../check`) are gone, and the server holds no AI key.
- **Safe, tested:** the server accepts only the exact points this game can give, for exactly three stories, and saves each player once a day. All 177 server tests pass, including the older attacks.
- **Safe, checked:** no keys or source maps in the built game, none in the new commit, and no known problems in the packages on both sides.
- **Known and accepted:** the order is checked in the browser, so a player can fake a score. There is no leaderboard and nothing to win.
- **Not checked:** the free code scanners were not run this time.

## 29 December 2026: new limits, and the whole attack list again

The old limits kept real players out: 10 sign-ins a minute from one address, and a daily stop that came after the free database would already be full. The new ones are in `server/app/settings.py`.

| Limit | Before | Now |
|---|---|---|
| Calls a minute from one address | 60 | 300 |
| Sign-ins a minute from one address | 10 | 60 |
| Sign-ins a minute for one Google account | none | 10 |
| Made-up logins a minute from one address | only the general limit | 20 |
| Calls a minute from everybody | 600 | 1,500 |
| Free database writes a day | 8,000 scores | scores stop at 15,000 writes, streaks at 18,000, sign-in last |

**Safe, proved on a local copy** with the real server code, a test database and a fake Google. Numbers are from the attack list.

- 2: one player saving, deleting or reading as another. 3, 22 and 25: hidden pages, `.env`, `.git` and climbing paths. 6: extra fields.
- 9, 23 and 24: ten scores at the same moment count once, and an old day is refused. 10: minus, decimal, huge, text and empty scores.
- 11 and 18: 30 made-up logins, of which 10 never reached the database, while a real player still got through. A flood of 400 calls from one address, of which 300 were answered.
- 12: quotes in the path. 16: only named fields come back. 17: broken input gives a plain message. 19: a login used after sign out. 20: a call from another website. 26: no logins, addresses or emails in the logs.
- 4 and 13: no keys or source maps in the built game, and no key shapes in the whole Git history. npm audit and pip-audit found nothing.

All 184 server tests pass. Twelve of them failed before the change.

**Does not apply:** 1 (players type nothing that others see), 7 and 8 (no payments), 14 (no uploads), 21 (the server opens no address a player sends).
**Not checked this time:** 5 (the story maker reads web pages, has no tools, and code checks what it writes), 15 (reading the online database directly, refused in an earlier check), Gitleaks and Semgrep, and a crowd on the live copy.

## The picture stories, 30 December 2026

Quick size. The server, its packages and the sign-in did not change. New in the browser: story files, recorded voices, and choices saved on the device.

- **Scripts in a story:** words are drawn as plain text by React and the canvas. No raw HTML is used anywhere, and no story file can hold code: only names from a fixed list, checked by a program.
- **Outside addresses:** stories and voices come from the game's own address. The content rules did not need to be opened further, and a built copy showed no blocked requests.
- **Changed choices on the device:** broken or made-up choices are ignored. Someone can fake their own result, as before. It isn't sent to the server: only the day played is.
- **Keys:** the voice key is used on a laptop only. The built files, the changes and the voice list were searched for keys, and none were found. No source maps are published.
- **Packages:** `npm audit` found no known problems.
- **Tests:** 186 server tests and all game tests passed.

Not checked: real Google sign-in with the new pages, and an iPhone.

## 31 December 2026: the ordering game removed, quick check

- **Less to attack.** The addresses that read and saved old scores are gone, and a test makes sure they stay gone. What is left: health, sign-in, the player's own days, and the picks of a day.
- **Safe, tested on a local copy:** only a signed-in player's picks are counted, once a day, for real days and in the exact shape a day can have. The older attacks on the removed address now run against this one.
- **The daily run on GitHub** still can't change a day that is already saved. It may add only story files, recordings and proven facts, checked by name in both of its jobs.
