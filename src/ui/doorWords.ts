import { romanAll, type Look } from '../story/words'

/* The words around signing in and the streak, in both languages. */
const en = {
  sign: 'Sign in to play', free: 'That was the free story. Sign in to play the next one and keep your streak.',
  inApp: "Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari, where the day starts again.", inAppShort: "Google doesn't allow sign-in inside this app. Open this page in Chrome or Safari.",
  signing: 'Signing you in…', failed: "That didn't work. Try again.", failedSafe: "That didn't work. Your streak is still safe on this device.", noGoogle: "Google's sign-in didn't open. Check your connection, or try this page in Chrome or Safari.", noGoogleShort: "Google's sign-in didn't open here. Try this page in Chrome or Safari.",
  byHand: (link: string) => `Open this in Chrome or Safari: ${link}`, ended: 'You were signed out on this device. That happens when you sign in on another one. Your progress is still here.', endedShort: 'You were signed out on this device. That happens when you sign in on another one. Your streak is still here.',
  retry: 'Try again', copied: 'Copied', copy: 'Copy the link', stay: 'You stay signed in here until you sign in on another device.', keep: "We keep the dates you played. We don't keep your name, email or photo.", privacy: 'Privacy',
  noServer: "We can't reach the server, so nothing changed. Try again in a minute.", apart: "The streak that was here belongs to another account, so it's kept apart. This is yours.", saved: 'Your streak is saved to your account.', unsaved: "Today isn't saved to your account yet. It will be next time you open the game online.",
  keepStreak: 'Keep your streak', out: 'Sign out', del: 'Delete my data', lose: 'Changing phones or clearing your browser would lose your streak.', other: 'Played on another phone?', again: 'Sign in again', toKeep: 'Sign in to keep it', in: 'Sign in', notNow: 'Not now',
  outAsk: 'Your streak will leave this device and stay in your account.', outYes: 'Yes, sign out', outNo: 'Stay signed in', outBusy: 'Signing you out…', outDone: 'Signed out. Sign in again to bring your streak back.',
  delAsk: "This deletes your days from our server and signs you out everywhere. It can't be undone. The streak on this device stays.", delYes: 'Yes, delete it', delNo: 'Keep it', delBusy: 'Deleting…', delDone: 'Deleted from our server. The streak on this device is still here.',
  starts: 'Your streak starts today. You can miss one day in seven.', streak: 'Your streak', days: (n: number) => `${n}-day streak`, missed: (day: string) => `You missed ${day}. The rock forgives one day in seven.`, canMiss: 'You can miss one day in seven and keep it.',
  played: 'played', forgiven: 'missed, and forgiven', paused: 'no game', away: 'not played', account: 'Your account', tomorrow: (what: string) => `Tomorrow: ${what}`, soon: (h: number, m: number) => (h ? `Next stories in ${h} h ${m} min` : `Next stories in ${m} min`),
}
export type DoorWords = typeof en
const hi: DoorWords = {
  sign: 'खेलने के लिए साइन इन करें', free: 'यह कहानी मुफ़्त थी। अगली कहानी के लिए साइन इन करें। आपके खेले हुए दिन भी सँभाले जाएँगे।',
  inApp: 'इस ऐप के अंदर गूगल साइन इन नहीं होता। यह पेज Chrome या Safari में खोलें। वहाँ खेल शुरू से चलेगा।', inAppShort: 'इस ऐप के अंदर गूगल साइन इन नहीं होता। यह पेज Chrome या Safari में खोलें।',
  signing: 'साइन इन हो रहा है…', failed: 'नहीं हुआ। फिर कोशिश करें।', failedSafe: 'नहीं हुआ। आपके दिन इस फ़ोन पर सुरक्षित हैं।', noGoogle: 'गूगल साइन इन नहीं खुला। इंटरनेट देखें, या यह पेज Chrome या Safari में खोलें।', noGoogleShort: 'गूगल साइन इन यहाँ नहीं खुला। यह पेज Chrome या Safari में खोलें।',
  byHand: (link) => `इसे Chrome या Safari में खोलें: ${link}`, ended: 'आपने दूसरे फ़ोन पर साइन इन किया, इसलिए यहाँ साइन आउट हो गया। आपका खेल यहीं है।', endedShort: 'आपने दूसरे फ़ोन पर साइन इन किया, इसलिए यहाँ साइन आउट हो गया। आपके दिन यहीं हैं।',
  retry: 'फिर कोशिश करें', copied: 'कॉपी हो गया', copy: 'लिंक कॉपी करें', stay: 'दूसरे फ़ोन पर साइन इन करने तक आप यहाँ साइन इन रहेंगे।', keep: 'हम सिर्फ़ आपके खेले हुए दिन रखते हैं। नाम, ईमेल या फ़ोटो नहीं रखते।', privacy: 'प्राइवेसी',
  noServer: 'सर्वर से बात नहीं हुई, इसलिए कुछ नहीं बदला। एक मिनट बाद फिर कोशिश करें।', apart: 'यहाँ पहले वाले दिन किसी और अकाउंट के थे, इसलिए उन्हें अलग रखा है। ये आपके हैं।', saved: 'आपके दिन आपके अकाउंट में सेव हैं।', unsaved: 'आज का दिन अभी सेव नहीं हुआ। अगली बार इंटरनेट पर खेल खोलने से हो जाएगा।',
  keepStreak: 'अपने दिन सँभालें', out: 'साइन आउट', del: 'मेरा डेटा मिटाएँ', lose: 'फ़ोन बदलने पर आपके लगातार खेले दिन खो जाएँगे।', other: 'दूसरे फ़ोन पर खेलते थे?', again: 'फिर साइन इन करें', toKeep: 'साइन इन करके सँभालें', in: 'साइन इन', notNow: 'अभी नहीं',
  outAsk: 'आपके दिन इस फ़ोन से हट जाएँगे, पर अकाउंट में रहेंगे।', outYes: 'हाँ, साइन आउट', outNo: 'साइन इन रहें', outBusy: 'साइन आउट हो रहा है…', outDone: 'साइन आउट हो गया। फिर साइन इन करने पर आपके दिन लौट आएँगे।',
  delAsk: 'इससे हमारे सर्वर से आपके दिन मिट जाएँगे, और आप हर फ़ोन से साइन आउट हो जाएँगे। यह वापस नहीं हो सकता। इस फ़ोन पर आपके दिन रहेंगे।', delYes: 'हाँ, मिटाएँ', delNo: 'रहने दें', delBusy: 'मिटा रहे हैं…', delDone: 'सर्वर से मिट गया। इस फ़ोन पर आपके दिन अब भी हैं।',
  starts: 'आज आपका पहला दिन है। हफ़्ते में एक दिन छूट सकता है।', streak: 'आपके लगातार दिन', days: (n) => `लगातार ${n} दिन`, missed: (day) => `${day} छूट गया। कोई बात नहीं, हफ़्ते में एक दिन माफ़ है।`, canMiss: 'हफ़्ते में एक दिन छूट सकता है।',
  played: 'खेला', forgiven: 'छूटा, पर माफ़', paused: 'खेल नहीं था', away: 'नहीं खेला', account: 'आपका अकाउंट', tomorrow: (what) => `कल: ${what}`, soon: (h, m) => (h ? `अगली कहानियाँ ${h} घंटे ${m} मिनट में` : `अगली कहानियाँ ${m} मिनट में`),
}
export const DOOR: Record<Look, DoorWords> = { en, hi, roman: romanAll(hi) }
