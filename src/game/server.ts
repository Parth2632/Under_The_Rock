/** The server said no, so asking again won't help. */
export class Refused extends Error {
  constructor(readonly status: number) { super(String(status)) }
}

export const WAITS = [2000, 6000] // ms, between tries
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** One call to our own server. It never waits longer than `limit`. */
export async function ask(get: typeof fetch, path: string, { limit = 3000, ...init }: RequestInit & { limit?: number } = {}): Promise<unknown> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), limit)
  try {
    const res = await get(`/api/v1${path}`, { ...init, signal: stop.signal })
    if (res.ok) return res.status === 204 ? null : await res.json()
    throw res.status >= 500 || res.status === 429 ? new Error(String(res.status)) : new Refused(res.status)
  } finally { clearTimeout(timer) }
}

export const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
