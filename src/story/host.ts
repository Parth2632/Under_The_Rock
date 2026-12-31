import type { Lang } from './words'

/* The narrator answers what the player really did. The lines belong to no story, so each is recorded once.
   Praise is only for a right choice, a tease is only about the choice, and a line is never used twice in one story.
   Shouts such as "Arre re re!" are fun once and tiring after that, so a story gets two at most, and never the same one. */
type When = 'first' | 'right' | 'back' | 'two' | 'three' | 'four' | 'five' | 'miss' | 'broke' | 'again' | 'lost'
/** How the player answered: at once, or after a long think. */
type Pace = 'quickRight' | 'quickWrong' | 'slowRight' | 'slowWrong'
type Bank = Record<When | Pace, string[]> & { /** Said before the first scene: the first story of a day, then the others. */ open: [string, string]; /** When ten seconds are left, once in a story. */ hurry: string[]; hear: [upTo: number, line: string][]; /** Said before the scene of a choice that never happened, when the player decided it. */ yours: string[]; /** The same, also when it was only a guess about somebody else. */ supposed: string[]; /** Said after the full news, so a story ends instead of stopping. The sources come right after it. */ close: string[]; /** Opens the next story, by how the one before it went. */ then: [upTo: number, line: string][]; /** What this game is, for someone who has never seen it: the title, then one line for each picture. */ how: string[]; /** Under the first choice of a new player. */ guide: [string]; hello: [upTo: number, line: string][]; /** The title of the last page, by how the whole day went. Two for each, so two days in a row can differ. */ end: [upTo: number, line: string][] }
export const HOST: Record<Lang, Bank> = {
  en: {
    open: ['True story. Today it happens to you.', 'This one is true too, and you are in it again.'],
    hurry: ['Ten seconds! What will it be?', 'Quick, pick one! Time is running out.', 'Still thinking? Time is almost up.'],
    first: ['Right! That really happened.', 'Good start! That is the true one.', 'Arre wah! The first one is right.', 'First ball, four runs! That is right.'],
    right: ['Yes, that is what happened.', 'Correct! I had hoped to trick you.', 'Right! What was in your tea this morning?', 'Exactly right. I am a little sad.'],
    back: ['There you are! That is right.', 'And you are back! Correct.', 'Shabash! This time you got it.', 'What a comeback! Correct.'],
    two: ['Two in a row! Who told you?', 'Right again! Not bad at all.', 'Kya baat hai! Exactly right.', 'Two in a row! Tell the neighbours.'],
    three: ['Three in a row! Were you there?', 'Three! Okay, now I am watching you.', 'Three! Now you ask the questions.'],
    four: ['Four in a row! Stop reading my notes.', 'Four! I am getting nervous.', 'Baap re! Four in a row.', 'Four! Did you print this news yourself?'],
    five: ['Five out of five! Take a bow.', 'All five! You can have my job.', 'All five! Sweets are on you today.'],
    miss: ['I wish! But really, this happened.', 'Good guess! But here is the real story.', 'I would watch that film! Now the real one.', 'That would be fun! But this really happened.', 'But what really happened was this.'],
    broke: ['There goes the streak! This really happened.', 'Oh, so close! This is what happened.', 'So close! But really, this happened.'],
    again: ['Caught again! Never mind, here is the truth.', 'Two wrong. I will whisper you the truth.', 'Fooled twice! But really, this happened.', 'I like this. But really, this happened.'],
    lost: ['Wrong again! That takes talent. Now the truth.', 'Your version is more fun! But this is true.', 'Start your own newspaper! It was this.'],
    quickRight: ['That was quick! You did not even blink.', 'So fast! Did you see this coming?'],
    quickWrong: ['What was the hurry? Let me finish the story.', 'You did not even wait for me! It was this.'],
    slowRight: ['You took your time, and you got it!', 'All that thinking paid off. Right!'],
    slowWrong: ['So much thinking, and I won! Now the truth.', 'You thought so hard! It was this.'],
    yours: ['Arre re re! If it were up to you, this would happen.', 'Oho! If it were up to you, this would happen.', 'Okay, boss! Let us do it your way.'],
    supposed: ['Hmm. In your version, it goes like this.', 'Good, good. Now watch your version.', 'All right, let us say it went like that.', 'Oho! Suppose you are right. Then this happens.', 'Fine, I believe you. Now look what happens.'],
    close: ['And that is the whole true story. Here is the proof:', 'That is how it really ended. Here is the proof:', 'All of it is true. Don’t trust me, open the links:'],
    then: [[1, 'I won the last one! Here is another true story.'], [3, 'That was a close fight! Here is another true story.'], [5, 'You won the last one! Now try this true story.']],
    how: ['Hello! Every story here really happened.', 'It happened to someone else. Today you are in their place.', 'You will see two pictures. Tap what you would do.', 'Then I will tell you what really happened.', 'At the end you get the full news. Two stories a day.'],
    guide: ['Tap the picture of what you would do.'],
    hear: [[0, 'Zero out of five! So let’s hear how it really went.'], [2, 'I tricked you a few times. Now let’s hear the whole story.'], [4, 'Well played. Now let’s hear the whole story.'], [5, 'You knew it all. Let’s hear the whole story anyway.']],
    hello: [[0.35, 'I tricked you a lot yesterday. Want revenge?'], [0.75, 'You did fine yesterday. Let’s see about today.'], [1, 'You were too good yesterday. Today I try harder.']],
    end: [[0.35, 'I won today! Better luck tomorrow.'], [0.35, 'You fell for so many. Lovely day!'], [0.75, 'That was a close fight today.'], [0.75, 'You caught me a few times today.'], [1, 'You won today. I am sulking.'], [1, 'You were too good today!']],
  },
  hi: {
    open: ['सच्ची कहानी है। आज आपके साथ होगी।', 'यह भी सच्ची है। फिर आपकी बारी!'],
    hurry: ['बस दस सेकंड! क्या सोचा?', 'जल्दी कीजिए, समय निकल रहा है!', 'अभी भी सोच रहे हैं? समय ख़त्म हो रहा है।'],
    first: ['सही! सच में यही हुआ था।', 'अच्छी शुरुआत! यही सच है।', 'अरे वाह! पहला ही जवाब सही।', 'पहली ही गेंद पर चौका! यही हुआ था।'],
    right: ['हाँ, यही हुआ था।', 'सही! मुझे लगा था, आप फँस जाएँगे।', 'सही! आज चाय अच्छी थी क्या?', 'बिल्कुल सही। मुझे थोड़ा दुख हुआ।'],
    back: ['ये हुई न बात! सही जवाब।', 'लो, आप वापस आ गए! सही।', 'शाबाश! इस बार सही पकड़ा।', 'वापसी हो तो ऐसी! सही जवाब।'],
    two: ['लगातार दो सही! किसने बताया?', 'फिर से सही! बढ़िया।', 'क्या बात है! बिल्कुल सही!', 'लगातार दो! पड़ोसियों को बता दीजिए।'],
    three: ['लगातार तीन! आप वहीं थे क्या?', 'तीन सही! अब मेरी नज़र आप पर है।', 'तीन सही! अब सवाल आप ही पूछिए।'],
    four: ['लगातार चार! मेरी पर्ची मत पढ़िए।', 'चार सही! अब मुझे डर लग रहा है।', 'बाप रे! लगातार चार सही।', 'चार सही! यह ख़बर आपने छापी थी क्या?'],
    five: ['पाँच में से पाँच! तालियाँ!', 'पाँचों सही! मेरी नौकरी आप ले लीजिए।', 'पाँचों सही! आज मिठाई आपकी तरफ़ से।'],
    miss: ['काश ऐसा होता! मगर असल में यह हुआ।', 'सोचा अच्छा था! पर असली बात सुनिए।', 'इस पर तो फ़िल्म बन जाए! पर अब सच सुनिए।', 'मज़ा आ जाता! मगर असल में यह हुआ।', 'मगर असल में हुआ कुछ और।'],
    broke: ['लो, सिलसिला टूट गया! असल में यह हुआ।', 'बस ज़रा सा चूके! मगर असल में यह हुआ।', 'इतना अच्छा चल रहा था! मगर असल में यह हुआ।'],
    again: ['फिर फँसे! कोई बात नहीं, सच सुनिए।', 'दो ग़लत! चलिए, चुपके से सच बता देती हूँ।', 'दो बार फँसे आप! मगर असल में यह हुआ।', 'मुझे मज़ा आ रहा है। मगर असल में यह हुआ।'],
    lost: ['फिर ग़लत! यह भी एक कला है। अब सच सुनिए।', 'आपकी कहानी ज़्यादा मज़ेदार है! पर सच सुनिए।', 'आप अपना अख़बार खोल लीजिए! मगर असल में यह हुआ।'],
    quickRight: ['इतनी जल्दी! पलक भी नहीं झपकाई।', 'फटाफट सही जवाब! पहले से पता था क्या?'],
    quickWrong: ['इतनी जल्दी क्या थी? पूरी बात तो सुनिए।', 'झट से जवाब, और झट से ग़लत! अब सच सुनिए।'],
    slowRight: ['आराम से सोचा, और सही पकड़ा!', 'इतना सोचना काम आ गया। सही!'],
    slowWrong: ['इतना सोचा, फिर भी मैं जीत गई! अब सच सुनिए।', 'इतनी देर सोचा, फिर भी फँस गए! असल में यह हुआ।'],
    yours: ['अरे रे रे! अगर आपकी चलती, तो यह होता।', 'ओहो! अगर आपकी चलती, तो यह होता।', 'जो हुक्म! चलिए, आपकी ही चलाते हैं।'],
    supposed: ['हम्म। आपकी कहानी में तो यह होता।', 'अच्छा जी! मान लीजिए, ऐसा ही हुआ।', 'ओहो! चलिए, आपकी बात मान लेते हैं।', 'ठीक है, आप सही। अब आगे देखिए।', 'मान लिया! फिर तो यह होता।'],
    close: ['तो यह थी पूरी सच्ची कहानी। सबूत यहाँ है:', 'असल में कहानी यहाँ ख़त्म हुई। सबूत यहाँ है:', 'सब सच है। यक़ीन न हो, तो लिंक खोलकर देखिए:'],
    then: [[1, 'पिछली कहानी में मैं जीत गई! अब दूसरी सच्ची कहानी सुनिए।'], [3, 'पिछली कहानी में कड़ी टक्कर थी! अब दूसरी सच्ची कहानी सुनिए।'], [5, 'पिछली कहानी आप जीत गए! अब इस सच्ची कहानी में देखते हैं।']],
    how: ['नमस्ते! यहाँ हर कहानी सच में हुई है।', 'हुई किसी और के साथ थी। आज उसकी जगह आप हैं।', 'दो तस्वीरें दिखेंगी। आप जो करते, उसे छुएँ।', 'फिर मैं बताऊँगी कि असल में क्या हुआ।', 'आख़िर में पूरी ख़बर। रोज़ दो कहानियाँ।'],
    guide: ['आप जो करते, उसकी तस्वीर छुएँ।'],
    hear: [[0, 'पाँच में से ज़ीरो! चलिए, सुनते हैं असल में क्या हुआ।'], [2, 'कुछ जगह आप फँस गए। अब पूरी कहानी सुनते हैं।'], [4, 'बहुत बढ़िया खेले। अब पूरी कहानी सुनते हैं।'], [5, 'आपको तो सब पता था। फिर भी, पूरी कहानी सुनते हैं।']],
    hello: [[0.35, 'कल आप ख़ूब फँसे। आज बदला लेंगे?'], [0.75, 'कल आप अच्छा खेले। आज देखते हैं।'], [1, 'कल तो आप छा गए। आज मैं नहीं छोड़ूँगी।']],
    end: [[0.35, 'आज मैं जीत गई! कल फिर आइए।'], [0.35, 'आज आप ख़ूब फँसे। मज़ा आ गया!'], [0.75, 'आज कड़ी टक्कर थी।'], [0.75, 'आज कुछ जगह आपने मुझे पकड़ लिया।'], [1, 'आज आप जीत गए। मैं नाराज़ हूँ।'], [1, 'आज तो आप छा गए!']],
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
    // A wrong answer has had its shout already, before the scene (see `lead`).
    const may = rights[n - 1] && shouts < MOST_SHOUTS, want = may && (seed + n) % 2 === 0, calm = free.filter((l) => may || !SHOUT.test(l)), spoken = calm.filter(can)
    used.push(spoken.find((l) => SHOUT.test(l) === want) ?? spoken[0] ?? calm[0] ?? '')
  }
  return used.at(-1) ?? ''
}
/** Whether a question asks what the player does. "What will the monkey do?" is only a guess, so "if it were up to you" would make no sense there. */
export const isYours = (ask?: string): boolean => !!ask && (/\b(will|do|would|did) you\b/i.test(ask) ? !/\bhow (long|much|many)\b/i.test(ask) : /(^|\s)आप\s/.test(ask))
/** What the narrator says before the scene of a choice that never happened. Every wrong answer in a story gets another one. `yours` says which questions were the player's own decision. */
export function lead(picks: number[], reals: number[], id: string, lang: Lang, can: (line: string) => boolean = () => true, yours: boolean[] = []): string | undefined {
  const used: string[] = [], { yours: own, supposed } = HOST[lang], seed = id.length; let line: string | undefined
  picks.forEach((p, i) => {
    if (p < 0 || p === reals[i]) return
    // Its own decision gets the livelier lines first. A guess never gets them.
    const turned = supposed.map((_, k) => supposed[(seed + k) % supposed.length]), all = [...(yours[i] ? own.map((_, k) => own[(seed + k) % own.length]) : []), ...turned]
    line = all.find((l) => can(l) && !used.includes(l)) ?? all.find(can); if (line) used.push(line)
  })
  return line
}
const QUICK = 2500, SLOW = 28_000
/** The narrator notices a very quick or a very slow answer. Not in the middle of a run, because those lines matter more. `ms` counts from the moment the choices were read. */
export function pace(ms: number, picks: number[], reals: number[], id: string, lang: Lang, can: (line: string) => boolean = () => true): string | undefined {
  const rights = picks.map((p, i) => p === reals[i]), last = rights.at(-1)
  if ((ms > QUICK && ms < SLOW) || !['first', 'right', 'back', 'miss', 'again'].includes(when(rights))) return undefined
  const bank = HOST[lang][`${ms <= QUICK ? 'quick' : 'slow'}${last ? 'Right' : 'Wrong'}`]
  return [bank[id.length % bank.length], ...bank].find(can)
}
/** The line that opens a story. `before` is how many were right in the story before it. */
export function opener(first: boolean, lang: Lang, before?: number, can: (line: string) => boolean = () => true): string {
  const line = before === undefined ? undefined : HOST[lang].then.find(([upTo]) => before <= upTo)?.[1]
  return !first && line && can(line) ? line : HOST[lang].open[first ? 0 : 1]
}
/** Said once in a story when the time is nearly up. */
export const hurry = (id: string, lang: Lang, can: (line: string) => boolean): string | undefined => { const all = HOST[lang].hurry, from = id.length % all.length; return [...all.slice(from), ...all.slice(0, from)].find(can) }
/** The line before the full story is read. */
export const invite = (n: number, lang: Lang): string => HOST[lang].hear.find(([upTo]) => n <= upTo)![1]
/** The line after the full story. */
export const closing = (id: string, lang: Lang, can: (line: string) => boolean = () => true): string => { const all = HOST[lang].close, from = id.length % all.length; return [...all.slice(from), ...all.slice(0, from)].find(can) ?? all[from] }
/** Said to someone who played yesterday. `share` is how many of yesterday's choices were right, from 0 to 1. */
export const greet = (share: number, lang: Lang): string => HOST[lang].hello.find(([upTo]) => share <= upTo)![1]
/** The title of the last page. The same day always says the same. */
export function goodbye(share: number, date: string, lang: Lang, can: (line: string) => boolean = () => true): string {
  const upTo = HOST[lang].end.find(([most]) => share <= most)![0], lines = HOST[lang].end.filter(([most]) => most === upTo).map(([, line]) => line), first = Number(date.slice(-2)) % 2 || 0
  return [lines[first], lines[1 - first]].find(can) ?? lines[first]
}
