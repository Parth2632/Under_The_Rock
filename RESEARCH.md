# Research

**Question, date and size:** Quick, 25 December 2026. How do others judge typed answers, and what breaks when a phone keyboard opens?

**Answer:** Ask the player when a spelling is unclear, and never guess. Don't trust the phone's reported screen offset after the keyboard closes.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| A misspelling that is also another real word isn't accepted quietly | C | [NAQT Buzzword judging rules](https://naqt.com/buzzword/judging.jsp), read 25 Dec 2026 | none given | Their questions are quiz bowl, not news | Used: the game asks "Did you mean…?" |
| Ignore `visualViewport.offsetTop` once the keyboard is closed | C | [Apple forum](https://developer.apple.com/forums/thread/800125), [WebKit bug 300523](https://bugs.webkit.org/show_bug.cgi?id=300523) | none given | Bug reports, not tested by us on an iPhone | Used |

**Strongest evidence against us:** none looked for at this size. The main risk is still our own: people may type true answers that aren't on the list. The friends test measures that.

**Our own test**
- Baseline: with the look-alike list emptied, the judge quietly turned hundreds of real English words into answers (280 in the first day file alone, such as "shift" into "shirt").
- Result: 0, checking every common English word of 4 letters or more against all 14 questions. 25 December 2026.
- Limit: this covers English words only. Hindi words typed in English letters aren't covered.

**Reading log:** the three pages above were read as search summaries, not in full. Question sources were opened, and `npm run check-quotes` finds every quoted line on its page.

**Could not open:** Lord's cricket Laws, BCCI's copy, Know India. So there is no cricket question.

**Later:** the same look-alike check for Hinglish words.

---

**Question, date and size:** Normal, 25 December 2026. The screens felt bland. What makes a short game feel alive without slowing it down, and what suits a paper cave?

**Answer:** fill the scene, give each question its own identity, and keep the big effects for right answers.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Effects tied to success, and curiosity about what comes next | B | [Kao and others, CHI 2024](https://publikationen.bibliothek.kit.edu/1000171104/152952099) | 1,699 players; curiosity was the only predictor of play time; louder feedback lowered it | One action game, not a quiz | Used: paintings light up only when cracked |
| Rich scenery you can't interact with | C | [Lushness in Game Design, KIT](https://publikationen.bibliothek.kit.edu/1000180225/158028424) | 31 players; looks and attractiveness went up | Small study; no other part of the experience changed | Used: mural, torchlight |
| Matchbox labels: colour, picture and pattern in a tiny space | D | [It's Nice That](https://www.itsnicethat.com/features/the-view-from-mumbai-matchbook-graphic-design-130426) | none | Inspiration, not proof. Nothing was copied | Used: topic cards |

**Strongest evidence against us:** the same 1,699-player study found that more feedback made things worse, so tapping the wall gives only a little dust.

**Our own test:** none yet. Do Parth and friends still like it after several days? If the paintings distract from reading, make them fainter.

**Reading log:** abstracts and some passages of both papers, and parts of the matchbox articles. Not read in full. Search summaries only for the rest. No social sites were opened.

**Later:** sound for the crack, off by default.

---

**Question, date and size:** Quick, 25 December 2026. Can AI help make the daily questions, and how do we know when it's wrong?

**Answer:** let AI draft, let code check what code can, and test the AI checker every time with lines whose answer we already know.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| AI writes fresh questions from news | C | [OKBench](https://arxiv.org/pdf/2511.08598), search summary only | about 92% of 200 questions judged correct | The rest were wrong, so a check is needed | Used, with checks |
| Hide known items among unknown ones | A for our use | Known technique (reCAPTCHA, planted faults). Tested here | see below | Planted lies are easier than real mistakes | Used: the main mechanic |
| Free Gemini key for nightly runs | C | [limits, from a blog](https://www.aifreeapi.com/en/posts/gemini-api-rate-limits-per-tier) | about 20 requests a day | Not checked on Google's page | Rejected for now: no nightly runs |
| AI as the joke writer | C | arXiv 2511.09133, search summary only | low to middle human level | AI judges agree weakly with people | Parth picks the jokes |

**Our own test**
- On 58 lines from our own corrections, no checker accepted a lie. They differed on lines that say a bit more than their quote. Scores are in `PROJECT.md`.
- Trial on 27 December, round 1: the code gate dropped 3 of 12 drafts for numbers their quotes didn't show. The blind player found that one question had two right answers (Mercury as well as Venus) and that we accepted a wrong one (Finance Bill for Money Bill). One planted lie turned out to be still true, which was our bug and is now fixed.
- Round 2: all 14 traps caught, 8 of 10 drafts passed.
- Round 3: all 14 traps caught, but 6 unchanged lines that passed round 2 were now rejected. The checker isn't consistent, so passed lines are no longer asked again, and rejected ones must change first.
- Round 4, changed lines only: 25 items instead of 86, all 14 traps caught, 10 of 10 passed.

**Strongest evidence against us:** Claude checks Claude, one run per score, and Claude wrote the answer key.

**Later:** repeat runs, and a second company's model as the checker.

---

**Question, date and size:** Normal, 25 December 2026. What makes game sound satisfying without becoming tiring, and what breaks on phones?

**Answer:** sound the right answers most, let the pitch climb with progress, keep everything in one key, never play an exact repeat, and keep the music wordless and quiet.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Each hit plays the next note of a scale that fits the music | C | [Peggle Blast, peg hits](https://www.audiogang.org/?p=3095), read in full | 5 recordings gave all the normal peg notes | The makers' own account. No player test | Used: the main mechanic. Ours keeps the tune across all 7 questions |
| Medium feedback beats none and too much | B | Kao's role-playing game study, seen only as cited in [Hicks et al. 2024](https://doi.org/10.1145/3677084) | none and extreme both hurt play time | Not opened itself. Mostly visual | Used: big sound only for a crack |
| Vary repeated sounds, and save rich ones for rare moments | C | [Hicks et al. 2024](https://doi.org/10.1145/3677084), read in part | 12 professional sound designers interviewed | Opinions, not a test | Used: every thud differs a little |
| Loops of different lengths, so music doesn't repeat | C | [Tero Parviainen on Brian Eno](https://teropa.info/blog/2016/07/28/javascript-systems-music), read in part | 7 loops of 17 to 22 seconds | Shows how, not whether players like it | Used, with our own notes and lengths |
| No words in the music | B | [Vasilev et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6139986), read in part | 65 studies; music slightly hurt reading (g about -0.19), and wordless music was close to 0 | Not games | Used |
| Always give a way to turn sound off | A | [WCAG 1.4.2](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html), read in full | needed for any automatic sound over 3 seconds | It prefers sound that the user starts | Used: one button, always visible |

**Strongest evidence against us:** a survey said over 91% of mobile players keep game sound off. Its page is gone, and an older figure says 73% had their volume up, so neither is solid. The game must work fully without sound, and does.

**Our own test:** a whole game's sound was recorded in a real browser. All 7 notes were within 5 cents of true, and nothing distorted (highest peak 0.84 of 1). It also showed that the music's echo ignored the volume, which is fixed and has a test. **Not tested:** whether people like it. Nobody has heard it yet.

**Reading log:** full: Peggle Blast (two articles), Chrome's sound rules, MDN, WCAG, WebKit bug 237322. In part: Hicks, Parviainen, Souza and Barbosa 2023, Vasilev. Abstract only: Worrall's 2025 thesis on repetition in game music. Could not open: "That Sound's Juicy", the TapResearch survey, Audiokinetic's site.

**Later:** a small vibration on Android for the crack.

---

**Question, date and size:** Normal, 25 December 2026. What does psychology say makes people finish, enjoy and return to a short daily game, and how much of that can sound do?

**Answer:** visible progress makes people want to go on, and sound effects make play more pleasant. No good proof says sound brings people back. A streak can, but losing it hurts, so count days played instead of days in a row.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Show that the player is getting closer | B | [Dixon and others, Scientific Reports 2024](https://doi.org/10.1038/s41598-024-74450-0), key sections read | 66 players of Wordle: getting closer felt better and more motivating than being blocked | How they felt in a lab, not whether they came back | Used: cracks, and one more note each time |
| People tend to go back to a task that was interrupted | B | [Ghibellini and Meier 2025](https://doi.org/10.1057/s41599-025-05000-w), abstract only | A review of many studies found a general tendency to resume | About tasks, not tunes. The page was down | Used with care: the unfinished tune is our own guess |
| "Unfinished things stick in your memory" (Zeigarnik) | Rejected | Same review | No memory advantage found | | Don't claim it anywhere |
| Sound effects make play more pleasant | B | [Heikkilä and others, PLoS ONE, October 2026](https://doi.org/10.1371/journal.pone.0361519), key sections read | Effects g = 0.46. Any sound against silence g = 0.48. Music on top of effects was uncertain | 6 small lab studies. The effects result is exploratory | Used: effects matter more than music |
| Pleasant music mixes the expected with small surprises | B | [Gold and others 2023](https://doi.org/10.3389/fnins.2023.1209398), key sections read. Cheung and others 2019, summary only | Same pattern in both studies | Listening to music, not playing a game | Used: fixed notes, changing order |
| Don't punish a missed day | B | [Silverman and Barasch 2023](https://doi.org/10.1093/jcr/ucac029), abstract only | 7 studies: people did less after seeing a broken streak | Mostly not games | Used: we count days played, and never reset to 0 |
| Keep the daily minimum small | C | [Duolingo 2020](https://blog.duolingo.com/improving-the-streak), read in part | 3.3% more people still active after 14 days (relative) | The company's own claim | Used: seven questions, no daily target |
| Happy sounds for a loss | Rejected | Dixon's slot machine studies, search summary only | Players remembered more wins than they had when sound was on | Gambling | Never use: it misleads players |

**Strongest evidence against us:** [Andersen and others 2011](https://grail.cs.washington.edu/projects/game-abtesting/chi2011/chi2011.pdf), read in full. In two casual puzzle games, about 3,900 to 5,000 players per test, music and effects made no significant difference to play time or return. Some may have had sound off. Extra coins to collect made people play **less**: in one game they played about 50% longer without them. So no coins, badges or extra goals.

**A gap this showed in our game, now fixed:** one missed question meant the tune could never finish that day, which is closer to being blocked than to getting closer. Those days now get a short, soft ending. Whether players like it isn't tested.

**Our own test:** none yet. To try: a few friends play one day with sound and one without, in mixed order, and say which they'd rather play again. That finds annoyance, not proof about returning.

**Could not open or find:** Nature's page for Ghibellini (error), the endowed progress paper, and a 2025 goal gradient study. No study found on whether an unfinished tune makes players continue.

---

**Question, date and size:** Normal, 26 December 2026. What are the real security risks of a public game with Google sign-in and a small server, and which protections have proof?

**Answer:** stop bad scripts, keep the login where scripts can't read it, and check every call on the server. Putting the game and server on one address makes the second part possible.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Login in an HttpOnly cookie, not browser storage | B | [OWASP HTML5 guide](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html) and [session guide](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), 26 December 2026, read in part | At least 64 bits of randomness, hash the saved copy | Expert advice, not an experiment | Used in the design, not built |
| Content policy that allows only our own scripts | A, tested here | [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP), read in part, and our own test below | 3 of 3 injected scripts blocked | One browser. In a page tag it can't stop framing | Used now |
| Check who owns the data on every call | B | [OWASP API Top 10, 2023](https://api-security.owasp.org/editions/2023/en/0x11-t10), read | Ranked first of ten | A ranking, not a measurement for our game | Used in the design, not built |

**Strongest evidence against us:** [RFC 10017](https://datatracker.ietf.org/doc/html/rfc10017), August 2026, read in part. A bad script in the page can act as the player even when the cookie is safe. So the cookie limits the damage and doesn't end it.

**Also used:** Google's pages on checking login tokens (use `sub`, not the email), Cloud Run accounts, and [Firebase Hosting](https://firebase.google.com/docs/hosting/cloud-run), which passes only a cookie named `__session`. GitHub's guide on fixing actions to an exact commit.

**Our own test:** on the built game, 26 December 2026. An inline script, a script hidden in a broken image, a script from another site and sending data to another site were all blocked. Two whole days still played with 0 errors. Not tested on a phone or in Safari.

**Could not open or find:** whether sign-in works inside Instagram's browser, and Google's full consent-screen rules. Several pages were read only in part.

---

**Question, date and size:** Quick, 26 December 2026. How do Alphabit, Wonderhop, Krillion and similar daily games punish a skip?

**Answer:** no page we found gives a rule for skipping. So the 30 seconds are our own choice, not a copy.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| An unanswered question is worth 0, with nothing taken away for a wrong one | C | Articles and a forum thread about Krillion, read 26 December 2026 | 25 seconds for each of 7 prompts | Other people's descriptions. Its own site showed only a menu | 0 points for a skip, which we already had |
| Time as the cost | D, our idea | None | +30 seconds | Not tested with players | Used now |

**Strongest evidence against us:** none found, because little was found. A time cost only matters to players who care about their time.

**Our own test:** none yet. To see: does Parth skip less, or only find it annoying?

**Could not open or find:** anything on Alphabit, and Wonderhop's own rules.

---

**Question, date and size:** Normal, 26 December 2026. How do Krillion and Wonderhop handle time, wrong answers and points, and does background music help a quiz?

**Answer:** both use a short timer for each question and pay more for rarer answers. We take the idea, not their names, looks or numbers. Nothing solid says music helps.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| A timer for each question | C | Beebom's article on Krillion, and [Wonderhop's own rules](https://wonderhop.io/how-to-play/en), read 26 December 2026 | 25 seconds in Krillion, 30 in Wonderhop | What two games do, not proof that it's better | Used, 30 seconds |
| Rarer answers earn more | C | The same two pages | Up to 100 for a question in Wonderhop | Wonderhop also uses estimated shares | Used, with three categories of our own |
| Faster music to lift players | C | DFKI study of an endless runner, read in part | 32 players, no significant effect of tempo on score or experience | A running game, not a quiz | Not used. A sample waits for Parth |

**Strongest evidence against us:** both games let you type again while time is left. We allow one answer, because Parth asked for it. A forgotten right answer therefore costs more here than there.

**Our own test:** none with players yet. To see: how many typed answers are "Not on our list" and were right.

**Could not open or find:** any study of music in a quiz game.

---

**Question, date and size:** Quick, 27 December 2026, one finished search plus the notes above. Why was the game no fun for a daily Wonderhop player, and what should change?

**Answer:** stop testing news knowledge. The news starts the question, everyday life answers it, and the real story comes after. Allow several tries within 30 seconds.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Everyday questions that need no news knowledge | C | Our first outside player, 26 December 2026: boring, and it expects you to know already | 1 player | One person, who is Parth's brother | Test with 7 questions in chat first |
| Several tries until the time ends | C | Krillion and Wonderhop, table above | 25 and 30 seconds | What two games do, not proof it's better | Test together with the first |
| Aim for popular or rare answers | C | [Page about Wonderhop](https://cornfordandcross.com/art/interactive-content-ideas/show-hn-wonderhop-a-daily-game-guess-what-most-people-say-or-what-none-do/), search summary only | Up to 100 a question | Second-hand | Keep our rare answers, copy no modes |

**Strongest evidence against us:** everyday answers are opinions, so a news page can't prove them. It also moves us closer to Wonderhop; the news story must stay the difference.

**Our own test:** baseline: "boring, not fun". Next: Parth's brother plays 7 new questions read aloud. Build only if he answers at least 5 and asks for more. Otherwise drop the idea.

**Could not open or find:** a study on quiz difficulty and fun (the search was cut off).

---

**Question, date and size:** Normal, 28 December 2026. How do Wonderhop, Krillion and Alpha-Bit ask and score, and how do we stop refusing right answers said in other words?

**Answer:** bare "Name something" prompts nobody needs to study for, free wrong tries until the time ends, and more points for rarer answers. Collect other wordings before the day opens, never while people play.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Wrong answers are refused, and you type again | B | [Wonderhop rules](https://wonderhop.io/how-to-play/en) | 7 questions, 30 seconds, up to 100 each | One game's own page | Used |
| Bare prompts about ordinary things | C | [Krillion prompts, 27 December 2026](https://www.sportskeeda.com/mobile-games/news-today-s-krillion-answers-prompts-december-27-2026) | "Name something that is flat and round" | News pages about the game | Used, with our own prompts |
| Wrong guesses are free | C | [Alpha-Bit rules](https://www.alldle.net/game/alpha-bit) | A timeout costs one of three hearts | Second-hand | Used, without hearts |
| Curiosity, not feeling skilled, goes with enjoyment | B | Kao, Ballou and Gerling | 1,699 players | One game, not a quiz | Used: the story comes after |
| Keep a right answer and dig for a rarer one | D | Our own idea | None | Nobody has tested it | Used, ask the first players |
| Rewordings and made-up players before the day opens | D | Our own idea, from tests that reword a question | See below | AI players aren't real people | Used |

**Strongest evidence against us:** everyday answers are opinions, so some fair answer will always be missing. It also brings us closer to the games above. The sourced story stays the difference.

**UI libraries:** React Bits, Anime.js and Apache ECharts were looked at. None used: the game already has its own motion, and ECharts is big. Watermelon UI and Coconut UI were not looked up.

---

**Question, date and size:** Normal, 28 December 2026. Players read only the general question and skip the news line above it. How can the question stay easy for anyone and still need the news?

**Answer:** make the news part of the question. The story sets a scene in one line, and the question points into it with words like "it", "there" or "theirs". Anyone can answer by imagining, but nobody can answer without reading the news.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Put the content inside the task, because players ignore what the task doesn't need | B | [Cutting and Iacovides, 2022](https://eprints.whiterose.ac.uk/189921/1/LearningByDoingCuttingAndIacovides090822.pdf), main parts read | 210 adults: 18.2 of 30 pictures recognised when the game needed them, 15.8 when it didn't (d = 0.74) | A Pacman game with small pictures, not news. Tested straight after 5 minutes | Used |
| Specific prompts give more ideas than vague ones, but too much detail is hard to read | C | Jackbox writers, [2016](https://www.jackboxgames.com/how-to-write-a-good-quiplash-prompt), a summary read | None | Advice from the makers of a party game | Used |
| Guess first, then show the real answer | B | [Meta-analysis of prequestions, 2024](https://doi.org/10.3758/s13423-023-02353-8), search summary only | g = 0.54 for the thing guessed about, little for anything else | School-style learning | Used: the real story comes right after |

**Strongest evidence against us:** the first study used pictures, not news. An older result that this also makes people play much longer did not hold in later work, so this may fix attention without adding fun. More to read could also make 30 seconds feel short.

**Our own test:** an AI saw only the question, without the news, and said if anything was missing. Questions that need the news: 0 of 7 in the 28 December set, 1 of 7 in the first rewrite, 4 of 7 in the new style. After fixing the other three: 7, 7 and 6 of 7 in three runs. Those three were reworded after seeing the result, so the last score is flattering. The final wordings: 14 of 14 (7 for 28 December, 7 backup), one run each, again after rewording two that failed. This shows the news is needed, not that people enjoy it.

**Also found:** on phones our own design hid the news line as soon as the player typed. Fixed: it stays, and all 7 questions fit on a 360 x 330 screen, which is a small phone with its keyboard open.

**Could not open or find:** Brod and Breitwieser 2019 and Brod 2022 on guessing and curiosity (blocked or down). KUOW and Scientific American news games (no game on the page). No study on news lines above quiz questions.

**Moments between questions, 28 December 2026.** Played one question of Wonderhop as a guest. After an answer the sign leaves, the balloon rises while the height counts up, then the sign drops back with the result, about 5 seconds in all. Seven boxes at the top fill with the colour of each result. Krillion's own screens were not opened, and a search found nothing that describes them. Taken: the idea that the world moves after each answer, and progress marks that show how good each answer was. Ours is a walk through the cracked wall into the next room (about half a second, because it is seen six times a day), the score counting up, and stones coloured by how rare the answer was. Nothing was copied from their art, words or code.

---

**Question, date and size:** Quick, 28 December 2026, 2 searches, results read as summaries only. How do we keep the news in a question without a vague "it"? Parth read "Name something that would float away from it" and asked "away from what?".

**Answer:** name the thing in the question, and put the news twist inside it: "Name something that would float away at a birthday party in space." This replaces the "it" and "there" part of the answer above.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Make it clear early what is being asked | C | [Colorado quizbowl guide](https://coloradoqb.org/info/pyramidal/) | None | Rules for school quizzes with one right answer | Used |
| The most direct wording possible, no clever grammar | C | [University of Washington quizbowl guide](https://students.washington.edu/quizbowl/how-to-write-questions/part1.html) | None | Same | Used |

**Strongest evidence against us:** a question that is clear alone can be answered without reading the news line. The news is now in the question itself, so some of it is read anyway, but less than before.

**Our own test:** an AI saw only the question and picked "good", "unclear" or "general". 14 of 14 were good in one run. On a second run one came back "general", so two were reworded, and then all 7 of 28 December were good. This is one AI, not players. The old test counted a question as good when something was missing from it, so it rewarded exactly the fault Parth found.

---

**Question, date and size:** Normal, 28 December 2026. Which pull do games like Wonderhop, Krillion and Wordle use, what has proof, and what does Under the Rock lack?

**Answer:** almost knowing, a friend's score on the same questions, and wanting to see what comes next. We had the first inside a question ("is close!"), but nothing after the day ended, and sharing sent text without a link.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| People are most curious when they almost know | B | [Metcalfe and others, 2023](https://par.nsf.gov/servlets/purl/10486440), search summary only, the page did not open. [Chen and others, 2025](https://doi.org/10.1080/09658211.2025.2471972), opening pages read | Curiosity rose after a wrong guess. In Chen, 60 trivia questions: guessing first made people more curious to see the answer | Trivia in a lab, not coming back tomorrow | Already used: guess first, then the board and story |
| Almost winning makes people want to go on | C | [Candy Crush study, Larche and others, 2016](https://link.springer.com/article/10.1007/s10899-016-9633-7), search summary only | 60 players: near misses gave the strongest urge to continue, and were the most frustrating | The authors warn it can keep people playing longer than they meant to | Used once a day, only when true |
| Dare a friend with the same questions | C | [Baldwin on Wordle, 2022](https://news.ufl.edu/2022/01/why-we-wordle/), read in full. [Krillion](https://en.wikipedia.org/wiki/Krillion), read in full | None | Expert opinion and press reports | Used: the link carries a score and a day |
| Curiosity about what comes next | B | Kao and others, 2024 (see above) | 1,699 players: curiosity was the only predictor of play time | One action game | Used: the next room is named after each answer |

**Strongest evidence against us:** the [University of Alberta](https://www.ualberta.ca/en/science/news/2019/september/gambling-behaviour-near-misses.html) could not repeat the near-miss effect with slot machines (press release read, not the paper). None of these studies shows that people come back to a daily quiz.

**Rejected on purpose:** near misses that aren't real, random prizes, coins, guilt about a lost streak, hurry-up messages, and a public ranking (low ranks can put people off, and scores can be faked here).

**Our own test:** none with people yet. To try: give five friends the link and count how many send it on without being asked.

**Could not open:** the two Metcalfe pages, PubMed, a 2026 review of leaderboards, and a 2019 paper on curiosity.

---

**Question, date and size:** Normal, 28 December 2026. Which visual techniques suit a paper cave and don't lag?

| Technique | Grade | Source | Limits | Status |
|---|---|---|---|---|
| Build the look from real paper: soft shadows, cut edges, creases | C | [Tearaway's makers](https://gamesbeat.com/how-the-creators-of-tearaway-tapped-their-creativity-to-make-a-video-game-world-built-from-paper-interview), search summary only | Not a study | For Parth to pick |
| Tiny stop on a hit, matching sound and camera | B | [Lin and others, 2022](https://arxiv.org/abs/2208.06155), abstract only | From reviews of action games | For Parth to pick |
| Move paper 12 times a second, like stop motion | C | [Creative Bloq on Spider-Verse](https://creativebloq.com/features/how-into-the-spider-verse-got-its-mind-blowing-look), search summary only | A film, not a game | For Parth to pick |
| One travelling object between screens | C | [Chrome's guide](https://developer.chrome.com/docs/web-platform/view-transitions/same-document), read in part | The page freezes for a moment, and one at a time | For Parth to pick |
| Light folds with a small library | C | [normalmap.js](https://github.com/jwagner/normalmap.js), README read, MIT | It calls itself experimental | Not needed: our own test does it without |
| Live SVG texture filters | Rejected | [GreenSock forum](https://greensock.com/forums/topic/33075-gsap-and-feturbulence-mobile-performance/), search summary only | Reported slow on iPhones | Draw the texture once |

**Our own speed test:** Edge, 390 x 844, processor slowed 4 times, Intel UHD graphics, 2.5 seconds each. All ran at 60 frames a second. Work on the main thread: empty wall 4%, lighting each fold on every frame 21%, the same 12 times a second 6%, a sliding soft light 9%, four paper sheets with shadows 14%, 40 dust specks 6%, a live texture filter 17%. Only the processor was slowed, not the graphics chip, so a cheap phone can still be worse.

**A lag bug found on the way:** after a pinball or meteor throw, the word's tail never ended, so the cave kept drawing with nothing moving. With the processor slowed 4 times, idle work was 81 to 90% in three of seven rooms and is now 1 to 2%. A right answer went from 35 to 56 frames a second, and the walk to the next room from 24 to 54. One run each.

**After building light, shadows and stop motion:** same slowed computer, phone size, one run each. Right answer 56 to 57 frames a second, next room 54 to 58, waiting unchanged at 60. Work during the throw went from 68% to 81% of the time, and during the walk from 96% to 111%. Laptop size: 55 and 60 frames a second. Not tested on a real phone.

---

**Question, date and size:** Normal, 28 December 2026. Which background music suits this game, and how do hit mobile games do sound effects?

**Answer:** calm music that players can turn off. For effects: a different sound for each result, bigger for better results, in the music's key, with the main reward sound always the same.

| Technique | Grade | Source | Main number | Limits | Status |
|---|---|---|---|---|---|
| Calm music, not fast | B | [Rogers and others, 2019](https://doi.org/10.1145/3311350.3347158), results read | 60 players. 80 beats a minute gave more immersion than 120; calm music gave better scores than exciting music | A running game, not a word game | Used: 88 beats a minute |
| Let players turn music off | B | [Schubhan and others, 2024](https://doi.org/10.1145/3677086), results read | 31 players of Tetris. Liked music raised enjoyment, disliked music lowered immersion, scores did not change | Players chose the songs | Used: a music button |
| Avoid harsh, very low, dense and unexpected sounds | C | [Scientific American, 2025](https://www.scientificamerican.com/article/how-composers-make-horror-movie-music-sound-terrifying/), summary read | none given | About horror films | Used, as a list of things to leave out |
| A different sound for each result, and a triumphant one for special results | C | [King's Candy Crush patent](https://patents.google.com/patent/US9592441B2/en), summary read | none | A description, not a test. We use the general idea only | Used, with our own sounds |
| Effects in the same key as the music | C | [A Sound Effect, 2018](https://asoundeffect.com/game-audio-immersion/), summary read | 19 players; the 10 with out-of-tune sounds stopped a minute or two earlier | The author calls it informal | Used |
| Keep the sound players should recognise the same | C | Same article | none | Opinion | Used for a kept answer |
| Notes that climb with each find | C | Peggle Blast, above | none | We found no proof that Candy Crush or Subway Surfers do this | Used |

**Strongest evidence against us:** the 2011 study above found that sound made no clear difference to how long people played. Azur Games reports 3 to 15% more income after new sound, but gives no sample sizes and sells games.

**Why music may not start:** browsers wait for a tap, and iPhones on silent mute web music ([WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322), summary read). We respect the silent switch.

**Our own test:** in a real browser the sound level was 0 before the first tap, above 0 after Start, and 0 with music off. Each part of the tune is drawn in under 0.3 seconds. **Not tested:** iPhones, and whether anyone likes it.

**Could not open or find:** any maker's account of Subway Surfers' coin sound, or how King tests effects for tiredness.

---

# Research: big older news, and one topic over several days

Question, date and size: should the daily quiz also use the biggest news of the month or year, and spread one big topic over days? 28 December 2026, quick.

Answer: yes to both, in small amounts, and never two questions on one topic in a day. Built on 28 December 2026 (decision 80 in `PROJECT.md`), not yet used in a real day.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Always cover the week's big stories, fill the rest with odd ones, don't hammer one story | C | [Interview with The Conversation's quizmaster](https://rjionline.org/news/crafting-an-engaging-news-quiz-help-people-feel-that-there-is-a-human-heart-beating-behind-the-in-depth-news/), 5 December 2023, read in full | none | One person's experience, a weekly quiz | Proposed |
| Leave days between questions on one subject | B for memory, D for our case | [Cepeda and others, 2009](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/Cepedaetal2009.pdf), only a search summary read | Best gap raised recall by up to 150% in lab studies | People studied the same facts again. We would ask about new ones | Proposed, as a gap only |
| Too much of one subject puts people off | C | [Reuters Institute article](https://reutersinstitute.politics.ox.ac.uk/news/people-are-turning-away-news-heres-why-it-may-be-happening), 21 February 2025, read in full | It gives no number for this reason | Mostly about political news | Supports a limit |

Strongest evidence against us: the memory studies are about repeating the same facts, not new angles, so they don't prove that players will like a topic coming back.

Our own test: none yet.

Could not open or find: the 2006 review by Cepeda (cookie page), and how the New York Times, Slate or BBC pick their quiz stories.

---

# Research: accepting every fair answer with free AI limits

Question, date and size: how do similar games accept open answers, and how do we do it with 20 good requests a day? 28 December 2026, quick.

Answer: prepare a long list before the day, let a second AI judge it, and keep live AI as a small backup.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| List first, AI judge only for the rest, with a reason | C | [Wonderhop's developers on Lemmy](https://lemmy.world/comment/27020562), search summary read | none | The makers' own words. Players still report refused answers | Used, with a cap |
| One prepared list for everybody, missing answers added later | C | [aiidelist on Krillion](https://aiidelist.com/blog/krillion-creator-kp-ai-technology.md) and [Beebom](https://beebom.com/puzzle/krillion/), search summaries read | none | Not from the maker's own site | Used as the main part |
| Several questions in one request | B | [Batch routing study](https://arxiv.org/pdf/2605.28268), search summary read | Small batches (under about 8 to 16) lost little. Larger ones dropped sharply | Other tasks and models | Used for 4 at a time, except where our own test said no |

Our own tests, 28 December 2026:
- Playing as 12 people with Gemini's spare: 39 different answers of 55 for one question alone, 22 to 35 of 48 when four shared a request.
- Judging 107 answers I labelled myself: Gemini's spare lost 0 of 58 fair ones and kept 2 of 49 bad ones. Groq's big model lost 9, its small one 15, and Qwen kept 11 bad ones. The instructions name a few of these answers, so the real result will be a little worse.
- Judging a player's answer live, 57 known ones: Qwen was right on 49 of the 50 it answered, Groq's small model on 45 of 51. The rest hit the limit per minute.
- 75 fair answers to three of that day's questions, written before seeing the lists: 13 refused before, 11 after the long list. Endless questions stay unfair whatever the list, so decision 81 matters more.

Could not find: an official page from either game that says how answers are judged.

# Research: a new format, order six things or find six answers

**Question, date and size:** Which format is fairer and more fun for daily news, and can free AI make it? 29 December 2026, normal size.

**Answer:** Use both, with taps and no typing. Every card is one dated, sourced event. Code sorts the cards by date. Not built yet, waits for Parth's yes.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Put items in order, right ones lock, few tries | C | [Rundle](https://marathonhandbook.com/games/rundle/), March 2026; [DailyRank](https://apps.apple.com/app/id6760725925) | Rundle: 5 items, 5 tries. DailyRank: 4.9 from only 9 ratings | Small games, no player numbers | Proposed |
| A board of hidden answers, points for each | C | [America Says](https://en.wikipedia.org/wiki/America_Says) (TV); Akal Ke Ghode, from Parth's screenshot | 7 answers, 30 seconds, 100 points each | Typed or spoken answers need a judge | Proposed with taps |
| Guess before you see the fact | B | [Brod and Breitwieser 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6803639/), summary only | More curiosity (d = 0.33), memory no different | Number facts, not news | Supports both rounds |
| Let code sort, never the AI | B | [arXiv 2511.14214](https://arxiv.org/html/2511.14214v2), 2025 preprint | GPT-4.1 sorted 5 events fully right in 45% of tries, 10 events in 10% | Models that reason longer did far better | Proposed |

**Strongest evidence against us:** Our first outside player disliked needing to know the news, and both rounds test news. Akal Ke Ghode uses survey answers, not facts. Our official feeds are thin: on 29 December just after midnight they gave mostly bank notices, UN stories and NASA, and the government list was empty.

**Our own test:** none yet. First test: can our sources give 18 good dated events for each of 3 days?

**Could not open or find:** Metafilter and Devpost pages (403), an Akal Ke Ghode event page (404), the full Brod paper, official Akal Ke Ghode rules, scoring of the New York Times Flashback quiz.

### Lesson from a quiz-show example Parth shared (29 Dec 2026)
One silly question at the top, six very short cards, and each event causes the next. No dates or words like "finally" and "again" on the cards, because they give the order away. We keep the method, write our own words, and use only true news.

## Story chains and the look (29 Dec 2026, Normal size)
Question: what makes six events one clear story, and what look and controls make it fun on a phone?
Answer: link events by cause, not only by time. Name people. Make the screen a place, not a list.

| Technique | Grade | Source | Main point | Limits | Status |
|---|---|---|---|---|---|
| "Without it" test: B follows A only if B would not have happened without A | B for memory, C for our game | [Fletcher and Bloom, 1988](https://www.cl.cam.ac.uk/teaching/1516/R216/Fletcher.pdf) | Causal links and time in memory explained 31% of recall in 8 short stories | Measures memory, not fun or puzzles | Used |
| Join every step with "so" or "but", never a bare "and then" | C | [Parker and Stone, via Funny How](https://funnyhow.substack.com/p/but-therefore-writing-advice-from) | Working writers' rule | One team's experience | Used, shown on the answer screen |
| Be specific, but not overloaded | C | [Jackbox writers](https://www.jackboxgames.com/how-to-write-a-good-quiplash-prompt) | Vague prompts are weak | Written for a different game | Used: real names on cards |

Strongest evidence against us: no study found on one-try daily ordering games. Strong links may also make a round too easy.
Our own test: Parth plays three looks and nine stories. Result: waiting.
Seen: Krillion's first screen. Search summary only: [NN/g on drag and drop](https://www.nngroup.com/articles/drag-drop/). Could not open: Wonderhop (address guessed), Microsoft's reordering article (403), a 2025 memory study (browser check). Akal Ke Ghode: nothing found by search, only Parth's screenshots.

### After Parth rejected all three looks (29 Dec 2026): one round of Krillion played
Seen first-hand: start screen and one answer. The app never changes page. One world stays on screen and the camera travels down through it. The answer you typed becomes an object that sinks. Labelled lines pass on the way. It ends on a named result with one button.
Used in our own way: the ground under an Indian street, our own creature with a rock on its head, and the player's six cards become the slabs it digs through. A right card is 10 m, a perfect order is 100 m, a day is 300 m. Signs in the ground are jokes, not facts.
Not copied: sea, shrimp, colours, font, words, code. Shared idea to credit: going deeper for a better score.
Result with Parth: loved the look (29 Dec 2026). It stays. Some statements were ambiguous, so see below.

## Clear statements that have one order (29 Dec 2026, Normal size)
Question: what makes a short event unclear when cards are shuffled, and how do we check that only one order is right?
Answer: every card must make sense alone. Name who and what on the card itself, say what the act was for, and add the cause where two cards could swap. Then let readers who don't know the answer hunt for gaps.

| Technique | Grade | Source | Main point | Limits | Status |
|---|---|---|---|---|---|
| Decide which event depends on which, and count every order that fits | C for our game | [Proof Blocks, 2022](https://arxiv.org/abs/2106.11032), abstract read | Teachers write down which line depends on which, so any fair order gets full marks | About maths proofs | Used the other way: if two orders fit, we reword the card |
| No unclear words, and one correct answer only | C | [Archivists' item checklist](https://www2.archivists.org/sites/all/files/ITEM%20WRITING%20CHECKLIST.doc), [College Board](https://apcentral.collegeboard.org/series/ap-latin-tutorial/3-dos-donts-item-writing), search summary only | Standard rules for exam writers | Not about ordering games | Used |
| A tiny stop on a good hit | C | [Lin and others, 2022](https://arxiv.org/abs/2208.06155), abstract read | Hit stop, matching sound and camera may shape how a hit feels | Action games | Used: 55 ms on a right card. Not tested alone |

Our own test: the same AI reader (gpt-oss-120b on Groq), shuffled cards, told to act like a 16-year-old who knows nothing.
- Old cards: 4 of 9 stories in the right order, 7 unclear points, 7 pairs that could swap.
- New cards: 9 of 9, 1 unclear point, 0 pairs that could swap. One run each.
- A lighter reader (gemini-3.1-flash-lite) went from 4 of 9 to 7 or 8 of 9, but kept asking about as many questions (12 before, 10 to 12 after), mostly curiosity such as "which court?".
Strongest evidence against us: AI readers are not people and may know these stories. Clearer cards may also be easier. Only Parth and friends can tell.
Not found: any study or guide on ordering questions, or complaints about unclear ordering games.

## Clear cards, but an order that is not obvious (29 Dec 2026)

Question (Normal size): why did some stories feel like "Mr Obvious", and what makes a small mascot likeable?

Answer: people already hold a "usual order" for everyday things (film, second film, dating, wedding), so a story that follows it needs no thinking. Pick stories where the next step breaks the usual order, keep every card clear, and make sure the answer makes sense once seen.

| Technique | Grade | Source | Main point | Limits | Status |
|---|---|---|---|---|---|
| Avoid stories that follow a usual-life order | C | Bower, Black & Turner 1979, "Scripts in memory for text" | People recall scrambled everyday steps in their familiar order, and remember the odd steps better | Read as a search summary only. About memory, not games | Used |
| Hard before, sensible after | C | LessWrong, "How to write a good quiz" (opened) | A reveal can please even after a wrong answer if it makes sense in hindsight | One writer's experience | Used |
| One clear outline, one or two things that stick out, gaps in the shape | C | Unity, "How to design a recognizable character" (opened) | Rock hat and pickaxe are the two big features; dark outline added | Company blog | Used |

Strongest evidence against us: nothing found measures enjoyment of guessing an order. Fun still needs real players.

Our own test: the same Groq reader, who knows nothing, put the old cards in the perfect order 9 times out of 9. New cards: 3 of the 6 stories it answered, 2 unclear cards, 2 swappable pairs (then reworded). The other 3 stories and the rewording are not tested yet: our daily Groq cap was reached.

Could not open: The Print, NDTV-type pages with a 403, the moddb pixel art guide. Nothing solid found on big eyes making a mascot cuter.

## Hammer swing and pixel text (29 December 2026, normal size)
Question: what makes a pixel-art hammer swing look heavy and clean, and how should pixel text be drawn and moved?
Answer: draw a few separate poses with uneven timing, freeze on the hit, never turn one picture smoothly, and keep text on its own dots.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Six poses, long lift, fast swing, long hold after the hit | C | SLYNYRD Pixelblog 56, 2025 | Hammer 250, 50, 50, 50, 300, 100 ms | One artist, top-down characters, ours is from the side | Used, faster: 160 (260 the first time), 40, 40, hold 100 to 120, then 50 ms |
| Short freeze on the hit | C | SmashWiki, Hitlag | 8 to 15 frames for the same hit across games | Fighting games, no controlled study found | Used: the card and flying bits stop too |
| Text on whole multiples of the font's own size, short pop | C for text, D for the pop | MDN crisp pixel art; a Getly post selling a font, code not run by its author | Pop about 80 ms | Jersey 15 has 27 dots to a line, so exact sizes are far apart on ordinary laptops | Used for big text; small text only where the screen is sharp enough |

Strongest evidence against us: SLYNYRD's 2018 post warns that a long lift feels like lag, so ours is shorter than the example.
Our own test: 60 frames a second at 1366x700, nine stories with no cut text at 360x640. Whether it feels better: not measured, Parth decides.
Could not open: Stardew Valley wiki (refused). Found nothing solid on Celeste, Dead Cells, SteamWorld Dig or Terraria timings.

## Hard but fair ordering questions, and fresher stories (29 December 2026, normal size)
Question: what makes an ordering question hard but fair, and which fresh funny stories fit it?
Answer: give the player a tempting wrong order and one clue on the cards that settles it. After losing, they should see what they missed.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| A clue must settle the order; no guessing between two equal choices | C | [enclose.horse, How We Design Daily Puzzles](https://enclose.horse/blog/how-we-design-daily-puzzles), March 2026, read by a tool | About 15,000 daily players | One maker, a maze-like puzzle | Used: the month of searching in the lost dog story |
| Judge difficulty by scores | C | Same post | Too easy if 80% get it perfect, too hard if only 2% come close | A rule of thumb | Later, needs real players |
| Curiosity is highest when people half-know the answer | C | Trivia studies, search summary only | None used | Memory studies, not games | Used: familiar names such as KBC |

Strongest evidence against us: still no study of ordering games. More time (90 seconds) also makes a round easier.
Our own test: not done. The Groq reader had no requests left for the day. Run it on 30 December.
New stories: Saif Ali Khan and the KBC ghee, and the lost dog Gorda. The ghee company's reply is placed after the Kapil show from the order in one article, which gives no date.
Rejected: a stolen ladder in Kerala (reports disagree on the police case, and the letter shows distress), a buffalo DNA test in Bihar (no result reported), a man's blender protest in Mexico (no ending).
Later: Pinky the toy otter at Bismarck Airport, December 2026 (AP), if the order of two steps can be settled.
Could not open: Know Your Meme, San Antonio Current, Tribuna de Mexico and Marketing Mind (403).

Added later on 29 December 2026: two current stories. The India Influencer Awards (2 December; Storyboard18, MediaNews4U and BuzzInContent, read by a tool; the 1,000 passes are the chairman's own number) and Pranav Venkatesh's World Rapid title (28 December; The Hindu read, Chess.com and ChessBase India read by a tool). Out: the pea plant and the pigeon.
Parth's brother still found the rounds hard to solve, so each story now has one Knock: it shows which cards are right and locks them. A perfect round after a knock is worth 80, not 100. Not yet tested with players.

## Sound and music for the digging game (29 December 2026, quick size)
Read only as search summaries. No page was opened, so nothing here is proof.
- A strong hit is a sharp click, a body and a low boom, with a short tail and no silence before it. Impact and debris are separate sounds (C): [Splice](https://splice.com/blog/design-weapon-sound-video-games/), [Bugnet](https://bugnet.io/blog/how-to-layer-sounds-for-impact), [The Game Audio, ch. 8](https://www.oreilly.com/library/view/the-game-audio/9781351016414/chapter08.xhtml). Used.
- Short loops bore people sooner (B/C): [Game Developer](https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games), [Dutta's thesis](https://pure.hud.ac.uk/en/studentTheses/the-repetition-of-video-game-music-its-impact-on-video-game-enjoy/). Used: five tunes with rests, never the same one twice in a row.
- Not found: solid proof that sound brings players back.

## Graphics techniques for a pixel digging game (29 December 2026, quick size)
Read only as search summaries.
- Chiselled, stepped light suits pixel art better than smooth gradients (C): [Game Developer on normal maps](https://gamedeveloper.com/art/adding-depth-to-2d-with-hand-drawn-normal-maps-in-i-the-siege-and-the-sandfox-i-), [80.lv on Dead Cells](https://80.lv/articles/interview-with-the-developers-of-dead-cells).
- Draw repeated work once on a hidden canvas, use layers, avoid blurred shadows (B): [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), [web.dev](https://web.dev/articles/canvas-performance).

| From Parth's list of 15 | Used? |
|---|---|
| Procedural ground, reused drawings, particles, physics, animation, story in the scene, drawing only what is visible | Yes |
| Contact shadows and darker soil beside holes, fog and light rays, colour by depth, light on nearby soil from gems and lava | Yes, in steps |
| Real material shading, full 3D light, reflections, light through water, heavy filters | No. They fight the pixel look and slow cheap phones |

## Writers, storytellers and their audience (29 December 2026, normal size)
Question: what makes a short true story worth finishing, and its order hard but fair?
Answer: link events with "but" and "so", keep the ending hidden and then really give it, and be specific but not complete in the question.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Every event is joined by "but" or "therefore", never "and then" | C | Matt Stone and Trey Parker of South Park, [reported here](https://nofilmschool.com/2015/04/tony-zhou-storytelling-video-essay-f-fake-therefore-but-and-then), search summary | None | Working writers' advice, not a test | Used. Code refuses a story without a "but" or with more than two "then" |
| Set up a threat, hold back the outcome, then give it | B/C | Brewer and Lichtenstein 1981, [a course summary](https://sites.ualberta.ca/~dmiall/694Empirical/Brewer_Lichtenstein_1981.htm), read | Liking out of 7: 4.85 with suspense, 2.15 without, 3.85 with no ending | One story in six versions, and the page isn't the paper. Later work found the feelings overlap more | Used: the last event must be a real ending |
| Events with more causes and effects are remembered better | B | [Review by Cevasco and Acosta Buralli, 2023](https://www.redalyc.org/journal/778/77875257007/), most of it read | None in the review | The older experiments were not read | Used: every step needs the one before |
| A question should be specific, but not tell everything | C | [Scientific Reports, 2025](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11704130/), search summary, page blocked | Vague and too detailed titles both got fewer clicks | Headlines, not games | Used in the writing rules |
| A confident mistake that surprises you is corrected better | B | [Butterfield and Metcalfe](https://link.springer.com/article/10.1007/s11409-006-6894-z), search summary, page down | None | The old mistake can come back later | Already in: "You put this 5th" beside the true order |

Strongest evidence against us: none of these studied ordering games, and most tested reading or headlines.
Our own test: how many of the four AI players would tell a friend. It is only an estimate. Real proof is how many people finish the third story.
Changed: the writer's rules, two checks in code, the name of the next story after each round, and testers who say if they would tell a friend.

## Showing a six-part story without scrolling (29 December 2026, quick size)
Question: tap through one event at a time, or fit everything on one screen?
Answer: show everything when it fits. Where it can't, on a phone, show every headline and open one at a time. Read only as search summaries.

| Technique | Grade | Source | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Show it all when people need all of it, because each tap costs effort | C | [Nielsen Norman Group](https://www.nngroup.com/articles/accordions-on-desktop/) | None | Written for websites, not games | Used on computers and tablets |
| Fold parts away on small screens, where people stop scrolling | C | [Nielsen Norman Group](https://www.nngroup.com/articles/mobile-accordions/) | None | Folding can also confuse | Used on phones: headlines always stay visible |
| Tap through full-screen cards, like stories in social apps | C | [Google's own survey](https://blog.amp.dev/2019/10/25/users-prefer-tappable-stories-on-the-mobile-web) | 64% preferred it to scrolling | Paid for by Google, which sells the format | Rejected: the order is the point, so all six must be seen together |

Strongest evidence against us: people liked tapping through cards in that survey.
Our own test: baseline, the page scrolled on the phone and laptop sizes we tried. Now 0 px of scrolling for all 12 stories on seven sizes. Whether players read more is not known.

## Which stories the game was missing (29 December 2026, normal size)
Question: what do people in India look for, which free sources can an automatic maker use, and how can a big story come back?
Answer: money, science, AI, sport, memes and trade were missing. Wikipedia has yearly lists for them. A big story may come back only when code sees three newer events.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Follow what India searches | B | Google Year in Search 2026, as reported by [Storyboard18](https://www.storyboard18.com/how-it-works/google-year-in-search-2026-gold-rates-ipl-dhurandhar-the-revenge-and-gemini-among-indias-top-trending-searches-ws-lo-116407.htm) and [Beebom](https://gadgets.beebom.com/news/india-year-in-search-2026), parts read | Gold rate first overall. "Delimitation meaning" second among meanings. The 67 meme first among memes | Counts the biggest jumps, not the most searches. Google's own page not opened | Used: new lists and a list of asked topics |
| Keep fun in front | C | [Reuters Institute, India 2026](https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2026/india) and [The Wire](https://m.thewire.in/article/media/digital-news-report-by-the-reuters-institute-avoid-news-digital-youtube-social-media-report), parts read | 52% avoid news, trust is 39% | Mostly English-speaking people online. It doesn't test games | Used: at most two important stories in five |
| More than "what happened" | C | [Smartocto](https://smartocto.com/blog/5-questions-about-user-needs), part read | On one site, 70% of stories were plain updates and brought 7% of visits | Sells a tool for this. One site | Used: a story must be worth knowing or worth telling a friend |
| Come back when something new happens | C | [CJR, 2015](https://www.cjr.org/united_states_project/understanding_the_local_news_audience.php), search summary | None | Small groups in the United States | Used: chapters, after 14 days and three new events (both our guesses) |

Strongest evidence against us: no study tested a news ordering game, and more serious news may push away people who came for fun.
Our own test: not possible yet. Baseline for later: how many players finish the last story on days with two important ones.
Rejected sources: Google Trends' feed (searches without a story behind them, no licence to reuse), GDELT (refused our program for asking too fast), Know Your Meme (the page we tried was missing).
Could not find: a Wikipedia page of its own for E20 petrol in India, the "ghee khatam" meme or Roblox reels. The automatic maker can't do these.

## Social media, bias, rumours and premises (29 December 2026, normal size, plus two quick ones)
Questions: which social sites may an automatic maker read for free, how can bias be measured, how should a rumour be worded, and does a premise help?
Answer: none of the big social sites fit. Measure bias from both sides. Label a rumour before it is read. Give the premise first.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Read X | B | [X's price page](https://docs.x.com/x-api/getting-started/pricing), read | $0.005 for each post, $0.010 for each trends request, no free plan | Prices may change | Rejected |
| Read Instagram | B | [Meta's page](https://developers.facebook.com/docs/features-reference/instagram-public-content-access), read | Needs app review and a verified business | Hashtag search only | Rejected |
| Read Reddit | B | reddit.com/robots.txt, read | "Disallow: /" for every program | The policy page refused our program | Rejected |
| YouTube's popular chart | B | [Google's revision history](https://developers.google.com/youtube/data/revision_history), search summary | Since July 2025 only music, films and games | Needs a key, and data may be kept 30 days | Rejected |
| Google Trends feed | A, our test | [Google allows reuse with credit](https://support.google.com/trends/answer/4365538), read | 1 of 10 topics matched an article, wrongly | One day only | Rejected |
| What India suddenly reads | A, our test | Wikimedia page views | 752 pages a day, 80 biggest jumps kept | English Wikipedia only | Used |
| Same event from both sides | C | [Anthropic, 2025](https://www.anthropic.com/research/political-even-handedness) and [Poli-Bias, 2026](https://arxiv.org/pdf/2608.06123), search summaries | 1,350 pairs of prompts in the first | They test AI answers, not short news cards | Used in the bias meter |
| Say plainly that a claim is unproven | C | [Tow Center, 2015](https://www.cjr.org/tow_center_reports/craig_silverman_lies_damn_lies_viral_content.php), part read | Over 1,500 articles on more than 100 rumours. Soft words left readers misinformed | News sites in 2014 | Used |
| Premise first | B | [Bransford and Johnson, 1972](https://www.scilit.net/publications/040ac601d25073bdd60cbd5b850f2931), search summary | Context before a text clearly helped understanding. After it, almost nothing | Old laboratory texts, not games | Used |

Strongest evidence against us: repeating a claim can make people believe it, even with a label. So rumours stay rare and harmless.
Our own test: none with real players yet. The bias meter and the rumour label have only met made-up stories in our tests.
Could not open: a 2026 review of repeated claims in Nature Communications (server error), a study on truth labels (browser check), Reddit's policy page.

## What else should the game have? (29 December 2026, quick size)
Question: beyond the streak, crowd curve and challenge link, what would help people trust the game and come back?
Answer: a way to report a mistake comes first, because nobody checks a day before it goes live. No feature found has solid public proof that it brings players back.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Let readers report a mistake, then explain the fix | C | [Nieman Lab, March 2023](https://www.niemanlab.org/2023/03/the-corrections-dilemma-admitting-your-mistakes-increases-accuracy-but-reduces-audience-trust-a-new-study-finds/), read a summary | 2,862 people. A correction made them more accurate | It tested one made-up claim, not a report button | Suggested |
| Count how many stories run out of time | D, our idea | None | 2 players on 29 December, too few to judge the clock | Needs real players | Suggested |
| Play past days | D | Guides to the New York Times puzzles, search summary | Offered to paying players. No numbers on who returns | Our old news stories age | Later |

Strongest evidence against us: in the same study, trust fell for everyone who saw a correction. So checking before publishing still matters more.
Looked for but not found: numbers on whether streaks, archives or sharing bring puzzle players back.

## How should a day mix its subjects? (29 December 2026, quick size)
Question: does variety between neighbouring stories keep people interested?
Answer: variety helps when every story is still good. Variety alone does not.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Trade a little freshness for a new subject | C | [Live test on a news site, 2026](https://dl.acm.org/doi/10.1145/3774935.3806153), search summary | More clicks with the best method. We have no figure | News lists, not a game. Most variety was not best | Used |
| Make each item feel different from the last | C | [Redden, 2008](https://ideas.repec.org/a/oup/jconrs/v34y2008i5p624-634.html), search summary | 3 studies: people tired more slowly when they noticed the differences | Sweets and studying, not stories | Used |

Strongest evidence against us: in the live test, the most varied list did not get the most clicks. So freshness still comes first, and variety only costs it a step or two.
Looked for but not found: a test of two stories on the same subject in a row, or of mixing old and new events.

## A quiet day without the game (29 December 2026, quick size)
Question: how do sites and apps go quiet for a day, and what goes wrong?
Answer: don't announce it, and use one switch that stops every part at once.

| Technique | Grade | Source and date | Limits | Used, rejected or later |
|---|---|---|---|---|
| Don't announce that you are pausing | C | [Ariel Foxman, January 2026](https://arielfoxman.substack.com/p/when-the-world-is-on-fire-what-do), read a summary | One writer's opinion | Used |
| One switch for everything, because forgotten automatic parts are the usual mistake | C | [MarTech](https://martech.org/most-social-media-management-tools-still-lack-emergency-stop-button-for-times-of-tragedy), read a summary | One company's story | Used |

Looked for but not found: a study of such screens.

## Timeless stories for the backup days (29 December 2026, deep size)
Question: which true stories stay fun for years, and is their order hard to guess?
Answer: "how it was made" stories where the plan fails in the middle. The end is often well known and the way there is not, so the order can still surprise.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Concrete, familiar words and an outcome that stays uncertain keep people reading | B | [Berger and others, "Linguistic Drivers of Content Consumption"](https://faculty.wharton.upenn.edu/wp-content/uploads/2016/11/main-paper.pdf), first pages read | About 600,000 reading sessions, 35,000 pieces | Online articles, not games. Sad words made people stop | Used: named people and things on every card, no sad stories |
| A step that breaks the usual order | C | Our earlier note on "scripts" above | None | Not tested on players | Used: Coca-Cola buys Thums Up, then hides it |
| Long-lived articles are rare | C | [Penn State, on evergreen news](https://pure.psu.edu/en/publications/characterization-and-early-detection-of-evergreen-news-articles/), search summary, page blocked | Under 1% of news articles | Predicts them, doesn't explain them | So these stories come from history, not old news |

Strongest evidence against us: no study of ordering games, and some of these orders are still easy (the Pepsi jet, sticky notes).
Our own test: none with players yet. The AI players haven't seen these stories either.
Read in full or in the part used: the 18 Wikipedia articles the stories link to, The Next Web on Toy Story 2, OrissaPost on the first election, ISRO on APPLE, Slate on the Rock Garden, Filmibeat on the leaked song.
Only a search summary: Deccan Herald on the voter list (28 lakh, the extra month in Bihar, 94% in 1957). Other papers say "over 20 lakh".
Sources disagree: the year the Rock Garden lost its money (1990 or 1996), so the card says "1990s".
Rejected: Amar Chitra Katha (two people claim the idea), rasgulla (two states claim it), Jaane Bhi Do Yaaro and Andaz Apna Apna (not enough sourced steps), Lijjat Papad (each step only follows the last).
Could not open: Smithsonian, NPR, the BBC, ThePrint, Scroll.

## Why players leave in the first minute (30 December 2026, normal size)
Question: three testers left early and said there was too much to read. Why do people leave, does "What happened next?" (two short cards, one tap) fix it, and where is Krillion weak?
Answer: make the first move small, easy and quick. Nothing found tests this exact format, so it needs a small test with the same people.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Easier rounds keep people playing longer | B | [Lomas and others, CHI 2013](https://www.stat.cmu.edu/~brian/463-663/project-part-one/Optimizing%20Challenge.pdf), main results and limits read. [Same lead author, CHI 2017](https://repository.tudelft.nl/record/uuid:c8957097-737e-4587-9ec8-c42984c48957), abstract only | Success up from 29% to 63%: 34% more tries, 18% more time, 10,478 game sessions | A maths game, mostly played at school | Proposed: aim for about 70% right |
| Give more time, or no clock | B | Lomas 2013 | Of 2 to 30 seconds, the shortest limits put people off most | Same game | Proposed: no countdown in the test |
| One small choice, then the result at once | C | [GameSpace on Higher or Lower](https://gamespace.com/all-articles/news/why-higher-or-lower-refuses-to-die/), November 2026, read by a tool | A choice about every three seconds | One writer's view, no player numbers | Proposed as the main part |
| Guess before you see the fact | B | [Brod and Breitwieser 2019](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6803639/), summary only | More curiosity | Number facts, not stories | Supports the main part |

Strongest evidence against us: in the 2017 abstract, people who chose their own level liked medium difficulty best. Lucky guesses are right half the time with two cards. Players on Hacker News called a similar daily timeline game fun, so ordering is not hopeless, but it shows one short event at a time.
What we had wrong: the maker prefers stories where blind players get about a third of the cards right. That was our guess, and the 2013 study points the other way.
Our own baseline: about 99 words before the first move, 12 words on a card, about 300 words in a day of three. Three testers left early. New version: not built.
Could not open or find: the Columbia study on easier puzzle games (403), any completion rates for daily games, any study of ordering against two choices, Reddit threads.
Later: a row of right answers digs deeper, if the plain version works.

## A game with almost no reading (30 December 2026, normal size)
Question: two short cards a tap still felt like too much to read. Which quick games need one glance a move, keep people playing, and can still carry true news?
Answer: let the player answer with the hand, not by reading. One short question, one number, and the digging itself is the answer: hold to dig, let go at your guess, and see how far off you were. No study tests this exact game.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Point at a number on a line, then something lands there and shows how close you were | B | [Lomas and others, CHI 2013](https://www.stat.cmu.edu/~brian/463-663/project-part-one/Optimizing%20Challenge.pdf), method and first experiment read | 10,478 sessions. Large targets: 63% hit, 17.0 tries. Small ones: 29%, 12.6 tries | A maths game on a school site. Pointing gave more tries than typing, but less time | Proposed as the main part |
| Guess the number, then see the real one | B | [Brod and Breitwieser 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6803639/), summary only | More curiosity (d = 0.33) | It used number facts, which now fits us well | Proposed |
| Five number guesses a day, points for being close, twice as much counts the same as half | C | [The Daily Lowball](https://dailylowball.com/faq), rules read | None given | One game's rules, no player numbers | Proposed for the points |
| One control, all timing | C | [GameAnalytics](https://www.gameanalytics.com/blog/the-metrics-behind-hyper-casual-games-industry-report), read by a tool | 44% of players back the next day, others about 40% | Only the top 5% of games, and old data | Supports hold and let go |

Strongest evidence against us: [a 2013 test on news sites](https://mediaengagement.org/research/online-polls-and-quizzes/) found no difference in how many people tried a slider (7.2%) and a normal quiz (7.6%), so a slider alone adds nothing. [Players of a number game on Hacker News](https://hn.svelte.dev/item/43632278) complained when the range gave the answer away, when the result wasn't clear, and when it ended too soon. Numbers also lose most of the story.
Also found: the 2013 paper says an earlier study saw optional bonus coins put people off strongly, and small celebrations help a little. So the "row of right answers digs deeper" idea is dropped for now.
Our own test: built on 30 December 2026 as a private five-question page, not tried by players yet. Same people, told nothing. Keep it only if all three finish and two ask for another.
Could not open or find: the PC Gamer and Hagerty articles on The Daily Lowball, player numbers for any daily number game, any game with news and almost no words that has results.
Later: which of two pictures is the bigger number; a plain digging game where news is the prize.

## Four answers and rising stakes, or a real game? (30 December 2026, normal size)
Question: would a quiz-show round (short question, four tiny answers, one mistake and you fall) stop feeling like reading? If not, what could?
Answer: no. The first version had 148 words, almost the same as the two-card story (150) that already felt too long. Its maker did not want to play it either. All five formats so far were quizzes, while the digging and the hammer were what people liked. So the next test should be a digging game first, with the news as what you find.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Digging itself is the game, with things to find | C | [A Game About Digging a Hole](https://en.wikipedia.org/wiki/A_Game_About_Digging_a_Hole), 2025, read by a tool. [Outsider Gaming](https://outsidergaming.com/a-game-about-digging-a-hole/), read by a tool | One million copies by August 2025, main goal done in about 40 minutes | One paid hit, not a free daily web game. Only 52% of critics recommend it | Proposed as the main part |
| Rules everyone already knows | B | [Wolf and Godulla, 2018](https://journalistik.online/en/edition-02-2018/newsgames-in-journalism/), read about 70% | 60 interviews about news games | People aged 20 to 29, older games | Proposed: no tutorial |
| Short way in | C | [Debeauvais, 2016](https://escholarship.org/uc/item/6k3357qx), findings of one chapter read | In one phone game, about 1% of players left every 10 seconds of the tutorial | One unnamed game | Proposed: digging starts on the first touch |

Strongest evidence against us: in the 2018 interviews, only 13 of 60 people could name the news game they had played, and it scored 0.8 out of 3 for "would recommend". A fun dig may teach no news at all.
What we had wrong: that losing everything would annoy players. In [a study of 72 people](https://escholarship.org/uc/item/58z477g6), those sent back to the start were more curious than those sent to a checkpoint. It did not measure leaving.
Our own test: quiz-show round built privately, rejected by its maker before any tester played it. Digging game: built on 30 December 2026 as a private page with three things to find. Its maker played it and said it feels pointless. Our guess at why, not checked: nothing was at stake and there was nobody to beat.
Could not open or find: a study of quiz length (blocked), Loco's own story (403), player numbers for the quiz show's app, any test of question length in a quiz app, any no-reading daily game with player numbers.
Later: a daily ground that is the same for everyone.

## You are the person in the news, told in pictures (30 December 2026, normal size)
Question: the maker wants the full news but nobody wants to read much. Can a player be the person in a true story, choose what to do, and see it happen in pictures? Can the pictures be made every day for free?
Answer: worth one small test. The closest real example is a newspaper's game that puts you in someone's place. Draw every scene from a fixed set of our own pixel places, people and things. Do not use AI pictures.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Put the player in the person's place, with choices | C | [Financial Times on The Uber Game](https://source.opennews.org/articles/how-and-why-financial-times-made-uber-game/), 2017, read in full by a tool | More than 70% of those who started also finished | The newspaper's own number, and its readers already like to read | Proposed as the main part |
| A few scene templates, used again and again | C | Same page | "a few templates and components", dozens of drawings | An illustrator drew them | Proposed: a fixed kit of parts that the maker picks from |
| Pictures, light and movement do the telling | C | [Game Developer on Florence](https://www.gamedeveloper.com/design/how-simple-mechanics-and-vignettes-inspired-i-florence-i-), 2019, read in full by a tool | None | 22 months of work, and sales were only "sort of OK" | Proposed: every choice plays a short scene |

Strongest evidence against us: [a school study of 90 pupils](https://imagetextjournal.com/learning-from-the-sequence-the-use-of-comics-in-instruction/) found that comics were remembered about as well as text with pictures, and the differences were not statistically significant. So pictures may make a story nicer without making it clearer. [A study of news games about migration](https://files.eric.ed.gov/fulltext/EJ1293303.pdf), partly read, says a short game simplifies the news.
AI pictures: rejected. In [four focus groups with 25 people in the Netherlands](https://niemanlab.org/2025/11/audiences-doubt-the-benefits-of-ai-generated-imagery-in-news-are-worth-the-risks-new-study-finds), people accepted drawings and light topics more than photo-like pictures, wanted labels, and saw little benefit.
Limits for us: about half of our 33 stories have one person who makes the choices (our own reading, not a strict count). Never use this form for deaths, crimes against people, or serious politics: the BBC's game about Syrian refugees was criticised for turning suffering into a game.
Our own test: one story, five choices, built on 30 December 2026 on the laptop only. Result: not played by anyone yet. Keep it only if people finish and can retell the story.
Could not open or find: the 2019 study of data comics (403), the award page for The Uber Game, any test of choosing against reading the same news, any independent numbers for tap-through stories.
Later: a second kind of scene for stories without one main person.

## One picture story a day, or three? (30 December 2026, quick size)
Question: if a story is played as moving scenes, is one a day better than three?
Answer: start with one. Nobody has tested this for news games, so it is a sensible choice, not a proven one.
Decision, 30 December 2026: one story a day for this format. Every story needs its own scenes, research, checks and tests, and the free AI limits are small.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| One short thing a day, the same for everyone | C | [Game Developer on the maker of Wordle](https://www.gamedeveloper.com/marketing/josh-wardle-reflects-on-the-the-unconventional-road-to-wordle-s-success), 2022, read in full by a tool | The first version was endless. He then asked for "three minutes of your time a day" | The maker's own view, about one very lucky game | Proposed |
| Spread episodes out | C | [TV study, First Monday, 2017](https://firstmonday.org/ojs/index.php/fm/article/download/7729/6532), read in full by a tool | 51 students: one episode a day was enjoyed 95 out of 100, all six at once 81 | A six-hour TV series, not three short stories | Supports one a day, weakly |

Strongest evidence against us: people made their own archives of old Wordle puzzles because one a day was not enough for them ([news report](https://www.10news.com/you-can-now-play-wordle-more-than-once-a-day/), search summary only). Also, if the one story is boring to you, that day has nothing else.
For us: one a day means one good story to find and check instead of three, and less drawing. Old days can stay open for people who want more.
Our own test: not run. Ask each tester, after the first story, "do you want another one now?"
Could not find: any test of one against three in a daily game.

## A second picture story from the same drawings (30 December 2026)
Question: can a new story reuse the kit, or does each one start from nothing?
Answer: most of it is reused. The player screen, scene runner, characters, sky, trees, soil and choice cards were shared. New for the cricket story: the ground, lights, speaker, camera, extra clothes, eight poses, the scenes and the words.
Facts read in full: [The National](https://thenationalnews.com/world/2022/07/11/indian-conmen-hire-labourers-to-play-sham-ipl-matches-for-russian-betters), [The Tribune](https://www.tribuneindia.com/news/nation/fake-ipl-gang-in-gujarat-stages-t20-league-to-dupe-russian-punters-411454), [DT Next](https://www.dtnext.in/news/national/fake-ipl-held-in-gujarat-to-cheat-russian-gamblers-4-arrested). They disagree on whether the shirts copied real teams, so the picture story leaves the shirts out. Most details are what police said; no report on how the case ended was found.
Not tested: whether players like this one as much as the first.

## A timer, music and sounds for picture stories (30 December 2026, two quick rounds)
**Questions:** does a timer help story choices, and how can music and sounds made in code stop feeling thin?

**Answer:** use a gentle timer that can be turned off, and let the story go on when it ends. Let the music follow the scenes and step back while the player reads. Give effects a strong first hit, low sound and a little echo. For cartoon scenes, real recordings may still sound better.

| Technique | Grade | Source | Main point | Limits | Used? |
|---|---|---|---|---|---|
| A default when time runs out, so the story keeps moving | C | [Wikipedia on Bandersnatch](https://en.wikipedia.org/wiki/Black_Mirror:_Bandersnatch), search summary only | ten seconds, then a choice is made for you | A film. No test of enjoyment found | Used, with 45 seconds, chosen by Parth |
| Let people turn a time limit off before it starts | A (a rule) | [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html), read by a tool | turning it off is the best option | | Used: button on the first page |
| Change music on a beat or bar, and let it ease back when the player thinks | C | [Winifred Phillips, Game Developer, 2021](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers), read by a tool | songs in parts with switch points | A composer's account | Used |
| Layered effects with more low sound and a stronger first hit | C | [Garcia and Reiss, 2026](https://arxiv.org/html/2605.31082), read by a tool | listeners asked for this | see below | Used |
| Plucked strings from a loop of noise | Known method | Karplus and Strong, 1983, from memory, not opened | sounds like a real string | | Used, tuned to within 1 cent |

**Strongest evidence against us:** in that same study (18 usable ratings, a preprint, statistics that don't fully agree), real recordings were rated more believable than made sounds, and everyday sounds in cartoons did worst. So recorded effects are the next thing to try. [BigSoundBank](https://bigsoundbank.com/licenses.html) says its files are free to share with no credit needed; each file's own page must be checked. Kenney and OpenGameArt could not be opened.

**Not found:** any study that compares timed and untimed story choices for enjoyment. **Not tested:** whether anyone likes the music. It was measured, not heard.

## Decisions for the real build (Parth, 30 December 2026)
- Start with one picture story a day. Two or three later, because one feels too little.
- No person or Claude writes the daily scenes. Groq or Gemini makes them, a tester checks how they look, and a backup story runs if the check fails.
- Keep a library of characters, places, music and sound effects with simple labels, and reuse what fits the story. New pieces join when a story needs them. The main reason: picking from a list should use far fewer of the free API limits than drawing from nothing. Not measured yet.
- Animal stories work the same way. Stories about aliens are told as what someone reported, never as a fact.
- Still open: whether the AI writes a scene list that the game draws (Claude's advice: safer and easier to check) or code, and how new pieces are made and checked.

## Can free AI models draw our missing pieces? (30 December 2026)

**Answer:** the big Gemini model can, as a list of simple shapes. The small Gemini model and Groq's gpt-oss-120b can't yet. Letter grids failed.

| Our test | Result |
|---|---|
| Gemini 4 Helium, shapes, 20 different things | A tester that was never told the names got 17 right. Missed: auto ("small van"), leopard, cobra |
| Same model, 10 poses of a dog and a goat | The same animal in every pose, judged by eye |
| Gemini 3.1 Flash-Lite, shapes, 10 things | Few were good: a dog became a "brown bear", a monkey a "smoking pipe" |
| gpt-oss-120b, shapes, 10 things | Mostly weak: "cow caterpillar" |
| Letter grids | Blank or blobs from Flash-Lite. gpt-oss could not keep to the format |
| One whole story from a parts list | Good scenes and four usable drawings. Mistakes: a satellite "in space" stood on the ground, and one line gave the wrong cause for the fault |

Limits: one try for each drawing, one story, and one tester. About 7,000 to 11,000 tokens for ten drawings.

| Source | Grade | What it gave us |
|---|---|---|
| [SpatialGrammar](https://arxiv.org/html/2604.27555), preprint, April 2026. Partly read, the rest from a summary | C for us, since it is about 3D rooms | Placing things by a grid instead of raw positions cut collisions from 66.7% to 13.6%, and checks by code to 0%. A look at the picture added a little: 0.87 to 0.90 |
| [Pixel Art Bench](https://emergentmind.com/pixel-art-bench) | D | A test like ours, but the page showed no results |

Could not open: PIXL on GitHub and Asset Forge (both 404). SVG-Score opened but could not be read.

## Is the new game new? (30 December 2026, Quick)

**Answer:** no other game was found with this exact mix: daily, you are the person in a true story, five choices, scenes built by AI from a parts library, then the sourced news. Each part exists somewhere. Say "I haven't found another", never "the first". Not searched: app stores, other languages.

| Closest | Read | What it does | What it lacks |
|---|---|---|---|
| [daily-news-game](https://github.com/corgidogperson/daily-news-game) (Norway, no date shown) | README in full | A Claude Code session makes a small game from the day's news each morning, leaves out tragedies, tests it in a browser, and a person approves it | No role as the person in the news. Its README says it isn't news reporting |
| [Predatorgate, Influence](https://www.niemanlab.org/2026/08/can-we-gamify-that-the-innovators-turning-investigations-on-spying-scandals-and-vote-rigging-into-video-games/) (Nieman Lab, August 2026) | In full | You play a role inside a real investigation. The makers also asked whether to use real names | Not described as daily |
| [Newsreel](https://pressgazette.co.uk/publishers/digital-journalism/gamified-app-newsreel-aims-to-lure-news-curious-gen-z-away-from-instagram/) (March 2025) | In full | Three stories a day, quizzes, a streak | No choices, no role |
| [The Uber Game and Spent](https://knightlab.northwestern.edu/2019/06/10/newsgames-intro) (2019) | In full | The Uber Game had more than 360,000 visits and about 20 minutes on the page, says its maker. A study of Spent found more empathy | The same study found no real change in what people believed |

**Against us:** some players called the Uber Game too easy and a "walking simulator". Two-way choices can feel thin, so the choice must be surprising.

## How can a free AI write choices that surprise? (30 December 2026, Quick)
**Answer:** let blind AI players put a story's five choices in order, from easiest to guess to hardest, and drop a story when most of its real answers are guessed. Never ask for a percentage.

| Technique | Grade | Source and date | Main number | Limits | Used |
|---|---|---|---|---|---|
| Blind players rank the choices | B | [Koff and others](https://ceur-ws.org/Vol-4287/paper3.pdf), main results and limits read | Rank order matched real difficulty at 0.665, a group of people 0.577 (25 questions, 1,013 students) | One programming exam, one run each, large swings between runs | Yes, tested on our three stories first |
| Judge "could I have guessed it?" and "does it make sense afterwards?" | B | [Bissell and others, 2025](https://aclanthology.org/2025.wnu-1.7.pdf), main results and limits read | Each step up in predictability cut the odds of being picked as most surprising by 60% (120 endings, 30 mysteries) | Mystery endings, readers agreed only moderately | Yes, in the writer's rules |

**Strongest evidence against us:** in the first study the AI was worse than people at naming which wrong answer tempts (36% against 52%). So an AI player can say that a choice is too easy, but not that it is fun. Only real players can.
**Could not open:** one workshop paper on story surprise (a broken file).
**Not found:** any study of whether players find AI-written story choices obvious.

## What are fun and knowledge still missing? (30 December 2026, normal size)

Question: which tricks are the picture stories missing, for fun and for learning that lasts? Our form: you are the person in a true story, five two-way choices, a joke for the made-up path, then the news on one page.

Answer: guessing first is the right base, but it only helps when the truth surprises. So a choice must not give itself away. The one big thing we do not have is a moment to recall an older story.

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Both options must be believable, and the true one should surprise | B | [Brod and others, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9722848) | Guessing before the answer helped memory most when the answer was far from the guess | Small lab study: the first test planned 29 pupils and stopped at 24. Number facts, not stories | Used: 8 of 15 choices rewritten |
| Ask one thing from an older story, one tap, no points | A in classrooms, not tested in a news game | [Adesope and others, 2017](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Rethinking-the-Use-of-Tests-A/99900601154801842) (summary read, not the full paper) | Practice tests beat reading again: g 0.70 in this review, 0.50 in an earlier one | Study material, not a game. Our players dislike quizzes | Waits for Parth |
| A joke must come from the choice itself | C | [Edutopia on humour in class](https://www.edutopia.org/blog/laughter-learning-humor-boosts-retention-sarah-henderson) (summary read) | No number found | One thesis found funny texts were remembered less | Used in the new jokes |
| Short question, quick answer, big result | C | [Reigns, by its designer](https://gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-) and [an interview](https://www.pcgamer.com/au/how-reigns-and-its-forthcoming-sequel-make-their-tinderocracy-work) | The designer says the gap between a small swipe and a huge result is the joke | One designer's view of a made-up story | We have this already. Every choice should change the scene |

Strongest evidence against us: [Wirz and others, July 2026](https://ijoc.org/index.php/ijoc/article/view/26226) ran two experiments (124 and 121 people) on lively, story-like and interactive news. It was not more entertaining, and people did not know more. Only the summary was read. On the other side, [Alavi and others, 2026](https://arxiv.org/pdf/2602.17905v2), a preprint with 45 people, found that a text game's players felt they learned less than essay readers but scored higher a day later. So players' own "I learned a lot" is not proof. Test it a day later.

Our own test: ask two or three friends the next day what they remember of a story. Baseline: none yet. Remove the recall tap if players skip it or call it a quiz.

Could not find: a study of why players like seeing what others chose, or a size for the effect of jokes on memory.

Later: show how many players chose the same, once there are real players to count.

## Can someone who doesn't read English well play alone?
30 December 2026, quick size. The first older player needed someone beside her: the pictures helped, the English words and a wrong choice did not.

**Answer:** the whole game in simple spoken Hindi, in Hindi letters, with lines read aloud when the player asks for it, and wrong choices shown as a scene instead of explained.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| Local language, pictures and a voice together | B | Medhi and others, ACM TOCHI 2011 (read a summary) | Studies with people who read little, in four countries: text alone was unusable for first-time users | Not older people who read Hindi well | Used |
| Voice added to text | C | A CHI 2009 study in Karnataka (read a summary) | Helped people who read a little | Some may only have copied the sound | Used, the player decides |
| A voice recorded once for each line | our own test | Sarvam's price page, 30 December 2026: ₹20 for 10,000 letters, ₹100 free at sign-up | About 4,600 letters for three stories in one language | The free credit runs out. Whether sign-up needs a card was not found | The idea is used, with Gemini's free speech model. Sarvam rejected: no money is spent on this project |
| The voice already in the phone | rejected | Our own test | Free | It sounded like a machine | Removed |
| Hinglish in English letters | not used | Looked for a study on older readers and found none | | | Hindi with everyday English words instead |
| Google Translate | not used | Google's price page: 500,000 letters a month free | Whether it needs a billing account was not confirmed | Word for word, jokes suffer | A writer model, with numbers checked by code |

**How we will know:** an older player finishes one story without help.

## Why do story reels with an AI voice and lit-up words hold people, and what can we use?
30 December 2026, quick size: three searches, summaries only.

**Answer:** use the voice with the spoken word lit up. Leave out the second moving picture.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| Light up each word as it is said | C | [Gerbier 2015](https://www.isca-archive.org/slate_2015/gerbier15_slate.pdf), children; [a study of 25 adults with aphasia](https://pmc.ncbi.nlm.nih.gov/articles/PMC7959096) | Eyes follow the lit word, and readers prefer it, the weakest most of all | Neither found better understanding | Used, only while the voice reads |
| Gameplay running beside the story | against | [Split-screen preprint, 75 and 100 people](https://sciety.org/articles/activity/10.31234/osf.io/wumxc_v1) | Memory was the same with and without it. In one study plain videos were more interesting | Not reviewed yet | Not used |
| Word-by-word captions raise watch time by 34% | D | [A caption tool's own blog](https://dev.to/clamper_ai/how-ai-caption-styles-affect-watch-time-and-engagement-409i) | | They sell the tool | Not counted as proof |

**Strongest evidence against us:** a [2023 paper](https://ar5iv.labs.arxiv.org/html/2307.05870) calls lit-up captions "useful but distracting" in its title. So it happens only when the player turns the voice on.

## Does a narrator who talks to the player help, and how do we stop it from annoying?
30 December 2026, quick size: summaries only, no paper read in full.

**Answer:** let it react to what the player did, praise only what was earned, and never repeat a line inside a story.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| A narrator who reacts to play | C | Bastion's makers, [GameSpot](https://www.gamespot.com/articles/kasavin-expounds-on-exposition/1100-6280807), [Supergiant](https://supergiantgames.com/blog/in-depth-writing-bastion) | Short lines about what you just did make the world feel like it notices you | The makers talk about their own game | Used |
| Remember yesterday | C | [Ligthart 2022](https://repository.tudelft.nl/file/File_b5a68672-4d06-4580-960e-2a3e1f20208f), 46 children, five sessions; [Lee 2012](https://minlee.ischool.utexas.edu/materials/Publication/2012-HRI-personalization.pdf), a snack robot over four months | Remembering someone kept them interested | Robots, not games | Used: one line about yesterday's result |
| Say what comes tomorrow | C, mixed | [Hahn 2023](https://www.buffalo.edu/news/releases/2023/06/hahn-cliffhangers.html), about 500 people | People wanted the next part more after an open ending | [Wirz, 133 people](https://sonar.ch/documents/319990/files/2022_Wirz_Role.pdf), found no gain | Used: one line, easy to remove |
| Guess before the answer | B | [Shanks](https://discovery-pp.ucl.ac.uk/10052994/1/Shanks_Errorful%20generation%20FINAL.pdf), [a second study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9722848) | A wrong guess followed by the answer can help memory | Lab tasks | This is how every choice works |
| Jokes about the thing being taught | C, mixed | [Edutopia's summary](https://www.edutopia.org/blog/laughter-learning-humor-boosts-retention-sarah-henderson) | Related jokes help memory, unrelated ones don't | A [2025 review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11814177/) says it isn't certain | The joke must come from the option picked. If it feels forced, a plain line is better |
| Warn once when time is short | no study found | [Melbourne](https://pursuit.unimelb.edu.au/articles/stressed-and-rushed-your-decisions-might-suffer): stress with time pressure lowers accuracy | | About decisions in general, not a game | One calm line at ten seconds, once a story. The timer can be turned off |

**Strongest evidence against us:** a [2015 paper](https://www.um.edu.mt/library/oar/bitstream/123456789/23661/1/2015%20FDG%20-%20The%20Negative%20Effects%20of%20Praise%20and%20Flattery%20in%20Games.pdf) on praise and flattery in games found harm from it, and repeated lines are what players [complain about](https://kotaku.com/why-video-game-characters-say-such-ridiculous-things-5921878). So the exclamations stop at two a story.

**How we will know:** turn the narrator off for one person and ask both what they remember the next day.

## What makes teasing and praise feel personal instead of canned?
30 December 2026, quick size: one article read in full, the rest from summaries.

**Answer:** say something only this player could have earned just now: how fast they answered, a run, a comeback. Tease the guess, never the person, and keep it rare.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| Tease, but playful and not personal | B | [Baylor on Oba, Howe and Fitzsimons](https://kellercenter.hankamer.baylor.edu/news/story/2026/playing-nice-while-making-fun-how-teasing-builds-brand-connection), eleven studies | Friendly teasing built more attachment than ordinary humour. Mean teasing drove people away at once | About brands, and an article about the paper, not the paper | Used: the narrator teases the guess or itself |
| Notice what the player did | C | [Cutumisu 2017](https://sites.ualberta.ca/~cutumisu/publications/2017/2017_celda_cutumisu.pdf), summary only | Generic feedback feels impersonal and did worse than specific feedback | A learning game. We could not open the paper | Used: very quick and very slow answers get their own line, once a story |
| A joke must work by ear | D | Our own two players | A joke that made sense on paper was lost when heard once | Two people | Used: the writer sets up the hope first, and a second AI says which lines a listener would not get |

**Strongest evidence against us:** the [2015 paper](https://www.um.edu.mt/library/oar/bitstream/123456789/23661/1/2015%20FDG%20-%20The%20Negative%20Effects%20of%20Praise%20and%20Flattery%20in%20Games.pdf) on harm from praise, and [a study of 27 students](https://www.sc.edu/uofsc/posts/2026/02/02-convo-teasing-dawes%20.php) where repeated teasing hurt more, even about small things. So most answers still get a plain line.

**We found no study** of a voice in a game that teases its player. How we will know: which lines people repeat afterwards without being asked.

## What does a new player need before the first story?
31 December 2026, normal size. One new player liked the idea but asked what was going on.

**Answer:** one short screen that is read aloud and shown once, a hint at the first choice, and a page to look things up later. A long tutorial can make an easy game worse.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| Teach inside the game, at the moment it is needed | B | [Andersen 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf), 45,000+ players, three games | Up to 29% more play time in the most complex game, no clear gain in the two simple ones | Read in parts | Used: a hint under the first choice only |
| Keep the opening short | B | [Nielsen Norman Group](https://www.nngroup.com/articles/mobile-tutorials/), 70 people | People who read a tutorial did no better, and found the task harder (4.92 against 5.49 out of 7) | Apps, not games | Used: four pictures with one line each, once |
| Put names under icons | B | [Nielsen Norman Group](https://www.nngroup.com/articles/icon-usability/) | Few icons are understood by everybody | | Used: Voice, Sound, Settings |

**How we will know:** give it to someone new, say nothing, and ask after the first choice what the game is about.

## Hindi for people who understand it but can't read it
31 December 2026, quick size.

**Answer:** offer Hinglish as a third choice. Change the letters by code, and use the words people say, not the ones in a schoolbook.

| Technique | Grade | Source | What it says | Limits | Here |
|---|---|---|---|---|---|
| Hindi in English letters | C | [Google's keyboard team](https://arxiv.org/pdf/1912.01218); [Milestone's survey](https://www.milestoneloc.com/guide-to-hinglish-language), 744 people | Many Indians type Hindi in English letters. In the survey 57.8% preferred them and 25.1% preferred Devanagari | The survey is from a translation company, online and in English | Used, next to Hindi, not instead of it |
| Everyday words | C | [Google on apps for Indian users](https://www.thinkwithgoogle.com/intl/en-apac/future-of-marketing/creativity/app-website-localization-indian-users) | A 22-year-old hadn't met the word for "liquid" since school | Read a summary only, the page has moved | Used: "space", "court" and "result" in Hinglish, on the screen and in the voice. Hindi in its own letters keeps its words |

**Strongest evidence against us:** the same Google study and a [dissertation](https://digital.lib.washington.edu/researchworks/items/988a7873-f27c-472a-a153-da0953ee301e) say many people dislike Hindi in English letters (summaries only). So nobody gets it without choosing it.

**We found no study** comparing how fast people read the two, and no list of words young people don't know. The word list is our own guess and needs young readers.

## A graph at the end of the day (31 December 2026)

Question: what should the last page show, like the graph in Krillion, and does comparing players help or hurt? Quick to normal size.

Answer: everybody's scores as a hill with the player marked, drawn from real players only, and the player's own week when nobody else has played. The lower half hears the most common score, never "worse than".

| Technique | Grade | Source and date | Main number | Limits | Used, rejected or later |
|---|---|---|---|---|---|
| Today's scores as a curve, with "you" marked | C | [Puzzle Genius on Krillion](https://puzzlegenius.org/beyond-the-page/krillion/), a summary read 31 December 2026 | none | One reviewer liked how it shows where you stand | Used, drawn our own way |
| A percentage only after enough players | C | [krillion.game](https://krillion.game/), a summary read. It says it is not the original game | 5 others | What one copy does | Used, with 20 |
| Kind wording of the result | B | [Huber, Reinecke and Gajos, CHI 2017](https://iis.seas.harvard.edu/papers/huber17effect.pdf), abstract and parts read | 81,131 people | It measured sharing a result, not coming back | Used |
| A wait until the next stories | D | Seen in Wordle, no test found | none | | Used, one small line |
| One idea on each last page | A for us | Our own screenshots | 72 of 90 screens too tall with everything on one page, 0 of 150 after the split | Fit, not fun | Used |

Strongest evidence against us: [a student column](https://observer.case.edu/beyond-the-krillion-points/) says Krillion's curve pushes some players to cheat. Our graph decides no prize, and only the first try counts.

Could not find: a test of showing "how many chose the same", or numbers on whether end graphs bring players back.

## Keeping the voice, the words and the picture together (31 December 2026)
Quick size. Search summaries only, no paper was read in full.

| Technique | Grade | Source | Main number | Used |
|---|---|---|---|---|
| Picture and narration at the same time, not one after the other | B | [A summary of Mayer's principles, University of New Hampshire](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf) | 8 of 8 tests better, median effect 1.31 | Yes |
| A clear pause between sentences | B | [Frontiers in Psychology, 2022](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.778018/pdf) | Most natural: 0.6 s inside a sentence, 0.6 or 1.2 s between two | Yes, about half a second |
| Count the delay of the speaker or the wireless earphones | B | [web.dev](https://web.dev/articles/audio-output-latency), [MDN](https://developer.mozilla.org/docs/Web/API/AudioContext/outputLatency) | | Yes |

**Against it:** the gain may be smaller for short pieces like ours.

**Our own test**, before and after:
- Lit words ran ahead of the voice after a full stop: 0.38 s in the middle case and 1.12 s at worst. Now each of the 79 full stops in 166 recordings is tied to a real pause.
- The voice went on more than a second after the picture in 10 of 79 scenes. Now it is 1 of 73. The other 6 wait for their own lines.
- The picture went on more than 1.5 seconds after the voice in 26 scenes, and now in 14.

## Sharing the link (31 December 2026, quick)
Question: what does our link lack before it is posted on LinkedIn?
Answer: it had no preview tags and no picture, so a shared link had nothing to show.

| Technique | Grade | Source | Main number | Limits | Status |
|---|---|---|---|---|---|
| Four preview tags and a 1200 x 627 or larger picture | B | [LinkedIn help](https://www.linkedin.com/help/linkedin/answer/46687) | At most 5 MB, shape 1.91:1 | The page is about three years old | Built |
| Post a picture or video and put the link in the text, instead of only a preview card | C | [MagicPost, 29 Oct 2026](https://magicpost.in/studies/linkedin-link-penalty) | A card as the only picture reached 35% fewer people, a link beside a picture 5% fewer; 865,980 posts | The company sells LinkedIn tools. It shows a gap, not a cause | For launch day |

Strongest evidence against us: a good preview brings a click, not a finished game. Nobody new has played without help yet.

## Stopping mistakes when nobody checks (31 December 2026, normal)
Question: how do others catch broken screens and other mistakes in automatic work, and which checks should be code?
Answer: code measures, AI only judges meaning, every checker must first find planted faults, and nothing is published until all of it passes.

| Technique | Grade | Source | Main number | Limits | Status |
|---|---|---|---|---|---|
| Plant faults to test the tests | B | [Meta's ACH, FSE 2025](https://arxiv.org/html/2501.12862v1) | Engineers accepted 73% of the tests made this way. Line coverage alone would have thrown away 277 of 571 | It can't show faults nobody thought of planting | Built: 18 faults |
| Measure where things are, instead of asking an AI | B | [ReDeCheck, 2015](https://www.cs.allegheny.edu/sites/gkapfham/research/papers/Walsh2015) and [2017](https://www.cs.allegheny.edu/sites/gkapfham/research/papers/Walsh2017) (search summary only) | Found 91% of planted layout faults on 5 sites, and real ones on 16 of 26 pages | Can't say if something is ugly | Built |
| Write, check, then publish | C | [Used at Netflix since 2017, told by lakeFS](https://lakefs.io/blog/data-engineering-patterns-write-audit-publish/) | | A company's article | Built: a story is tested before it is saved |
| No phrases from earlier stories | B | [Hamilton and Mimno, 2026](https://arxiv.org/abs/2605.26492) (abstract only) | 11 words were in 88.3% of 20,000 AI stories | Same words are not the same idea | Built |
| An alarm when a planned run never starts | C | [The Verdict, 1 December 2026](https://buttondown.com/TheVerdict/archive/scheduled-workflows-fail-silently-a-github-actions/) | GitHub stops planned runs after 60 days without activity, and no run turns red | One person's post | Later: needs a check from outside GitHub |

Strongest evidence for code over AI on screens: in [UI-Lens, CVPR 2026](https://openaccess.thecvf.com/content/CVPR2026/html/Xiang_UI-Lens_Assessing_General_MLLMs_Potential_to_Automate_UI_Display_Quality_CVPR_2026_paper.html), ten AI models scored about 20 to 34 out of 100 (F1) on cut text and overlaps. The page was closed to us, so this comes from a search summary.

Strongest evidence against us: [Redazione Zero](https://www.niemanlab.org/2026/12/inside-the-rise-of-ai-native-newsrooms-run-by-autonomous-agents/), an Italian news site without human review, checks every article with AI and still had four corrections. Checks lower the number of mistakes. They don't end them.

Our own test: the first version of the robot missed 3 of 14 planted faults. Two were bad plants, and one showed that it measured too early. Four more faults were added later, and now it finds all 18. On the nine stories we had checked by hand, it found real faults in five: answers cut after two lines, a line over a face, people half off a narrow phone, and labels too wide for their buttons. All are fixed in the game itself, so later stories get the fix too.

## Finishing more stories on free limits (31 December 2026, normal)
Question: how do others get more accepted text out of the same number of AI requests?
Answer: keep every finished step, repair only what failed, stop after two repairs, then start again with another model.

| Technique | Grade | Source | Main number | Limits | Status |
|---|---|---|---|---|---|
| Two repairs, then stop | B | [How Many Tries Does It Take, April 2026](https://arxiv.org/abs/2604.10508) (read in part) | Two rounds gave 76 to 95% of the gain that repairing can give, 7 models | Code tasks, not stories | Built |
| A new first draft instead of endless repairs | B | [Is Self-Repair a Silver Bullet, ICLR 2024](https://arxiv.org/abs/2306.09896) (read in part) | For the same cost, 10 drafts with 1 repair did 1.05 times as well as no repair, and 2 drafts with 10 repairs 0.97 times | Code tasks, older models | Built: up to three drafts a story |
| Repair only the refused lines | B | [RARR, ACL 2023](https://arxiv.org/abs/2210.08726) (read in part). Also [arXiv 2606.20093](https://arxiv.org/html/2606.20093), with no success rate | Small edits kept the writer's meaning in 90 to 96% of texts, against 6 to 40% for two methods that rewrote more | Older models. A line that depends on a changed one can be left behind, so every changed line is checked again | Built: the writer gets the refused lines and sends back only those |
| Move on when a model hangs | C | [One developer's log, 29 October 2026](https://discuss.ai.google.dev/t/gemini-3-8-flash-free-tier-http-503-l-p-l-i-va-readtimeout/196644) | On the free plan: two busy answers and one silence of 122 seconds in two hours | One person. Google's reply only says the model was overloaded | Built: the next model is asked |
| Save each finished step and replay it | C | [Inngest](https://www.inngest.com/docs/learn/durable-agents), [Restate](https://restate.dev/blog/why-checkpointing-is-not-production-grade-durable-execution) (search summaries) | | Both sell this | Built with our own saved replies |
| Several models, each with its own free limit | C | [Google](https://ai.google.dev/gemini-api/docs/rate-limits) says limits count per model. [A guide of 19 December 2026](https://www.scriptbyai.com/gemini-api-free-tier-limits/) says 20 a day each | | Google doesn't publish the numbers. The guide is unchecked | Built |

| Let code fix what has only one meaning | B | [Procedural Scene Programs, SIGGRAPH Asia 2025](https://arxiv.org/abs/2510.16147) (read in part) | In 70 scenes, 12.3 mistakes each before, 5.7 after the model repaired itself (107 s), 1.1 after code did (9 s) | It moved objects in 3D rooms. It can't fix a wrong meaning | Built: a dog "entering" becomes a thing put down, an unknown pose becomes standing |
| Force every name to be a real one | B against | [Scenarios as Modelling Unit, December 2026](https://arxiv.org/html/2612.09756) (read in part) | The form was right 100% of the time, against 40 to 96% without. Next to a model that repairs itself it was no better | Adds 40 to 200% more tokens. Google gives [no number for how many names fit](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/multimodal/control-generated-output), only that long lists can be refused | Rejected: code fixes the names for free |
| Write the words first and the scenes after | C | [Dual Stage Refinement, 2025](https://arxiv.org/html/2510.23163v2) (read in part) | 7.08 against 4.63 out of 12, judged by screenwriters on 32 scenes | A model trained for it, on Chinese TV scripts | Later: it costs one more request for every story |

Our own count, 31 December 2026: seven saved drafts of one story had 7 picture mistakes in 2 of them, and each time the whole story was written again. With the same drafts, code now fixes 6 of the 7. One overfull scene is left in each of the two, and it goes back alone. The first draft of the lost dog had 8 refused lines. Two short repairs (8 lines, then 3) finished it, with answers of 1,450 and 570 letters instead of about 6,500 each, while whole rewrites had never finished one. This is one story, so it proves that it can work, not how often.
The screen robot threw that finished story away twice by mistake: once for the dark moment between two places, once because the computer was busy. Now a fault counts only when the same screen shows it twice.

Strongest evidence against us: repairing sometimes helps nothing at all, and both papers are about code. Only our own count of finished stories will show if this works here.

## What should the narrator say after a choice, and at the end?
Question, date and size: how to tell a player about a wrong choice, the right answer and the ending without skipping a step. 31 December 2026, quick: four searches, three pages tried.

Answer: say what their choice led to, name the right answer, then say what happened. Keep it short, because longer explanations of the mistake itself were not shown to help.

| Technique | Grade | Source | Main number | Limits | Used |
|---|---|---|---|---|---|
| Name the right answer, not only "wrong" | B | [Swart, Nielen and Sikkema-de Jong 2019](https://scholarlypublications.universiteitleiden.nl/access/item%3A2983255/view), abstract only | 104 comparisons, 6,124 people. Feedback helped (0.35). Straight after reading, naming or explaining the answer beat only "right" or "wrong" | Learning from texts, not a game. The abstract has no number for each kind | Used |
| Every branch comes back to the same events | C | [Standard Patterns in Choice-Based Games](https://www.ifwiki.org/Standard_Patterns_in_Choice-Based_Games), search summary only | none | A writer's experience | Already ours: the made-up scene, then the truth |
| Explain why somebody would get it wrong | rejected | [Connor Desai and Reimers 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9487849/), read in part | 361 and 158 people. No proof that it beats a plain "that was false" | News corrections, not a game | Not used |

Strongest evidence against us: every extra line is one more thing to listen to. So the right answer is named only after a wrong choice, in a few words.

Our own test: none with players yet. Ask someone after one story, "What really happened?" and "Did anything feel skipped?"

Could not open: NPR's guide to writing for the voice (the page timed out twice).

## Why did the phone sleep, and how does a host move on from a wrong answer?
Question, date and size: how to keep the screen on in a web game, and how to say the truth after a wrong answer without sounding abrupt. 31 December 2026, quick: two searches, only the summaries were read.

Answer: a page can ask for a screen wake lock, and must ask again each time the player comes back. For the narrator nothing solid was found, so the wording is our own.

| Technique | Grade | Source | Main point | Limits | Used |
|---|---|---|---|---|---|
| Screen Wake Lock | B | [web.dev](https://web.dev/blog/screen-wake-lock-supported-in-all-browsers), [Chrome's guide](https://developer.chrome.com/articles/wake-lock/) | Chrome, Safari and Firefox have it since May 2024. It is let go when the page is hidden | Sources disagree on the first iPhone version, 16.4 or 18.4 | Used |
| Accept the answer, then give the right one | D | trivia host guides, search summary only | none | Nothing about spoken scripts | Our own wording |

Strongest evidence against us: a phone may refuse, for example to save its battery, and a [WebKit report](https://bugs.webkit.org/show_bug.cgi?id=254545) says it failed in games saved to an iPhone's home screen. The game then plays on as before.

Our own test: a real browser gives the lock when a story opens. Not tried yet on a real phone.

## Older stories on the same day, 1 January 2027, quick
Question: should someone who finished today's story be able to play older ones the same day?
Answer: no, not yet. Older stories are kept for days without a new one. No source measured this directly.

| What | Grade | Source | Main point | Limits |
|---|---|---|---|---|
| A break from something nice makes it nicer | C | Quoidbach and Dunn, 2013 | 55 students: those who gave up chocolate for a week enjoyed it most afterwards | Chocolate, not games. Read a search summary only |
| The best-known daily game opened its past puzzles late, and only to subscribers | C | [TechCrunch, 7 May 2024](https://techcrunch.com/2024/05/07/nyt-games-wordle-archive-access-1000-past-puzzles/), read in full | More than 1,000 past puzzles by then | No numbers on whether players came back more |

Strongest evidence against us: the New York Times expects the archive to make its daily puzzle more engaging, and players who missed a day can catch up.
Not found: any game that published how many players came back before and after an archive.
Later: look again at about 60 stories, and then open only the days a player missed.

## What to say after a wrong answer, 2 January 2027, quick
Question: why do the lines after a wrong pick irritate, and what should come instead?
Answer: answer the pick in one line, say why it would not work, then tell the truth. No invented scene.

| What | Grade | Source (only search summaries were read) | Main point | Limits |
|---|---|---|---|---|
| Say why, not only that it is wrong | C | [Waterloo, 2019](https://uwaterloo.ca/memory-attention-cognition-lab/sites/default/files/uploads/files/smith2019.pdf) | Students liked an explained answer more than the bare right answer | Students, not players |
| A joke should belong to the subject | C | [Review of teaching with humour, 2025](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11814177/) | Jokes tied to the subject did better in some studies, others found no difference | Classrooms |

Strongest evidence against us: a [quiz app study, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8200521) found players enjoyed short and explained feedback equally.
Our own reason: before the truth came, a player sat through a tease, an invented scene and another tease, up to five times in a story.
Not found: any study about invented scenes after a wrong pick.

## Doing better than Wordle and Krillion, 2 January 2027, normal, kept small
Question: what is the right approach for one true story a day?
Answer: don't be a better puzzle. Be the story people retell. Make the share about the day's strangest question, not only the score.

| What | Grade | Source | Main point | Limits | Use |
|---|---|---|---|---|---|
| The shared result must be worth looking at | C | [Smithsonian, January 2022](https://www.smithsonianmag.com/smart-news/heres-why-the-word-game-wordle-went-viral-180979439/), read | 90 players in November, over 2 million by January. A games scholar credits the small shared chart | Opinion, not a test | Next |
| Losing must feel fair | C | Same article | Wordle's words were cut from about 13,000 to 2,500 known ones, or players would feel cheated | One game | Used: no silly wrong answers |
| Show what everybody else answered | C | [Krillion on Google Play](https://play.google.com/store/apps/details?id=com.inowios.krillion&hl=en_US), read in part | 7 questions a day, rare answers score more, then every answer the crowd gave. 50K+ downloads, 4.6 stars | The maker's own page | We have a small version. Needs players |
| Games help a news habit | C | [Twipe, June 2020](https://www.twipemobile.com/how-puzzles-play-essential-role-reader-engagement/), read in part | The Wall Street Journal found puzzles helped readers stay | A company that sells to publishers | Supports the idea |

Strongest evidence against us: Krillion already has streaks, past days, extra modes and no sign-up, and Wordle needs no new true story each day.
Not found: any study that measured what makes players of a daily game come back. One site says Krillion has 6 million players a day, without a source.
Our own test, not done yet: 10 people outside the family play three days. Count who comes back on day 3, and who tells the story to somebody.
