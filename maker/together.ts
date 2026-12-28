import { askAll, BadReply } from './ask'

type Ask = typeof askAll
type Args = Parameters<Ask>
interface Waiting { args: Args; done: (v: Awaited<ReturnType<Ask>>) => void; failed: (e: unknown) => void }

/**
 * Runs the same work for every question at once, and sends their questions to the AI in shared requests.
 * Gemini's best free model takes 20 requests a day (seen in its own refusal, 28 December 2026), so one request per question can never make a day.
 * Whoever asks waits until everybody else is waiting or finished. Then all who ask for the same job go together, `most` at a time: playing as 12 people needs a request of its own.
 * Measured on 28 December: Gemini's spare gave 39 different answers of 55 for one question alone, and 22 to 35 of 48 for each of four together.
 * A batch with a broken reply is halved, so one odd question can't spoil the others.
 */
export async function together<T>(work: ((ask: Ask) => Promise<T>)[], most: (rules: string) => number = () => 4, send: Ask = askAll): Promise<T[]> {
  let busy = work.length, sending = false
  const waiting: Waiting[] = []
  const batch = async (group: Waiting[]): Promise<void> => {
    const [rules, schema, , ...rest] = group[0].args
    try {
      const answer = await send(rules, schema, group.flatMap((w) => w.args[2]), ...rest)
      const byId = new Map(answer.replies.map((r) => [r.id, r]))
      for (const w of group) w.done({ ...answer, replies: w.args[2].map((i) => byId.get(i.id)!) })
    } catch (e) {
      if (!(e instanceof BadReply) || group.length === 1) { for (const w of group) w.failed(e); return }
      const half = Math.ceil(group.length / 2)
      await batch(group.slice(0, half))
      await batch(group.slice(half))
    }
  }
  const flush = async () => {
    if (sending) return
    sending = true
    while (waiting.length && waiting.length >= busy) {
      const [first] = waiting
      const group = waiting.filter((w) => w.args[0] === first.args[0]).slice(0, most(first.args[0]))
      for (const w of group) waiting.splice(waiting.indexOf(w), 1)
      busy -= group.length // they aren't waiting any more, but can't ask again until they have their reply
      await batch(group)
      busy += group.length
      await new Promise((r) => setTimeout(r)) // lets them go on to their next question
    }
    sending = false
  }
  const ask: Ask = (...args) => new Promise((done, failed) => { waiting.push({ args, done, failed }); void flush() })
  return Promise.all(work.map((w) => w(ask).finally(() => { busy--; void flush() })))
}
