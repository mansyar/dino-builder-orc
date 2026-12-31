#!/usr/bin/env node
// Phase 1 asset pipeline: rasterizes the Clay game's SVG textures (D:\Projects\dino-builder\assets\textures)
// into PNG files ORC can bake into a GLB. Uses ORC's own headless Chrome (no extra install).
// Usage: node tools/assets/rasterize-textures.mjs [--src DIR] [--out DIR] [--engine DIR] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '..', '..');
const argv = process.argv.slice(2);
const asJson = argv.includes('--json');
const opt = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback; };
const SRC = path.resolve(opt('--src', path.join(WORKSPACE, '..', 'dino-builder', 'assets', 'textures')));
const OUT = path.resolve(opt('--out', path.join(WORKSPACE, 'game', 'art', 'textures')));
const ENGINE = path.resolve(opt('--engine', process.env.ORC_ENGINE || path.join(WORKSPACE, 'engine', 'orc-blood')));

// The stage materials that take a picture, in stage.ts's mapping.
const TEXTURES = ['playmat', 'wood', 'wallpaper', 'poster', 'poster_rainbow', 'toolpad'];

const { launch } = await import(pathToFileURL(path.join(ENGINE, 'cli', 'lib', 'browser.mjs')).href);
const browser = await launch();
const results = [];
try {
  const page = await browser.newPage();
  for (const name of TEXTURES) {
    const file = path.join(SRC, `${name}.svg`);
    const svg = fs.readFileSync(file, 'utf8');
    const png = await page.evaluate(async (text) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
      await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      return { w, h, url: canvas.toDataURL('image/png') };
    }, svg);
    const buf = Buffer.from(png.url.split(',')[1], 'base64');
    fs.mkdirSync(OUT, { recursive: true });
    const outFile = path.join(OUT, `${name}.png`);
    fs.writeFileSync(outFile, buf);
    results.push({ name, width: png.w, height: png.h, bytes: buf.length, file: outFile });
  }
} finally {
  await browser.close().catch(() => {});
}
if (asJson) console.log(JSON.stringify({ command: 'rasterize-textures', out: OUT, textures: results }, null, 1));
else { console.log(`${results.length} textures -> ${OUT}`); for (const r of results) console.log(`  ${r.name}.png ${r.width}x${r.height} ${r.bytes} B`); }
