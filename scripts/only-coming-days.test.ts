import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newsFirst, type TaleFile } from '../maker/picture'

const script = readFileSync('scripts/only-coming-days.sh', 'utf8'), bash = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
const tales: TaleFile[] = ['a', 'b', 'c', 'd'].map((s, i) => ({ date: `2027-01-0${i + 1}`, stories: [s], ...(i && { old: 'abc'[i - 1] }) }))
let root = ''
const put = (t: TaleFile) => writeFileSync(join(root, `public/tales/${t.date}.json`), JSON.stringify(t, null, 2)), git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, stdio: 'pipe' })
const passes = () => spawnSync(bash, ['check.sh', '2027-01-01'], { cwd: root }).status === 0
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'days-')); for (const d of ['public/tales', 'maker/facts']) mkdirSync(join(root, d), { recursive: true })
  writeFileSync(join(root, 'check.sh'), script); writeFileSync(join(root, 'maker/facts/x.json'), '{}'); tales.forEach(put); git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'x')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

test('major news that moves the coming days back can be saved', () => {
  expect(passes()).toBe(true)
  const moved = newsFirst(tales, 'big', '2027-01-01'); expect(moved.length).toBeGreaterThan(1); moved.forEach(put)
  expect(passes()).toBe(true)
}, 20_000)
test('today, a proven story and a lost story stop the save', () => {
  put({ date: '2027-01-01', stories: ['z'] }); expect(passes()).toBe(false); put(tales[0])
  writeFileSync(join(root, 'maker/facts/x.json'), '{"a":1}'); expect(passes()).toBe(false); writeFileSync(join(root, 'maker/facts/x.json'), '{}')
  put({ date: '2027-01-03', stories: ['z'], old: 'c' }); expect(passes()).toBe(false)
}, 20_000)
