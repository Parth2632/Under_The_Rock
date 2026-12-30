import type { Lang } from './words'

/* The narrator answers what the player really did. The lines belong to no story, so each is recorded once.
   Praise is only for a right choice, a tease is only about the choice, and a line is never used twice in one story.
   Shouts such as "Arre re re!" are fun once and tiring after that, so a story gets two at most, and never the same one. */
type When = 'first' | 'right' | 'back' | 'two' | 'three' | 'four' | 'five' | 'miss' | 'broke' | 'again' | 'lost'
/** How the player answered: at once, or after a long think. */
type Pace = 'quickRight' | 'quickWrong' | 'slowRight' | 'slowWrong'
type Bank = Record<When | Pace, string[]> & { /** Said before the first scene: the first story of a day, then the others. */ open: [string, string]; /** When ten seconds are left, once in a story. */ hurry: string[]; hear: [upTo: number, line: string][]; hello: [upTo: number, line: string][] }
export const HOST: Record<Lang, Bank> = {
  en: {
    open: ['True story. Today it happens to you.', 'This one is true too. You again!'],
    hurry: ['Ten seconds! What will it be?', 'Quick, pick one! Time is running out.', 'Still thinking? Time is almost up.'],
    first: ['Right! That really happened.', 'Good start! That is the true one.', 'Arre wah! The first one is right.'],
    right: ['Yes, that is what happened.', 'Correct! I had hoped to trick you.'],
    back: ['There you are! That is right.', 'And you are back! Correct.', 'Shabash! This time you got it.'],
    two: ['Two in a row! Who told you?', 'Right again! Not bad at all.', 'Kya baat hai! Exactly right.'],
    three: ['Three in a row! Were you there?', 'Three! Okay, now I am watching you.'],
    four: ['Four in a row! Stop reading my notes.', 'Four! I am getting nervous.', 'Baap re! Four in a row.'],
    five: ['Five out of five! Take a bow.', 'All five! You can have my job.'],
    miss: ['Nice idea. This is what happened.', 'I liked your plan. Here is the truth.', 'Bold! But no. This happened.', 'Arre re re re! It went like this.'],
    broke: ['And the streak is gone! It was this.', 'Oh, so close! This is what happened.', 'Uff! You were doing so well.'],
    again: ['Wrong again. I still believe in you.', 'Two wrong. We tell nobody. It was this.', 'Oho! Wrong again. Look what happened.'],
    lost: ['Wrong again! That takes talent.', 'Your version is more fun. It was this.'],
    quickRight: ['That was quick! You did not even blink.', 'So fast! Did you see this coming?'],
    quickWrong: ['So quick, so confident! But no.', 'You did not even wait for me! It was this.'],
    slowRight: ['You took your time, and you got it!', 'All that thinking paid off. Right!'],
    slowWrong: ['All that thinking, and I still won!', 'You thought so hard! It was this.'],
    hear: [[0, 'Zero out of five! So let’s hear how it really went.'], [2, 'I tricked you a few times. Now let’s hear the whole story.'], [4, 'Well played. Now let’s hear the whole story.'], [5, 'You knew it all. Let’s hear the whole story anyway.']],
    hello: [[0.35, 'I tricked you a lot yesterday. Want revenge?'], [0.75, 'You did fine yesterday. Let’s see about today.'], [1, 'You were too good yesterday. Today I try harder.']],
  },
  hi: {
    open: ['सच्ची कहानी है। आज आपके साथ होगी।', 'यह भी सच्ची है। फिर आपकी बारी!'],
    hurry: ['बस दस सेकंड! क्या सोचा?', 'जल्दी कीजिए, समय निकल रहा है!', 'अभी भी सोच रहे हैं? समय ख़त्म हो रहा है।'],
    first: ['सही! सच में यही हुआ था।', 'अच्छी शुरुआत! यही सच है।', 'अरे वाह! पहला ही जवाब सही।'],
    right: ['हाँ, यही हुआ था।', 'सही! मुझे लगा था, आप फँस जाएँगे।'],
    back: ['ये हुई न बात! सही जवाब।', 'लो, आप वापस आ गए! सही।', 'शाबाश! इस बार सही पकड़ा।'],
    two: ['लगातार दो सही! किसने बताया?', 'फिर से सही! बढ़िया।', 'क्या बात है! बिल्कुल सही!'],
    three: ['लगातार तीन! आप वहीं थे क्या?', 'तीन सही! अब मेरी नज़र आप पर है।'],
    four: ['लगातार चार! मेरी पर्ची मत पढ़िए।', 'चार सही! अब मुझे डर लग रहा है।', 'बाप रे! लगातार चार सही।'],
    five: ['पाँच में से पाँच! तालियाँ!', 'पाँचों सही! मेरी नौकरी आप ले लीजिए।'],
    miss: ['सोचा अच्छा था। पर हुआ यह।', 'आपका प्लान पसंद आया। सच यह है।', 'हिम्मत है! पर नहीं, हुआ यह।', 'अरे रे रे रे! हुआ तो यह था।'],
    broke: ['लो, सिलसिला टूट गया! हुआ यह।', 'अरे, बस ज़रा सा चूके! हुआ यह।', 'उफ़्फ़! इतना अच्छा चल रहा था।'],
    again: ['फिर ग़लत। मुझे अब भी भरोसा है।', 'दो ग़लत। किसी को नहीं बताएँगे।', 'ओहो! फिर चूक गए। देखिए क्या हुआ।'],
    lost: ['फिर ग़लत! यह भी एक कला है।', 'आपकी कहानी ज़्यादा मज़ेदार है। हुआ यह।'],
    quickRight: ['इतनी जल्दी! पलक भी नहीं झपकाई।', 'फटाफट सही जवाब! पहले से पता था क्या?'],
    quickWrong: ['इतनी जल्दी क्या थी! हुआ तो यह था।', 'जवाब झट से दिया, पर ग़लत निकला।'],
    slowRight: ['आराम से सोचा, और सही पकड़ा!', 'इतना सोचना काम आ गया। सही!'],
    slowWrong: ['इतना सोचा, फिर भी मैं जीत गई!', 'बड़ी देर सोचा आपने! पर हुआ यह।'],
    hear: [[0, 'पाँच में से ज़ीरो! चलिए, सुनते हैं असल में क्या हुआ।'], [2, 'कुछ जगह आप फँस गए। अब पूरी कहानी सुनते हैं।'], [4, 'बहुत बढ़िया खेले। अब पूरी कहानी सुनते हैं।'], [5, 'आपको तो सब पता था। फिर भी, पूरी कहानी सुनते हैं।']],
    hello: [[0.35, 'कल आप ख़ूब फँसे। आज बदला लेंगे?'], [0.75, 'कल आप अच्छा खेले। आज देखते हैं।'], [1, 'कल तो आप छा गए। आज मैं नहीं छोड़ूँगी।']],
  },
}
export const hostLines = (lang: Lang): string[] => Object.values(HOST[lang]).flat().map((x) => (typeof x === 'string' ? x : x[1]))

function when(rights: boolean[]): When {
  const last = rights.at(-1)!, before = rights.slice(0, -1); let run = 1
  while (run < rights.length && rights[rights.length - 1 - run] === last) run++
  if (last) return run >= 5 ? 'five' : run === 4 ? 'four' : run === 3 ? 'three' : run === 2 ? 'two' : !before.length ? 'first' : before.slice(-2).length === 2 && before.slice(-2).every((r) => !r) ? 'back' : 'right'
  return run >= 3 ? 'lost' : run === 2 ? 'again' : before.length >= 2 && before.slice(-2).every(Boolean) ? 'broke' : 'miss'
}
const SHOUT = /^(Arre|Shabash|Kya baat|Baap re|Uff|Oho|अरे|शाबाश|क्या बात|बाप रे|उफ़|ओहो)/, MOST_SHOUTS = 2
/** What the narrator says after the newest pick. The same picks in the same story always get the same line. `can` leaves out lines without a recording while the game is read aloud. */
export function react(picks: number[], reals: number[], id: string, lang: Lang, can: (line: string) => boolean = () => true): string {
  const rights = picks.map((p, i) => p === reals[i]), seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0), used: string[] = []
  for (let n = 1; n <= rights.length; n++) {
    const bank = HOST[lang][when(rights.slice(0, n))]
    const free = Array.from(bank, (_, i) => bank[(seed + i) % bank.length]).filter((l) => !used.includes(l)), shouts = used.filter((l) => SHOUT.test(l)).length
    const want = shouts < MOST_SHOUTS && (seed + n) % 2 === 0, calm = free.filter((l) => shouts < MOST_SHOUTS || !SHOUT.test(l)), spoken = calm.filter(can)
    used.push(spoken.find((l) => SHOUT.test(l) === want) ?? spoken[0] ?? calm[0] ?? '')
  }
  return used.at(-1) ?? ''
}
const QUICK = 2500, SLOW = 28_000
/** The narrator notices a very quick or a very slow answer. Not in the middle of a run, because those lines matter more. `ms` counts from the moment the choices were read. */
export function pace(ms: number, picks: number[], reals: number[], id: string, lang: Lang, can: (line: string) => boolean = () => true): string | undefined {
  const rights = picks.map((p, i) => p === reals[i]), last = rights.at(-1)
  if ((ms > QUICK && ms < SLOW) || !['first', 'right', 'back', 'miss', 'again'].includes(when(rights))) return undefined
  const bank = HOST[lang][`${ms <= QUICK ? 'quick' : 'slow'}${last ? 'Right' : 'Wrong'}`]
  return [bank[id.length % bank.length], ...bank].find(can)
}
/** The line that opens a story. */
export const opener = (first: boolean, lang: Lang): string => HOST[lang].open[first ? 0 : 1]
/** Said once in a story when the time is nearly up. */
export const hurry = (id: string, lang: Lang, can: (line: string) => boolean): string | undefined => { const all = HOST[lang].hurry, from = id.length % all.length; return [...all.slice(from), ...all.slice(0, from)].find(can) }
/** The line before the full story is read. */
export const invite = (n: number, lang: Lang): string => HOST[lang].hear.find(([upTo]) => n <= upTo)![1]
/** Said to someone who played yesterday. `share` is how many of yesterday's choices were right, from 0 to 1. */
export const greet = (share: number, lang: Lang): string => HOST[lang].hello.find(([upTo]) => share <= upTo)![1]
