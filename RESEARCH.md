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
