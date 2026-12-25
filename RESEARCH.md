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
