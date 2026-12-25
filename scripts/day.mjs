// The steps behind "make tomorrow". Run: npm run day <command> <date>
import { runnerImport } from 'vite'
const { module } = await runnerImport('./maker/cli.ts')
await module.run(process.argv.slice(2))
