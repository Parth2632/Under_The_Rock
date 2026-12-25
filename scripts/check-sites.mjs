// Checks that our official news sites open from this computer. It uses no keys, no AI, and saves nothing.
// Run: node scripts/check-sites.mjs
import { runnerImport } from 'vite'
const { module } = await runnerImport('./maker/reach.ts')
const now = new Date(Date.now() + 5.5 * 3600_000) // the date in India
const rows = await module.checkSites(fetch, now.getUTCMonth() + 1, now.getUTCDate())
for (const row of rows) console.log(process.env.GITHUB_ACTIONS ? module.note(row) : `${row.ok ? 'ok  ' : 'FAIL'} ${row.name}: ${row.says}`)
process.exitCode = rows.every((r) => r.ok) ? 0 : 1
