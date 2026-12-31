#!/usr/bin/env node
// Side-by-side comparison of the Clay-authored T-rex (normalised with tools/orc-normalize-glb.mjs) and the
// ORC BLOOD `orc make` rebuild (models/orc_trex.blood), cut from their `orc model` / `orc make` sheets.
// Usage: node tools/compare-sheets.mjs [--left FILE] [--right FILE] [--out FILE] [--json]
// Output: docs/shot-12-compare-sheets.png (needs ORC's headless Chrome).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WORKSPACE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 && i + 1 < args.length ? args[i + 1] : f; };
const left = path.resolve(opt('--left', path.join(WORKSPACE, 'docs', 'shot-07-trex-orc-upgraded-sheet.png')));
const right = path.resolve(opt('--right', path.join(WORKSPACE, 'docs', 'shot-09-orc-trex-sheet.png')));
const out = path.resolve(opt('--out', path.join(WORKSPACE, 'docs', 'shot-12-compare-sheets.png')));
const engineDir = path.resolve(opt('--engine', process.env.ORC_ENGINE || path.join(WORKSPACE, 'engine', 'orc-blood')));
for (const f of [left, right]) if (!fs.existsSync(f)) { console.error(`missing sheet: ${f}`); process.exit(1); }

// Sheets are 1452x818: 4 columns x 2 rows of 360(+-) pictures, then silhouettes. Grid of the 4 top-row views + 2 three-quarter views.
const CW = 363, CH = 274, ROW2 = 272;
const VIEWS = [
  { name: 'Front', x: 0, y: 0 },
  { name: 'Side (its left)', x: CW, y: 0 },
  { name: 'Back', x: CW * 2, y: 0 },
  { name: 'Three-quarter (front, from its left above)', x: CW * 2, y: ROW2 },
];
// Embedded as data URLs: setContent runs on about:blank, which may not read file:// pictures.
const uri = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const cell = (src, v) => `<div class="cell"><div class="crop"><img src="${uri(src)}" style="left:${-v.x}px;top:${-v.y}px"></div></div>`;
const rows = VIEWS.map((v) => `<div class="row"><div class="tag">${v.name}</div><div class="pair">${cell(left, v)}${cell(right, v)}</div></div>`).join('\n');
const html = `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px 20px 20px; background: #eef1f5; font: 14px/1.3 "Segoe UI", Arial, sans-serif; color: #1f2733; width: 840px; }
  h1 { margin: 0 0 10px; font-size: 17px; font-weight: 600; }
  .heads { display: flex; margin-left: 150px; gap: 12px; margin-bottom: 6px; }
  .head { width: ${CW}px; font-weight: 600; font-size: 13.5px; padding: 4px 8px; border-radius: 5px; }
  .head.l { background: #dbe7f6; } .head.r { background: #d9f0e3; }
  .row { display: flex; align-items: flex-start; margin-bottom: 8px; }
  .tag { width: 150px; flex: none; padding: 8px 10px 0 0; font-size: 12px; color: #4a5565; text-align: right; }
  .pair { display: flex; gap: 12px; }
  .cell { width: ${CW}px; height: ${CH}px; overflow: hidden; border-radius: 6px; background: #b9c4d2; box-shadow: 0 1px 2px rgba(0,0,0,.18); }
  .crop { position: relative; width: ${CW}px; height: ${CH}px; overflow: hidden; }
  .crop img { position: absolute; width: 1452px; height: 818px; display: block; }
</style>
<h1>Dino Builder T-rex — Clay GLB (normalised) vs ORC BLOOD <code>orc make</code> rebuild</h1>
<div class="heads"><div class="head l">Clay GLB (trex.glb, yaw +90 baked) — 60,354 tris, 1.88 MB</div><div class="head r">ORC make (models/orc_trex.blood) — 15,000 tris, 515 KB</div></div>
${rows}`;

const { launch } = await import(pathToFileURL(path.join(engineDir, 'cli', 'lib', 'browser.mjs')).href);
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 900 } });
  await page.setContent(html, { waitUntil: 'load' });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage: true });
  console.log(`wrote ${out} (${fs.statSync(out).size} bytes)`);
} finally {
  await browser.close().catch(() => {});
}
