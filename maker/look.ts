import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'vite'
import type { StoryFile } from '../src/story/types'

/* A robot plays a new story in the real game before anybody else can: every screen, on small and big phones and a laptop, in all three languages.
   Code measures where everything is. No AI looks at the pictures: in a 2026 test (UI-Lens, CVPR) ten of them were poor at seeing text that is cut or covered. */
export const SCREENS = [[320, 568], [360, 640], [390, 844], [844, 390], [1366, 768]] as const
export const LOOKS = ['en', 'hi', 'roman'] as const
/** Runs inside the page and says what is wrong with what can be seen right now. It must not use anything from outside itself. */
export function faults(look: string): string[] {
  type Side = { left: number; top: number; right: number; bottom: number }
  const bad: string[] = [], W = innerWidth, H = innerHeight
  const box = (e: Element) => e.getBoundingClientRect(), seen = (e: Element) => { // not what is faded out, or still on its way
    const r = box(e); let shown = 1
    for (let up: Element | null = e; up; up = up.parentElement) { shown *= Number(getComputedStyle(up).opacity); if (up.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(Number(a.effect?.getComputedTiming().endTime)))) return false }
    return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' && shown > 0.3
  }
  const all = (q: string) => [...document.querySelectorAll(q)].filter(seen), name = (e: Element) => `"${(e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`
  const over = (a: Side, b: Side) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  const page = document.querySelector('.full'), text = document.querySelector('#root')?.textContent ?? ''
  const buttons = all('button, .btn'), lines = all('.low .head h2, .low .head p, .cards span, .say h1, .say p, .say small, .head h2, .head p, .told span, .two span, .btn, .src, .graph figcaption')
  for (const e of [...buttons, ...lines]) { const r = box(e); if (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2) bad.push(`${name(e)} is partly outside the screen`) }
  for (const e of lines) if (e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).display !== 'inline') bad.push(`${name(e)} is cut at the side`)
  for (const e of all('.sounds small')) { const r = document.createRange(); r.selectNodeContents(e); if (r.getBoundingClientRect().width > box(e.closest('button') ?? e).width - 4) bad.push(`${name(e)} does not fit in its button`) }
  if (page && page.scrollHeight > page.clientHeight + 2) bad.push('the page has to be scrolled')
  for (const e of all('.words, .two button, .btn')) if (e.scrollHeight > e.clientHeight + 6) bad.push(`${name(e)} does not fit in its box`)
  const apart = all('.words, .say > small, .two > button, .btn, .langs, .sounds button').filter((e, _, l) => !l.some((o) => o !== e && o.contains(e)))
  apart.forEach((a, i) => { for (const b of apart.slice(i + 1)) { const n = over(box(a), box(b)); if (n > 60 && !a.contains(b) && !b.contains(a) && !(a.closest('.two') && b.closest('.two'))) bad.push(`${name(a)} and ${name(b)} are on top of each other`) } })
  for (const e of all('.two:not(.wait) button, .btn')) if (box(e).height < 40) bad.push(`${name(e)} is too small for a finger`)
  if (look === 'roman' && /[\u0900-\u097f]/.test(text.replaceAll('हिन्दी', ''))) bad.push(`Hinglish shows Hindi letters: ${text.replaceAll('हिन्दी', '').match(/\S*[\u0900-\u097f]\S*/)?.[0]}`)
  if (look === 'hi') for (const e of all('.words h1, .words p, .two span')) if (!/[\u0900-\u097f]/.test(e.textContent ?? '')) bad.push(`${name(e)} is not in Hindi`)
  if (/\bundefined\b|\bNaN\b|\[object|\*/.test(text)) bad.push('a word of code is on the screen')
  const view = document.querySelector('canvas') as (HTMLCanvasElement & { dark?: () => boolean; heads?: () => number[][]; things?: () => [number, number, number, number, string, boolean][] }) | null
  if (view && !page) {
    const plates = all('.words, .say > small').map((e) => box(e))
    for (const [x, y, w, h] of view.heads?.() ?? []) {
      const head = { left: x, top: y, right: x + w, bottom: y + h }, shown = over(head, { left: 0, top: 0, right: W, bottom: H }) / (w * h)
      if (plates.some((p) => over(p, head) > w * h * 0.12)) bad.push("the words cover somebody's face")
      if (shown > 0.05 && shown < 0.8) bad.push('somebody is cut by the edge of the screen')
    }
    const things = (view.things?.() ?? []).map(([x, y, w, h, art, front]) => ({ left: x, top: y, right: x + w, bottom: y + h, size: w * h, art, front }))
    things.forEach((a, i) => { for (const b of things.slice(i + 1)) if (!a.front && !b.front && over(a, b) > Math.min(a.size, b.size) * 0.35) bad.push(`"${b.art}" stands on top of "${a.art}"`) })
    for (const [x, y, w, h] of view.heads?.() ?? []) for (const a of things) if (a.front && over(a, { left: x, top: y, right: x + w, bottom: y + h }) > w * h * 0.35) bad.push(`"${a.art}" covers somebody's face`)
    const { width, height } = view, dots = view.getContext('2d')!.getImageData(0, 0, width, height).data, colours = new Set<number>()
    for (let i = 0; i < dots.length; i += 4 * 37) colours.add((dots[i] << 16) | (dots[i + 1] << 8) | dots[i + 2])
    if (colours.size < 8) bad.push(view.dark?.() ? 'the picture stays dark' : 'the picture is empty')
  }
  const cards = all('.two:not(.wait) button i').map((e) => getComputedStyle(e).backgroundImage)
  if (cards.length === 2 && (cards[0] === cards[1] || cards.some((c) => !c.includes('url(')))) bad.push('the two answers have the same picture')
  for (const i of document.querySelectorAll('img')) if (i.complete && !i.naturalWidth) bad.push('a picture is missing')
  return [...new Set(bad)]
}

const BROWSERS = [process.env.CHROME ?? '', '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/google/chrome/chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
const CLOSED = 'The browser closed while the robot was playing'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Reply = Record<string, unknown> & { sessionId?: string }
/** A browser without a window, driven over its own debugging port, so no extra package is needed. */
async function openBrowser() {
  const path = BROWSERS.find((b) => b && existsSync(b)); if (!path) throw new Error('No browser was found to test the screens with')
  const home = mkdtempSync(`${tmpdir()}/look-`)
  const app = spawn(path, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--mute-audio', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const url = await new Promise<string>((done, fail) => { let said = ''; const late = setTimeout(() => fail(new Error('The browser did not start')), 20_000); app.on('error', fail); app.stderr.on('data', (d: Buffer) => { said += d; const at = said.match(/ws:\/\/\S+/); if (at) { clearTimeout(late); done(at[0]) } }) })
  const line = new WebSocket(url); await new Promise((r, fail) => { line.onopen = r; line.onerror = () => fail(new Error('The browser does not answer')) })
  let n = 0; const wait = new Map<number, [(v: Reply) => void, (e: Error) => void]>(), errors = new Map<string, string[]>()
  line.onmessage = (e) => {
    const m = JSON.parse(String(e.data)) as { id?: number; result?: Reply; error?: { message: string }; method?: string; sessionId?: string; params?: { exceptionDetails?: { text?: string; exception?: { description?: string } } } }
    if (m.id) { const [ok, no] = wait.get(m.id)!; wait.delete(m.id); if (m.error) no(new Error(m.error.message)); else ok(m.result!) }
    else if (m.method === 'Runtime.exceptionThrown') errors.get(m.sessionId!)?.push((m.params?.exceptionDetails?.exception?.description ?? m.params?.exceptionDetails?.text ?? '').split('\n')[0])
  }
  // A browser that closed is not a frozen story. The robot then says it could not look, and the story is played again another time.
  let gone = false; line.onclose = () => { gone = true; for (const [, no] of wait.values()) no(new Error(CLOSED)); wait.clear() }
  const send = (method: string, params: object = {}, sessionId?: string) => new Promise<Reply>((ok, no) => { if (gone) { no(new Error(CLOSED)); return } wait.set(++n, [ok, no]); line.send(JSON.stringify({ id: n, method, params, ...(sessionId && { sessionId }) })) })
  return {
    async tab() { // each has its own saved data, like a different phone
      const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      const s = sessionId!, mine: string[] = []; errors.set(s, mine)
      await Promise.all([send('Page.enable', {}, s), send('Runtime.enable', {}, s), send('Emulation.setFocusEmulationEnabled', { enabled: true }, s)])
      return { errors: mine, send: (m: string, p: object = {}) => send(m, p, s), js: async <T>(x: string) => { const r = await Promise.race([send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, s), sleep(FROZEN_MS).then(() => { throw new Error(FROZE) })]) as { result?: { value: T } }; return r.result?.value as T } }
    },
    async close() { try { await Promise.race([send('Browser.close'), sleep(2000)]) } catch { /* already gone */ } line.close(); app.kill(); await sleep(300); try { rmSync(home, { recursive: true, force: true, maxRetries: 3 }) } catch { /* Windows lets go of it later */ } },
  }
}
type Tab = Awaited<ReturnType<Awaited<ReturnType<typeof openBrowser>>['tab']>>

/** Waits until nothing that comes in is still on its way, so a slow computer never measures too early. */
const STILL = 'document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,120))).then(()=>Promise.race([new Promise(r=>setTimeout(r,3000)),Promise.all(document.getAnimations().filter(a=>Number.isFinite(Number(a.effect?.getComputedTiming().endTime))).map(a=>a.finished.catch(()=>{})))])).then(()=>new Promise(r=>setTimeout(r,60)))'
export interface Fault { where: string; what: string }
/** A page that answers nothing for this long is frozen. */
const FROZEN_MS = 12_000, FROZE = 'the game froze'
const LATE_MS = 25_000, AT_ONCE = 8
/** Plays one story from the first page to the end of the day, always with the wrong answer, so every scene is seen. */
async function playUntilFrozen(t: Tab, url: string, { story, look, size: [w, h], plant }: Job, shots?: string): Promise<Fault[]> {
  const id = story.id, reals = story.moments.map((m) => m.real)
  const out: Fault[] = [], screen = `${w}x${h} ${look}`; let last = Date.now(), moving: string[] = [], pictured = 0
  const add = async (where: string, what: string[]) => { for (const x of what) if (!out.some((f) => f.what === x && f.where === `${screen}, ${where}`)) out.push({ where: `${screen}, ${where}`, what: x }); if (what.length && shots && pictured++ < 2) writeFileSync(`${shots}/${id}-${w}x${h}-${look}-${pictured}.png`, Buffer.from((await t.send('Page.captureScreenshot', { format: 'png' })).data as string, 'base64')) }
  const check = async (where: string) => { await t.js(STILL); await add(where, await t.js<string[]>(`(${faults})(${JSON.stringify(look)})`)) }
  await t.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 || h < 480 })
  await t.send('Page.navigate', { url: `${url}privacy.html` }); await sleep(150)
  await t.js(`localStorage.clear();localStorage.setItem('utr:lang','${look}');localStorage.setItem('utr:aloud','off');localStorage.setItem('utr:how','1')`)
  await t.send('Page.navigate', { url: `${url}?story=${id}${plant ? `&plant=${plant.name}` : ''}` })
  for (let done = -1, step = ''; ;) {
    if (plant && out.some((f) => f.what.includes(plant.caught))) break
    const now = await t.js<string>(`(()=>{if(document.querySelector('.homepage .cards'))return 'home';const f=document.querySelector('.full');if(f)return f.matches('.dayend')?'end':f.matches('.how')?'how':'news';const q=document.querySelector('.two:not(.wait)');if(q)return 'choice '+(document.querySelectorAll('.steps .past').length+1);return document.querySelector('.foot .btn')?'first page':document.querySelector('.say .words')?'scene':''})()`)
    if (now && now !== step) last = Date.now()
    if (Date.now() - last > LATE_MS) { await add(step || 'opening', ['the game stops here']); break }
    if (now === 'scene') { // a jump may touch the words for a moment, so only what stays is a fault. Going to another place is dark on purpose: two looks fell into that, and threw away a finished story (31 December 2026). A still page that is dark is a fault
      const seen = (await t.js<string[]>(`(${faults})(${JSON.stringify(look)})`)).filter((x) => !/^the picture stays dark|^somebody is cut|stands on top of|covers somebody/.test(x)); await add(`scene ${done + 1}`, seen.filter((x) => moving.includes(x))); moving = seen
      await t.js(`document.querySelector('.tale')?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await sleep(70)
    } else if (now && now !== step) {
      await check(now)
      // An album of every still screen, for whoever wants to look at a new story.
      if (shots && w === 360 && look === 'en') writeFileSync(`${shots}/${id}-album-${now.replace(' ', '-')}.png`, Buffer.from((await t.send('Page.captureScreenshot', { format: 'png' })).data as string, 'base64'))
      if (now === 'end') break
      if (now.startsWith('choice')) { done = Number(now.slice(7)); await t.js(`document.querySelectorAll('.two button')[${1 - reals[done - 1]}].click()`) }
      else await t.js(`document.querySelector('.foot .btn, .full > .btn, .homepage .ends .btn')?.click()`)
    } else await sleep(60)
    if (now) step = now
  }
  if (t.errors.length) await add('the whole game', t.errors.splice(0).map((e) => `an error in the code: ${e.slice(0, 120)}`))
  return out
}

/** A fault made on purpose, and the words it must be caught with. */
export interface Plant { name: string; caught: string; look?: string; css?: string; js?: string; story?: (s: StoryFile) => void }
interface Job { story: StoryFile; look: string; size: readonly [number, number]; plant?: Plant }
/** Plays each job in the real game, except that the day it opens has only this story, straight from memory. So a bad story is never saved. */
async function playAll(jobs: Job[], root: string, shots?: string, atOnce = AT_ONCE): Promise<Fault[][]> {
  if (shots) mkdirSync(shots, { recursive: true })
  const asked = (address = '') => { const q = new URL(address, 'http://x').searchParams, id = q.get('story'), plant = q.get('plant') ?? undefined; return jobs.find((j) => j.story.id === id && j.plant?.name === plant) }
  const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, plugins: [{
    name: 'one-story',
    transformIndexHtml: (html, { originalUrl }) => { const p = asked(originalUrl)?.plant; return p ? html.replace('</body>', `<style>${p.css ?? ''}</style><script>${p.js ?? ''}</script></body>`) : html },
    configureServer: (s) => { s.middlewares.use((q, r, next) => {
      const day = q.url?.match(/\/tales\/([\d-]+)\.json/)?.[1], story = q.url?.match(/\/stories\/([a-z0-9-]+)\.json/)?.[1], job = asked(q.headers.referer)
      if (!job || !(day || story === job.story.id)) { next(); return }
      r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(day ? { date: day, stories: [job.story.id] } : job.story))
    }) },
  }] })
  const found: Fault[][] = jobs.map(() => []), left = jobs.map((_, i) => i); let browser: Awaited<ReturnType<typeof openBrowser>> | undefined
  try {
    await server.listen(); browser = await openBrowser()
    await Promise.all(Array.from({ length: Math.min(atOnce, jobs.length) }, async () => { let t = await browser!.tab(); for (let i = left.shift(); i !== undefined; i = left.shift()) { const j = jobs[i]; try { found[i] = await playUntilFrozen(t, server.resolvedUrls!.local[0], j, shots) } catch (e) { if ((e as Error).message !== FROZE) throw e; found[i] = [{ where: `${j.size.join('x')} ${j.look}`, what: FROZE }]; t = await browser!.tab() } } }))
  } finally { await browser?.close(); await server.close() }
  return found
}
/** Everything that is wrong with a story on any screen. An empty list means it may be published. It throws when it could not look. */
export async function lookAt(story: StoryFile, { root = '.', shots, screens = SCREENS as readonly (readonly [number, number])[], looks = LOOKS as readonly string[] }: { root?: string; shots?: string; screens?: readonly (readonly [number, number])[]; looks?: readonly string[] } = {}): Promise<Fault[]> {
  if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(`${shots}/${story.id}-story.json`, JSON.stringify(story, null, 1)) } // a refused story can still be read
  const jobs: Job[] = screens.flatMap((size) => looks.map((look) => ({ story, size, look }))), first = await playAll(jobs, root, shots), again = jobs.filter((_, i) => first[i].length)
  if (!again.length) return []
  // One look is not enough to throw a story away: a busy machine froze all 15 screens of a good one (31 December 2026). A real fault is there the second time too, with less going on.
  return bothTimes(first.filter((f) => f.length), await playAll(again, root, shots, 3))
}
/** The faults seen both times on the same screen. */
export const bothTimes = (first: Fault[][], second: Fault[][]): Fault[] => first.flatMap((faults, i) => faults.filter((f) => second[i].some((g) => g.what === f.what)))

const always = (js: string) => `setInterval(()=>{${js}},40)`
/** One of every kind of fault the robot must see. */
export const PLANTS: Plant[] = [
  { name: 'words-on-face', caught: "cover somebody's face", css: '.say{top:150px!important}' },
  { name: 'cut-line', caught: 'outside the screen', css: '.say h1,.say p{white-space:nowrap!important;font-size:60px!important}' },
  { name: 'on-top', caught: 'on top of each other', css: '.foot{bottom:430px!important}' },
  { name: 'too-long', caught: 'does not fit in its box', css: '.two button{height:70px!important}.two span{font-size:40px!important}' },
  { name: 'tiny-button', caught: 'too small for a finger', css: '.foot .btn{height:22px!important;min-height:0!important;padding:0!important}' },
  { name: 'cut-label', caught: 'does not fit in its button', css: '.top .sound{width:40px!important;flex:none!important}' },
  { name: 'same-pictures', caught: 'the same picture', story: (s) => { s.moments[1].cards[1] = s.moments[1].cards[0] } },
  { name: 'cut-person', caught: 'cut by the edge', story: (s) => { s.start.snap.people = [...s.start.snap.people ?? [], { id: 'extra', look: 'farmer', x: 64 }] } },
  { name: 'piled-up', caught: 'stands on top of', story: (s) => { s.start.snap.things = [{ id: 'a1', art: 'cow', x: -34 }, { id: 'a2', art: 'television', x: -30 }] } },
  { name: 'thing-on-face', caught: "covers somebody's face", story: (s) => { s.start.snap.things = [{ id: 'a1', art: 'television', x: -9, y: -20, front: true }] } },
  { name: 'empty-picture', caught: 'the picture is empty', js: 'for(const k of ["fillRect","drawImage","fill","putImageData"])CanvasRenderingContext2D.prototype[k]=()=>{}' },
  { name: 'wrong-letters', look: 'roman', caught: 'shows Hindi letters', js: always('const p=document.querySelector(".words p,.words h1");if(p&&!p.dataset.x){p.dataset.x=1;p.append(" यह")}') },
  { name: 'left-in-english', look: 'hi', caught: 'is not in Hindi', js: always('const p=document.querySelector(".two span");if(p)p.textContent="A new day"') },
  { name: 'code-word', caught: 'a word of code', js: always('const p=document.querySelector(".words p,.words h1");if(p&&!p.dataset.x){p.dataset.x=1;p.append(" undefined")}') },
  { name: 'dead-buttons', caught: 'the game stops here', js: 'addEventListener("click",e=>{if(e.target.closest(".two"))e.stopImmediatePropagation()},true)' },
  { name: 'broken-code', caught: 'an error in the code', js: 'setTimeout(()=>{throw new Error("planted")},500)' },
  { name: 'frozen', caught: FROZE, js: 'addEventListener("click",e=>{if(e.target.closest(".two"))for(;;);},true)' },
  { name: 'refused-story', caught: 'the game stops here', story: (s) => { s.moments[2].choices[0] = 'far too long '.repeat(9) } },
]
/** Before the robot's word counts, it must find every planted fault, and nothing in a good story. Says what went wrong, or nothing. */
export async function examine(good: StoryFile, root = '.', plants = PLANTS): Promise<string[]> {
  const jobs: Job[] = [undefined, ...plants].map((plant) => { const story = structuredClone(good); plant?.story?.(story); return { story, look: plant?.look ?? 'en', size: [360, 640], plant } })
  const found = await playAll(jobs, root)
  return jobs.flatMap(({ plant }, i) => (plant ? (found[i].some((f) => f.what.includes(plant.caught)) ? [] : [`it missed the planted fault "${plant.name}"`]) : inShort(found[i]).map((x) => `it refused a good story: ${x}`)))
}
/** The same fault on many screens, said once. */
export const inShort = (f: Fault[]): string[] => [...new Set(f.map((x) => x.what))].map((what) => { const l = f.filter((x) => x.what === what); return `${what} (${l[0].where}${l.length > 1 ? `, and ${l.length - 1} more` : ''})` })
