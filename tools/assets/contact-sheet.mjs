// One picture out of many `orc model` sheets (game/.orc/see/model-<name>.png), so a whole dino can be
// judged at once in ORC's headless Chrome.
//
//   node tools/assets/contact-sheet.mjs --prefix trex_ --out ../docs/p1-sheet-trex.png [--cols 4] [--engine DIR] [--json]
//   node tools/assets/contact-sheet.mjs --names screw,screwdriver,wrench --out ../docs/p1-sheet-tools.png
//
// --prefix selects every sheet whose name starts with it; --names takes a comma list. Each cell is one full sheet.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const WORKSPACE = path.resolve(HERE, '..', '..')
const argv = process.argv.slice(2)
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const json = argv.includes('--json')
const cols = Number(val('--cols', '4'))
const engineDir = path.resolve(val('--engine', path.join(WORKSPACE, 'engine', 'orc-blood')))
const out = path.resolve(val('--out', path.join(WORKSPACE, 'docs', 'contact-sheet.png')))
const SEE = path.join(WORKSPACE, 'game', '.orc', 'see')
const prefix = val('--prefix')
const names = val('--names') ? val('--names').split(',') : fs.readdirSync(SEE).filter((f) => f.startsWith('model-' + (prefix || '')) && f.endsWith('.png')).map((f) => f.slice(6, -4)).sort()
if (!names.length) { console.error('no sheets found in ' + SEE + ' for ' + (prefix || val('--names') || '')); process.exit(1) }

const cells = names.map((n) => {
  const file = path.join(SEE, `model-${n}.png`)
  const data = fs.readFileSync(file).toString('base64')
  return `<figure><img src="data:image/png;base64,${data}"><figcaption>${n}</figcaption></figure>`
}).join('\n')
const html = `<!doctype html><meta charset="utf-8"><style>
body { margin: 0; background: #1e2228; font: 600 20px system-ui, sans-serif; color: #f3f5f8; }
main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 6px; padding: 6px; }
figure { margin: 0; position: relative; } img { width: 100%; display: block; }
figcaption { position: absolute; left: 6px; top: 6px; background: #000c; padding: 3px 9px; border-radius: 5px; }
</style><main>${cells}</main>`

const { launch } = await import(pathToFileURL(path.join(engineDir, 'cli', 'lib', 'browser.mjs')).href)
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } })
  await page.setContent(html, { waitUntil: 'load' })
  const main = await page.$('main')
  await main.screenshot({ path: out })
  const size = fs.statSync(out).size
  if (json) console.log(JSON.stringify({ command: 'contact-sheet', out, sheets: names, cols, bytes: size }, null, 1))
  else console.log(`wrote ${path.relative(WORKSPACE, out)} (${names.length} sheets, ${size} B)`)
} finally { await browser.close() }
