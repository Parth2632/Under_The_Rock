import { BANNED } from '../src/day/banned'

/** No jokes about harm or loss, so these stories never reach the writer. */
export const SAD = /\b(dead|die|dies|died|dying|death|deaths|deadly|kill|killed|killing|murder\w*|attack|attacks|war|troops|militar\w*|ceasefire|humanitarian|wars|conflict|terror\w*|blast|crash\w*|shoot\w*|assassin\w*|tragedy|famine|hunger|starv\w*|rape\w*|abuse\w*|assault\w*|violence|victims?|martyr\w*|condol\w*|mourn\w*|suicide|refugees?|genocide|massacre|hostage|ebola|outbreak|cyclones?|typhoons?|casualt\w*|floods?|flooding|earthquakes?|landslides?|tsunami|riot\w*|cancer|funeral|puss\w*|lesbian|gay|bisexual|transgender|drag queen|epstein|disaster|collapse|crush|strikes on|intervention|warfare|blockade|flotilla|nuclear weapons?|escort|sex\w*|porn\w*|nude)\b/i
/** Handled with care, so left to a person. */
export const CARE = /\b(caste|castes|tribes?|tribal|religio\w*|minorit\w*|untouchab\w*|anglo-indian|elections?|politic\w*|minister|parliament|senator|president|temple|torrents?|pirac\w*|pirated?|betting|casino|scientology|prime minister|protests?|scams?|mosque|church|hindu\w*|muslim\w*|islam\w*|christian\w*|sikh\w*|divorc\w*|affair)\b/i
/** Words a story about a law or a court needs. */
const CIVIC = /\b(minister|parliament|president)\b/gi
/** Important news may be about laws, never about these: they can't be told without hurting someone or judging a person. */
const HOT = /\b(waqf|beef|cows?|hijab|conversions?|citizenship|separatis\w*|insurgen\w*|kashmir|borders?|protest\w*|agitation|encounter|scams?|scandal|fraud\w*|accused|arrest\w*|jail\w*|guilty|corrupt\w*|ayodhya|idgah|militants?|lgbt|adultery|allegations?|land grab|electoral|chori|governors?|the emergency|criminal|immigration|quotas?|abortion|surroga\w*|hate|illegal immigra\w*|disqualification)\b/i
/** The first word that keeps a text out of the game, or null. Important news may name Parliament, but no politician or party either. */
export const touchy = (text: string, big = false): string | null => (SAD.exec(text) ?? CARE.exec(big ? text.replace(CIVIC, '') : text) ?? (big ? HOT.exec(text) : null) ?? BANNED.exec(text))?.[0] ?? null
