import { BANNED } from './banned'

/** Real people were hurt, so nobody plays these for points: rape, terror, murder, war, disaster. A fixed rule (Parth, 29 December 2026). */
export const SAD = /\b(dead|die|dies|died|dying|death|deaths|deadly|kill|killed|killing|murder\w*|attack|attacks|war|troops|militar\w*|ceasefire|humanitarian|wars|conflict|terror\w*|blast|crash\w*|shoot\w*|assassin\w*|tragedy|famine|hunger|starv\w*|rape\w*|rapists?|molest\w*|sexual\w*|harass\w*|stalk\w*|lynch\w*|bomb|bombs|bombings?|traffick\w*|kidnap\w*|abducted|stabb\w*|beheading|pogrom|abuse\w*|assault\w*|violence|victims?|martyr\w*|condol\w*|mourn\w*|suicide|refugees?|genocide|massacre|hostage|ebola|outbreak|cyclones?|typhoons?|casualt\w*|floods?|flooding|earthquakes?|landslides?|tsunami|riot\w*|cancer|funeral|puss\w*|lesbian|gay|bisexual|transgender|drag queen|epstein|disaster|collapse|crush|strikes on|intervention|warfare|blockade|flotilla|nuclear weapons?|escort|sex\w*|porn\w*|nude)\b/i
/** Handled with care, so left to a person. */
export const CARE = /\b(caste|castes|tribes?|tribal|religio\w*|minorit\w*|untouchab\w*|anglo-indian|elections?|politic\w*|minister|parliament|senator|president|temple|torrents?|pirac\w*|pirated?|betting|casino|scientology|prime minister|protests?|scams?|mosque|church|hindu\w*|muslim\w*|islam\w*|christian\w*|sikh\w*|divorc\w*|affair)\b/i
/** The first word that keeps a text out of the game, or null. */
export const touchy = (text: string): string | null => (SAD.exec(text) ?? CARE.exec(text) ?? BANNED.exec(text))?.[0] ?? null
