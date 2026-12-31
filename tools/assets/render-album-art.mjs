// Rasterizes the Dino Book 2D art (SVG portraits, icons, badges) to PNG files under game/assets/art/
// for kit.Words.image, using ORC BLOOD's own headless Chrome.
//   node tools/assets/render-album-art.mjs [--out DIR] [--engine DIR] [--json]
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { DINO_ART } from './dino-art.mjs'
import { ALBUM_ICONS, ALBUM_BADGES } from './album-icons.mjs'

const ROOT = path.join(import.meta.dirname, '..', '..')
const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback }
const OUT = path.resolve(opt('out', path.join(ROOT, 'game', 'assets', 'art')))
const ENGINE = path.resolve(opt('engine', path.join(ROOT, 'engine', 'orc-blood')))
const asJson = args.includes('--json')

const DINO_IDS = ['trike', 'trex', 'brachio', 'steg', 'ptero', 'sarc', 'mega', 'anky', 'para']
const ICONS = {
  ico_book: 'ICON_BOOK', ico_back: 'ICON_BACK', ico_left: 'ICON_LEFT', ico_right: 'ICON_RIGHT',
  ico_star: 'ICON_STAR_GOLD', ico_star_off: 'ICON_STAR_EMPTY',
  ico_heart: 'ICON_HEART', ico_heart_off: 'ICON_HEART_OFF',
  ico_paw: 'ICON_PAW', ico_paw_off: 'ICON_PAW_OFF',
  ico_camera: 'ICON_CAMERA', ico_camera_off: 'ICON_CAMERA_OFF',
  ico_home: 'ICON_HOME_MARK', ico_mystery: 'ICON_MYSTERY',
  ico_star_small: 'ICON_STAR_SMALL', ico_snack_small: 'ICON_SNACK_SMALL',
}

const items = []
for (const id of DINO_IDS) {
  const svg = DINO_ART[id]
  if (!svg) throw new Error('no portrait for ' + id)
  items.push({ file: `album_${id}.png`, w: 528, h: 384, svg })
}
for (const [name, iconKey] of Object.entries(ICONS)) {
  const svg = ALBUM_ICONS[iconKey]
  if (!svg) throw new Error('no icon ' + iconKey)
  items.push({ file: `${name}.png`, w: 128, h: 128, svg })
}
for (const b of ALBUM_BADGES) {
  const svg = ALBUM_ICONS[b.icon]
  if (!svg) throw new Error('no badge icon ' + b.icon)
  items.push({ file: `badge_${b.key}.png`, w: 128, h: 128, svg })
}

const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
.a{display:block;overflow:hidden;line-height:0}
.a svg{display:block;width:100%;height:100%}
</style><main id="grid" style="display:flex;flex-wrap:wrap;gap:8px;background:transparent">
${items.map((it, i) => `<div class="a" data-i="${i}" style="width:${it.w}px;height:${it.h}px">${it.svg}</div>`).join('\n')}
</main>`

const { launch } = await import(pathToFileURL(path.join(ENGINE, 'cli', 'lib', 'browser.mjs')).href)
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
  await page.setContent(html, { waitUntil: 'load' })
  fs.mkdirSync(OUT, { recursive: true })
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    const target = path.join(OUT, it.file)
    await page.locator(`.a[data-i="${i}"]`).screenshot({ path: target, omitBackground: true, type: 'png' })
  }
  const total = items.reduce((s, it) => s + fs.statSync(path.join(OUT, it.file)).size, 0)
  const summary = { ok: true, out: OUT, files: items.length, bytes: total, list: items.map((it) => ({ file: it.file, w: it.w, h: it.h, bytes: fs.statSync(path.join(OUT, it.file)).size })) }
  if (asJson) console.log(JSON.stringify(summary, null, 1))
  else console.log(`wrote ${items.length} PNG files, ${total} bytes, to ${OUT}`)
} finally {
  await browser.close().catch(() => {})
}
