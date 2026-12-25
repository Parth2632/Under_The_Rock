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
