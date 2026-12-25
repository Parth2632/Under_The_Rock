# Make tomorrow: system design

Parth approved this on 25 December 2026: Claude drafts a day in this app, code and fresh AIs check it, and Parth approves it. No nightly runs yet. Players never talk to an AI.

## 1. What it must do
- Turn official news into 7 sourced questions, one per topic, for one date.
- Never publish a line its source doesn't support, and never publish without Parth's yes.
- Cost nothing extra: it runs in the Claude app, with no API key and no server.

Size: one day per run, 7 to 30 drafts, up to 40 pages. One person runs it. Nothing here needs to scale, because every player reads the same small file.

## 2. The parts

```
official feeds ──> collect ──> headlines.json
                                   │ Claude picks stories
official pages ──> read ─────> pages.json ◄──────────────┐
                                   │ Claude writes        │ exact quotes
                               drafts.json ──> check ─────┘ (code)
                                   │ passes
answer-key.json ──> packets ──┬──> support.json ──> fresh AI: line checker
   (our past mistakes)        ├──> solve.json ────> fresh AI: blind player
                              └──> key.json (kept from both)
                                   │ replies
                               score ──> passed.json, maker/log.jsonl
                                   │
                               review.md ──> Parth says yes ──> publish ──> public/days/<date>.json
```

| Part | Job |
|---|---|
| `maker/collect.ts` | Lists headlines. Drops sad stories and named figures. |
| `maker/page.ts` | Page to plain text, its date, official sites only, refuses "not found" pages. |
| `maker/gate.ts` | Shape, exact quote on the saved page, numbers, names, freshness, repeats, phrases. |
| `maker/plantLie.ts` | Changes one thing in a true line. |
| `maker/packet.ts` | Builds both packets with traps inside, and scores the replies. |
| `maker/grade.ts` | Scores any checker on the locked answer key. |
| `maker/cli.ts` | `npm run day <command> <date>`. |
| `.claude/skills/make-tomorrow` | The steps Claude follows, and what the two fresh AIs are told. |

**Storage:** plain files. `work/<date>/` holds one night's work and git ignores it. `public/days/<date>.json` is the only thing a player gets.

**The deal between steps:** each step reads the file before it and refuses to run if that file is missing or has changed. `settled.json` remembers what a trusted checker said about each line. `key.json`, `passed.json` and `day.json` carry a fingerprint of what they were made from.

## 3. Clever mechanics
**The main one: traps.** The checker's packet hides lines whose right verdict we already know. Some are lies made by code. Some are overreaches we really wrote before, where the quote was real but the line said more. Miss one, and the whole reply is thrown away. So an AI has to prove itself every night before its opinion counts.

| Technique | Where it is used |
|---|---|
| Plant faults with known answers | Lies hidden in every packet |
| Learn bug patterns from real fixes | `maker/answer-key.json`: 58 lines from our own corrections |
| Test both ways | True lines are hidden too, so a checker that rejects everything fails |
| Lock the test, one score | A test breaks if the answer key changes |
| Simplest version first | A plain prompt was scored beside our instructions |
| Code decides, not the AI | Quotes, numbers, dates, names and phrases are checked by code |
| Never tell the AI what the check is | Neither AI is told that traps exist |
| Permission to be unsure | "Unsure" counts as a fail, not a guess |
| Bots play first, and prove it can be solved | The blind player must reach a listed answer |
| Limits in code, not in the prompt | Official sites, 40 pages, 30 drafts, 3 tries, 25 seconds |
| One seed | The date is the seed, so any packet can be rebuilt exactly |
| Fail each step in turn | A test removes each file in turn and checks that nothing is published |
| Longer waits between tries, plus a random gap | Opening pages |
| Safe to run twice | Publishing the same day again does nothing; a different day is refused |
| Fingerprint | A day changed after its review can't be published |
| Safe failure | A missing day falls back to the backup day already in the game |
| Replay only the failed step | A passed line isn't asked again. A rejected one stays rejected until its words or quote change, so nobody can ask until they get a yes. Added after 6 unchanged lines passed one round and failed the next |
| Waste into value | `maker/log.jsonl` keeps every failure, to group and fix the biggest kind |
| Once for everyone | AI runs once a day, not once per player |

**Skipped, with the reason**

| Technique | Why not |
|---|---|
| Asking the same question in other words | The blind player already looks for a second meaning. Try it if a confusing question gets through. |
| Two checkers that must agree | Doubles the work, and one checker already missed nothing on the key. Two Claudes can also be wrong together. |
| An AI that rewrites its own instructions | Too few failures so far. It would learn 58 lines by heart. |
| Trust an unknown when many people agree | Needs players. |
| Repeat runs and a luck test | Later. Each checker has been scored once. |
| Breaking the live site on purpose | Nothing is live. |
| Patience limits, own past scores, screen effects, growth methods | They solve problems this tool doesn't have. |
| New services or tools | None needed. |

## 4. When things break
| What breaks | What happens |
|---|---|
| A feed or page is down | 3 tries, then it's reported and skipped. |
| A page says "not found" but claims to be fine | Refused. |
| An AI skips a line or sends a broken reply | That line fails, or the step stops. |
| The checker falls for a trap | Its reply is thrown away. New packet, fresh checker. |
| A topic has no good question | No day is made. Players get the backup day. |
| A page tells the AI to do something | Page text is data. The checker has no reason to act, and Parth still reads the day. |
| A bad day is published | Delete that one file and the game uses the backup day. |

## 5. Trade-offs
| Choice | What we gain | What we give up |
|---|---|---|
| Runs in the Claude app | Free, no key to leak | Someone has to start it each day |
| Files, not a database | Easy to read and undo | No search across days |
| Official sites only | Strong proof | Fewer fun stories, and governments praise themselves |
| Drop when unsure | Fewer wrong facts | Some good lines are lost |
| Claude checks Claude | Free and quick | Both can share a mistake |
| The checker is only asked not to open `key.json` | No extra setup | A rule in a prompt, not in code. A nightly run must keep the key where the checker can't reach it |

**Freshness (starting guesses):** news and prices 7 days, laws 90 days, history and science no limit.

## 6. Look at again when
- 3 real days have gone well: then think about a nightly run, which needs a key and a cost limit.
- The answer key has 30 or more new real mistakes: score again, several times, with a second company's model beside Claude.
- Friends report a wrong fact: it goes in the answer key first, then gets fixed.
- `work/` or `public/days` gets slow to read: only then think about a database.
