// Puts several `orc make` sheets (game/.orc/see/model-<name>.png) in one picture for viewing.
// Usage: node tools/assets/contact-sheet.mjs --names a,b,c --out docs/q3-sheet.png [--cols 3] [--engine DIR]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const argv = process.argv.slice(2)
const arg = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def }
const names = arg('--names', '').split(',').filter(Boolean)
if (!names.length) { console.error('need --names a,b,c'); process.exit(2) }
const cols = parseInt(arg('--cols', '3'), 10)
const out = path.resolve(ROOT, arg('--out', 'docs/q3-sheet.png'))
const engine = path.resolve(ROOT, arg('--engine', path.join(ROOT, 'engine', 'orc-blood')))
const cells = names.map((n) => {
  const file = path.join(ROOT, 'game', '.orc', 'see', `model-${n}.png`)
  if (!fs.existsSync(file)) { console.error('missing sheet ' + file); process.exit(1) }
  return `<figure><img src="data:image/png;base64,${fs.readFileSync(file).toString('base64')}"><figcaption>${n}</figcaption></figure>`
})
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#1d2430;font:600 16px system-ui;color:#e8edf4}
main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px;padding:8px}
figure{margin:0;background:#2a3342;border-radius:8px;overflow:hidden}
img{display:block;width:100%}
figcaption{padding:4px 8px}
</style><main>${cells.join('')}</main>`
const { launch } = await import(pathToFileURL(path.join(engine, 'cli', 'lib', 'browser.mjs')).href)
const browser = await launch()
const page = await browser.newPage()
await page.setViewportSize({ width: 1800, height: 600 })
await page.setContent(html, { waitUntil: 'load' })
const main = await page.$('main')
fs.mkdirSync(path.dirname(out), { recursive: true })
await main.screenshot({ path: out })
await browser.close()
console.log('wrote ' + path.relative(ROOT, out))
