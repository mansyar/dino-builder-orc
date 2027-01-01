#!/usr/bin/env node
// Post-publish PWA wrapper for a Dino Builder / ORC BLOOD game.
//
// Run AFTER every `orc publish` (never `orc publish --one-file`):
//   node tools/pwa/pwa.mjs [--publish DIR] [--icon FILE] [--engine DIR] [--skip-icons] [--json]
//
// ORC preserves extra files in publish/ (manifest, sw.js, icons/) but regenerates index.html every time, so this
// script is idempotent: it strips its own marked block from index.html and injects it again, rewrites
// manifest.webmanifest and sw.js the same way for the same build, and leaves icons in place when they already match.
//
// What it writes into publish/:
//   manifest.webmanifest   name "Dino Builder", fullscreen (falls back to standalone), landscape, start_url/scope "./", theme/background colours
//   icons/icon-192.png, icons/icon-512.png                 full-bleed "any" icons from tools/pwa/icon-source.png
//   icons/icon-maskable-192.png, icon-maskable-512.png     art at 82% on the sky colour, inside the maskable safe zone
//   icons/apple-touch-icon.png                             180x180 for iOS
//   sw.js                  precaches the app shell, stale-while-revalidate for assets/, network-first navigations
//   index.html             manifest link, theme-color, apple-touch-icon, guarded fullscreen-on-first-tap and service-worker registration
//
// Icons are drawn by ORC's own headless Chrome via Playwright (from `orc doctor --install`); no npm dependencies.
// Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '..', '..');

const args = process.argv.slice(2);
const has = (name) => args.includes(name);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback; };
if (has('-h') || has('--help')) {
  console.log('usage: node tools/pwa/pwa.mjs [--publish DIR] [--icon FILE] [--engine DIR] [--skip-icons] [--json]');
  process.exit(0);
}
const publishDir = path.resolve(opt('--publish', path.join(WORKSPACE, 'publish')));
const iconSource = path.resolve(opt('--icon', path.join(HERE, 'icon-source.png')));
const engineDir = path.resolve(opt('--engine', process.env.ORC_ENGINE || path.join(WORKSPACE, 'engine', 'orc-blood')));
const skipIcons = has('--skip-icons');
const asJson = has('--json');

const APP = { name: 'Dino Builder', short: 'Dino Builder', theme: '#1B9AD8', background: '#4FC3E8', display: 'fullscreen' };
const CACHE_PREFIX = 'dino-builder-';
const START = '<!-- pwa:start -->';
const END = '<!-- pwa:end -->';
const ICONS = [
  { file: 'icons/icon-192.png', size: 192, mode: 'any', purpose: 'any' },
  { file: 'icons/icon-512.png', size: 512, mode: 'any', purpose: 'any' },
  { file: 'icons/icon-maskable-192.png', size: 192, mode: 'maskable', purpose: 'maskable' },
  { file: 'icons/icon-maskable-512.png', size: 512, mode: 'maskable', purpose: 'maskable' },
  { file: 'icons/apple-touch-icon.png', size: 180, mode: 'any', purpose: null },
];

function fail(message, fix) {
  console.error(`pwa: ${message}${fix ? `\n  ${fix}` : ''}`);
  process.exit(1);
}

const indexPath = path.join(publishDir, 'index.html');
if (!fs.existsSync(indexPath)) fail(`no index.html in ${publishDir}`, 'Run `orc publish` in the game folder first; do not use --one-file.');
if (!fs.existsSync(iconSource)) fail(`icon source not found: ${iconSource}`, 'Pass --icon PATH to a square PNG.');

// --- icons -----------------------------------------------------------------------------------------------------
function pngSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bytes: b.length };
  } catch { return null; }
}
const iconsOk = () => ICONS.every((i) => { const s = pngSize(path.join(publishDir, i.file)); return s && s.w === i.size && s.h === i.size && s.bytes > 200; });

async function makeIcons() {
  if (skipIcons && iconsOk()) return { generated: false, why: '--skip-icons and icons already match' };
  if (skipIcons) fail(`--skip-icons given but publish/icons are missing or wrong size`, 'Drop --skip-icons to generate them.');
  let launch;
  try {
    ({ launch } = await import(pathToFileURL(path.join(engineDir, 'cli', 'lib', 'browser.mjs')).href));
  } catch (e) {
    if (iconsOk()) return { generated: false, why: `icons already present; browser not loaded (${e.message.split('\n')[0]})` };
    fail(`cannot load ORC's browser helper from ${engineDir}`, `Pass --engine PATH to the orc-blood clone (or set ORC_ENGINE), and run \`orc doctor --install\` once. ${e.message.split('\n')[0]}`);
  }
  const b64 = fs.readFileSync(iconSource).toString('base64');
  let browser;
  try {
    browser = await launch();
    const page = await browser.newPage();
    const pngs = await page.evaluate(async ({ b64, specs, bg }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      // The sky colour around the art, so a maskable icon has no visible square edge.
      const probe = document.createElement('canvas');
      probe.width = probe.height = 16;
      const pg = probe.getContext('2d');
      pg.drawImage(img, 0, 0, 16, 16);
      const d = pg.getImageData(0, 0, 16, 16).data;
      const corners = [[0, 0], [15, 0], [0, 15], [15, 15]].map(([x, y]) => (y * 16 + x) * 4);
      const avg = [0, 1, 2].map((k) => Math.round(corners.reduce((s, i) => s + d[i + k], 0) / corners.length));
      const sky = `rgb(${avg[0]},${avg[1]},${avg[2]})`;
      const out = [];
      for (const s of specs) {
        const c = document.createElement('canvas');
        c.width = c.height = s.size;
        const g = c.getContext('2d');
        if (s.mode === 'maskable') {
          g.fillStyle = sky || bg;
          g.fillRect(0, 0, s.size, s.size);
          const side = Math.round(s.size * 0.82);
          const at = Math.round((s.size - side) / 2);
          g.drawImage(img, at, at, side, side);
        } else {
          g.drawImage(img, 0, 0, s.size, s.size);
        }
        out.push({ file: s.file, data: c.toDataURL('image/png').split(',')[1] });
      }
      return out;
    }, { b64, specs: ICONS, bg: APP.background });
    fs.mkdirSync(path.join(publishDir, 'icons'), { recursive: true });
    for (const p of pngs) fs.writeFileSync(path.join(publishDir, p.file), Buffer.from(p.data, 'base64'));
    return { generated: true };
  } catch (e) {
    if (iconsOk()) return { generated: false, why: `icons already present; browser failed (${e.message.split('\n')[0]})` };
    fail(`could not draw icons: ${e.message.split('\n')[0]}`, 'Run `orc doctor --install` for the headless Chrome, or pass --skip-icons with existing icons.');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

const iconResult = await makeIcons();

// --- manifest --------------------------------------------------------------------------------------------------
function writeManifest() {
  const manifest = {
    id: './',
    name: APP.name,
    short_name: APP.short,
    description: 'Build and explore toy dinosaurs.',
    start_url: './',
    scope: './',
    display: APP.display,
    // Installed app opens with no status bar and no navigation bar. Browsers that don't know fullscreen fall back to standalone.
    display_override: [APP.display, 'standalone'],
    orientation: 'landscape',
    theme_color: APP.theme,
    background_color: APP.background,
    icons: ICONS.filter((i) => i.purpose).map((i) => ({ src: './' + i.file, sizes: `${i.size}x${i.size}`, type: 'image/png', purpose: i.purpose })),
  };
  fs.writeFileSync(path.join(publishDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}
writeManifest();

// --- phone diagnostics page (optional, copied in from tools/pwa/gpu-check.html) --------------------------------
const diagSrc = path.join(HERE, 'gpu-check.html');
const diagCopied = fs.existsSync(diagSrc);
if (diagCopied) fs.copyFileSync(diagSrc, path.join(publishDir, 'gpu-check.html'));

// --- index.html injection --------------------------------------------------------------------------------------
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blockRe = new RegExp(`\\n?[ \\t]*${escapeRe(START)}[\\s\\S]*?${escapeRe(END)}[ \\t]*`, 'g');
const rawIndex = fs.readFileSync(indexPath, 'utf8');
// Removing the block must give back byte-for-byte what ORC published, so the build hash is stable between runs.
const baseIndex = rawIndex.replace(blockRe, '').replace(/(<\/title>)(?=<)/, '$1\n');
// ORC's page omits <head>: its own tags are injected after <title>. Do the same there, else before </head>.
const titleEnd = baseIndex.indexOf('</title>');
const injectAt = titleEnd >= 0 ? titleEnd + '</title>'.length : baseIndex.indexOf('</head>');
if (injectAt < 0) fail('index.html has no <title> or </head> to inject into', 'Is publish/index.html really an ORC BLOOD page?');

const injected = [
  START,
  '<link rel="manifest" href="./manifest.webmanifest">',
  `<meta name="theme-color" content="${APP.theme}">`,
  `<meta name="background-color" content="${APP.background}">`,
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  `<meta name="apple-mobile-web-app-title" content="${APP.name}">`,
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">',
  // Dino Builder's HUD is laid out for landscape. In a portrait browser tab the layout cannot fit, so a
  // plain CSS overlay asks for the phone to be turned; it hides by itself as soon as the view is wider than tall.
  '<style>',
  '#rotate-hint{display:none;position:fixed;inset:0;z-index:2147483647;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:linear-gradient(180deg,#4FC3E8 0%,#1B9AD8 100%);color:#FFFFFF;font-family:Fredoka,system-ui,sans-serif;text-align:center;user-select:none;-webkit-user-select:none;}',
  '#rotate-hint svg{width:92px;height:92px;animation:dino-rotate-nudge 1.9s ease-in-out infinite;}',
  '#rotate-hint b{font-size:26px;font-weight:600;letter-spacing:0.2px;}',
  '#rotate-hint span{font-size:16px;opacity:0.9;}',
  '@keyframes dino-rotate-nudge{0%,20%{transform:rotate(0deg)}55%,100%{transform:rotate(-90deg)}}',
  '@media (max-aspect-ratio: 1/1){#rotate-hint{display:flex}}',
  '</style>',
  '<div id="rotate-hint" role="status" aria-live="polite">',
  '<svg viewBox="0 0 64 64" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="20" y="8" width="24" height="48" rx="5"/><line x1="28" y1="49" x2="36" y2="49"/></svg>',
  '<b>Turn your phone sideways</b>',
  '<span>Dino Builder plays in landscape.</span>',
  '</div>',
  '<script>',
  '(function () {',
  "  var installed = (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches)) || window.navigator.standalone === true;",
  '  if (!installed) return;',
  '  function goFullscreen() {',
  '    var el = document.documentElement;',
  '    if (document.fullscreenElement || !el.requestFullscreen) return;',
  "    el.requestFullscreen({ navigationUI: 'hide' }).then(function () {",
  "      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});",
  '    }).catch(function () {});',
  '  }',
  '  // Manifest fullscreen already hides the bars on Android; this also covers browsers that keep them until a tap.',
  "  window.addEventListener('click', goFullscreen, { once: true, capture: true });",
  "  window.addEventListener('keydown', goFullscreen, { once: true, capture: true });",
  '})();',
  "if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {",
  "  window.addEventListener('load', function () {",
  "    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function (e) { console.warn('[pwa] service worker not registered', e); });",
  '  });',
  '}',
  '</script>',
  END,
].join('\n');
const finalIndex = baseIndex.slice(0, injectAt) + '\n' + injected + baseIndex.slice(injectAt);
fs.writeFileSync(indexPath, finalIndex);

// --- shell list, build hash, sw.js -----------------------------------------------------------------------------
const REMOVED_DIRS = new Set(['.git', 'node_modules']);
function listPublish(dir, rel = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (REMOVED_DIRS.has(ent.name) || ent.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) out.push(...listPublish(path.join(dir, ent.name), r));
    else if (ent.isFile() && r !== 'sw.js') out.push(r);
  }
  return out;
}
const all = listPublish(publishDir).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a < b ? -1 : a > b ? 1 : 0));
// assets/ is not precached with the shell: it is cached at runtime (stale-while-revalidate) on first load.
const shell = all.filter((f) => !f.startsWith('assets/'));
const assets = all.filter((f) => f.startsWith('assets/'));
const hash = crypto.createHash('sha256');
for (const rel of all) {
  const bytes = rel === 'index.html' ? Buffer.from(baseIndex, 'utf8') : fs.readFileSync(path.join(publishDir, rel));
  hash.update(rel + '\0' + bytes.length + '\0');
  hash.update(bytes);
}
const build = hash.digest('hex').slice(0, 12);
const cacheName = CACHE_PREFIX + build;

const sw = `// Dino Builder service worker. Generated by tools/pwa/pwa.mjs; do not edit by hand.
// Build hash: ${build}. Precache the app shell, stale-while-revalidate assets/, network-first navigations.
const BUILD = '${build}';
const CACHE = '${cacheName}';
const PREFIX = '${CACHE_PREFIX}';
const SHELL = ${JSON.stringify(['./', ...shell.map((f) => './' + f)], null, 1)};
const SCOPE_PATH = new URL('./', self.location.href).pathname;
const ASSETS_PATH = SCOPE_PATH + 'assets/';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  if (req.headers.has('range')) return;

  // Pages: try the network, fall back to the cached index.html when offline.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put('./index.html', fresh.clone());
        }
        return fresh;
      } catch (e) {
        const cache = await caches.open(CACHE);
        const hit = (await cache.match('./index.html')) || (await cache.match('./'));
        if (hit) return hit;
        throw e;
      }
    })());
    return;
  }

  // Game assets: answer from cache at once, refresh in the background (stale-while-revalidate).
  if (url.pathname.startsWith(ASSETS_PATH)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      const network = fetch(req).then(async (res) => {
        if (res && res.ok && res.type === 'basic') await cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      if (hit) {
        event.waitUntil(network);
        return hit;
      }
      const res = await network;
      if (res) return res;
      return new Response('offline', { status: 504, statusText: 'offline' });
    })());
    return;
  }

  // Everything else in the shell: cache first, then network (and fill the cache).
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') await cache.put(req, res.clone());
      return res;
    } catch (e) {
      const fallback = await cache.match('./index.html');
      if (fallback && req.mode === 'navigate') return fallback;
      throw e;
    }
  })());
});
`;
fs.writeFileSync(path.join(publishDir, 'sw.js'), sw);

// --- report ----------------------------------------------------------------------------------------------------
const sizeOf = (rel) => fs.statSync(path.join(publishDir, rel)).size;
const summary = {
  command: 'pwa',
  publish: publishDir,
  build,
  cacheName,
  shellFiles: shell.length,
  shellBytes: shell.reduce((s, f) => s + sizeOf(f), 0),
  assetFiles: assets.length,
  assetBytes: assets.reduce((s, f) => s + sizeOf(f), 0),
  icons: ICONS.map((i) => ({ file: i.file, size: i.size, bytes: sizeOf(i.file) })),
  iconsGenerated: iconResult.generated,
  manifest: 'manifest.webmanifest',
  serviceWorker: 'sw.js',
  indexHtmlBytes: fs.statSync(indexPath).size,
  shell,
};
if (asJson) console.log(JSON.stringify(summary, null, 1));
else {
  console.log(`pwa: ${summary.shellFiles} shell files (${(summary.shellBytes / 1024).toFixed(0)} KB) precached as ${cacheName}, ${summary.assetFiles} assets (${(summary.assetBytes / 1024 / 1024).toFixed(2)} MB) at runtime`);
  console.log('pwa: wrote manifest.webmanifest, sw.js, icons/ and injected index.html');
}
