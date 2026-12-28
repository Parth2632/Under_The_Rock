// Used by .github/workflows/daily.yml.
//   node scripts/daily.mjs date                    prints the date to make, or nothing when the next two days are ready
//   node scripts/daily.mjs may-publish <date>      stops if the day has begun
import { readdirSync } from 'node:fs'
import { runnerImport } from 'vite'
const { module: { dateToMake, tooLate } } = await runnerImport('./maker/daily.ts')
const [command, date] = process.argv.slice(2)
if (command === 'date') {
  console.log(dateToMake(new Date(), readdirSync('public/days').map((f) => f.replace('.json', ''))) ?? '')
} else if (command === 'may-publish') {
  if (tooLate(date, new Date())) throw new Error(`${date} has already begun, so it is not published. The backup day plays.`)
  console.log(`${date} may be published.`)
} else throw new Error('Use: date, or may-publish <date>')
