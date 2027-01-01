// Paints the button plates (rounded glossy faces with a soft bottom lip) to PNG files under
// game/assets/art/ui/ for kit.Words.image, using ORC BLOOD's own headless Chrome.
//   node tools/assets/render-ui-art.mjs [--out DIR] [--engine DIR] [--json]
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.join(import.meta.dirname, '..', '..')
const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback }
const OUT = path.resolve(opt('out', path.join(ROOT, 'game', 'assets', 'art', 'ui')))
const ENGINE = path.resolve(opt('engine', path.join(ROOT, 'engine', 'orc-blood')))
const asJson = args.includes('--json')

// name, base colour (same faces as build.blood / ui.blood), and the colour of the lower lip.
const PLATES = [
  ['plate_white', '#FFFFFF', '#D6DCE6'],
  ['plate_pink', '#FF7AA8', '#D9547F'],
  ['plate_green', '#7CC98A', '#56A566'],
  ['plate_yellow', '#FFD23F', '#D9A626'],
  ['plate_orange', '#FFB23A', '#D98A20'],
  ['plate_rose', '#F28CA8', '#DB708E'],
  ['plate_blue', '#5BB6E0', '#3E93BC'],
  ['plate_grey', '#B4BCC7', '#8E97A4'],
]

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16)
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
  return '#' + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

// 192 x 96 with a 34 px corner radius: the plate stretches under any button of about 2.5-3.5 : 1.
// The face fills the top 82 px; the bottom 14 px is the darker lip that gives the button its thickness.
const W = 192, H = 96, R = 34, LIP = 14
const plate = (name, base, lip) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="fill_${name}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(base, 1.05)}"/>
      <stop offset="0.55" stop-color="${base}"/>
      <stop offset="1" stop-color="${shade(base, 0.93)}"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${R}" fill="${lip}"/>
  <rect x="2" y="2" width="${W - 4}" height="${H - LIP}" rx="${R}" fill="url(#fill_${name})"/>
  <rect x="12" y="5" width="${W - 24}" height="${H - LIP - 12}" rx="${R - 10}" fill="#FFFFFF" opacity="0.20"/>
  <rect x="${R}" y="${H - LIP - 3}" width="${W - 2 * R}" height="3" rx="1.5" fill="${shade(base, 0.86)}" opacity="0.55"/>
</svg>`

const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
.a{display:block;overflow:hidden;line-height:0}
.a svg{display:block;width:100%;height:100%}
</style><main id="grid" style="display:flex;flex-wrap:wrap;gap:8px;background:transparent">
${PLATES.map(([name, base, lip]) => `<div class="a" data-name="${name}" style="width:${W}px;height:${H}px">${plate(name, base, lip)}</div>`).join('\n')}
</main>`

const { launch } = await import(pathToFileURL(path.join(ENGINE, 'cli', 'lib', 'browser.mjs')).href)
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 400 } })
  await page.setContent(html, { waitUntil: 'load' })
  fs.mkdirSync(OUT, { recursive: true })
  const list = []
  for (const [name] of PLATES) {
    const target = path.join(OUT, name + '.png')
    await page.locator(`.a[data-name="${name}"]`).screenshot({ path: target, omitBackground: true, type: 'png' })
    list.push({ file: name + '.png', bytes: fs.statSync(target).size })
  }
  const total = list.reduce((s, f) => s + f.bytes, 0)
  const summary = { ok: true, out: OUT, files: list.length, bytes: total, list }
  if (asJson) console.log(JSON.stringify(summary, null, 1))
  else console.log(`wrote ${list.length} PNG files, ${total} bytes, to ${OUT}`)
} finally {
  await browser.close().catch(() => {})
}
