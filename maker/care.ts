import { BANNED } from '../src/day/banned'

/** No jokes about harm or loss, so these stories never reach the writer. */
export const SAD = /\b(dead|dies|died|death|deaths|deadly|kill|killed|killing|murder\w*|attack|attacks|war|troops|militar\w*|ceasefire|humanitarian|wars|conflict|terror\w*|blast|crash\w*|shoot\w*|assassin\w*|tragedy|famine|hunger|starv\w*|rape\w*|abuse\w*|assault\w*|violence|victims?|martyr\w*|condol\w*|mourn\w*|suicide|refugees?|genocide|massacre|hostage|ebola|outbreak|cyclones?|typhoons?|casualt\w*|floods?|flooding|earthquakes?|landslides?|tsunami|riot\w*|cancer|funeral|puss\w*|lesbian|gay|bisexual|transgender|drag queen|epstein|disaster|collapse|escort|sex\w*|porn\w*|nude)\b/i
/** Handled with care, so left to a person. */
export const CARE = /\b(caste|castes|tribes?|tribal|religio\w*|minorit\w*|untouchab\w*|anglo-indian|elections?|politic\w*|minister|parliament|senator|president|temple|torrents?|pirac\w*|pirated?|betting|casino|mosque|church|hindu\w*|muslim\w*|islam\w*|christian\w*|sikh\w*|divorc\w*|affair)\b/i
/** The first word that keeps a text out of the game, or null. */
export const touchy = (text: string): string | null => (SAD.exec(text) ?? CARE.exec(text) ?? BANNED.exec(text))?.[0] ?? null
