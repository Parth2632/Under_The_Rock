// Copies the cave drawing and its crack shapes out of the design prototype, unchanged.
// Run again only if the drawing changes: node scripts/extract-scene.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const design = readFileSync('design/reference/paper-cave.dc.html', 'utf8').replaceAll('\r\n', '\n')

const start = design.indexOf('<svg aria-hidden="true" width="390" height="844"')
const end = design.indexOf('</svg>', start) + '</svg>'.length
const scene = design.slice(start, end)

const cracksLine = design.split('\n').find((line) => line.startsWith('const CRACKS = '))
const cracks = JSON.parse(cracksLine.slice('const CRACKS = '.length).replace(/;\s*$/, ''))

writeFileSync('src/cave/scene.svg.txt', scene + '\n')
writeFileSync('src/cave/cracks.json', JSON.stringify(cracks) + '\n')

const count = (name) => scene.split(`data-${name}=`).length - 1
console.log(`${cracks.length} crack shapes, ${count('crack')} crack paths, ${count('shard')} wall pieces, ${count('sprout')} flowers`)
