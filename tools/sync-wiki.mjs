#!/usr/bin/env node
// Refresh the wiki's data from the game's own wiki build.
//   1. In the game repo: godot --headless --path . --script tools/wiki/build.gd
//   2. Here:             node tools/sync-wiki.mjs ../annals-of-ash/docs/Where-Empires-Die.html
// Writes wiki/data.js, wiki/rooms/*.png and assets/img/classes/*.png.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = process.argv[2]
if (!source) {
  console.error('Usage: node tools/sync-wiki.mjs <path to Where-Empires-Die.html>')
  process.exit(1)
}
const line = readFileSync(source, 'utf8').split('\n').find(l => l.startsWith('const db='))
if (!line) throw new Error('No "const db=" line found. Is this the built wiki, not the template?')
const db = JSON.parse(line.slice('const db='.length))

const savePng = (uri, path) => writeFileSync(join(root, path), Buffer.from(uri.split(',')[1], 'base64'))
const freshDir = path => {
  rmSync(join(root, path), { recursive: true, force: true })
  mkdirSync(join(root, path), { recursive: true })
}

// Room renders are most of the weight, so they become files the browser loads on demand.
freshDir('wiki/rooms')
let rooms = 0
for (const [id, dungeon] of Object.entries(db.dungeons))
  dungeon.views = dungeon.views.map((view, i) => {
    const pic = `rooms/${id}-${i}.png`
    savePng(view.pic, 'wiki/' + pic)
    rooms++
    return { ...view, pic }
  })

// Portraits of retired classes stay: the roadmap still shows them.
mkdirSync(join(root, 'assets/img/classes'), { recursive: true })
for (const [id, c] of Object.entries(db.classes)) savePng(c.pic, `assets/img/classes/${id}.png`)

// Test-only enemies stay out of the public wiki.
for (const [id, e] of Object.entries(db.enemies)) if (e.dummy) delete db.enemies[id]

const out = 'const db=' + JSON.stringify(db).replaceAll('<', '\\u003c') + '\n'
writeFileSync(join(root, 'wiki/data.js'), out)
console.log(`wiki/data.js ${(out.length / 1024).toFixed(0)} KB, ${rooms} rooms, ${Object.keys(db.classes).length} classes`)
