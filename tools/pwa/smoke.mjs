#!/usr/bin/env node
// Local smoke test for the PWA-wrapped publish folder: serve publish/ over plain http, open it in ORC's headless
// Chrome, and check the pieces a phone needs: manifest, service worker registration and control, cache contents,
// the game drawing on the canvas, and an offline reload coming from the cache.
//
// Usage: node tools/pwa/smoke.mjs [--publish DIR] [--engine DIR] [--shot FILE] [--json]
// Exit 0 when every check passed, 1 otherwise. Zero npm dependencies (uses ORC's Playwright through engine).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '..', '..');
const args = process.argv.slice(2);
const has = (n) => args.includes(n);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 && i + 1 < args.length ? args[i + 1] : f; };
const publishDir = path.resolve(opt('--publish', path.join(WORKSPACE, 'publish')));
const engineDir = path.resolve(opt('--engine', process.env.ORC_ENGINE || path.join(WORKSPACE, 'engine', 'orc-blood')));
const shot = path.resolve(opt('--shot', path.join(WORKSPACE, 'docs', 'shot-08-pwa-smoke.png')));
const asJson = has('--json');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf', '.txt': 'text/plain', '.wasm': 'application/wasm' };
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); };

if (!fs.existsSync(path.join(publishDir, 'index.html'))) { console.error(`no publish folder at ${publishDir}`); process.exit(1); }
const { launch } = await import(pathToFileURL(path.join(engineDir, 'cli', 'lib', 'browser.mjs')).href);

const server = http.createServer((ask, answer) => {
  const { pathname } = new URL(ask.url, 'http://x');
  let rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(publishDir, rel);
  if (!file.startsWith(publishDir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    answer.writeHead(404, { 'content-type': 'text/plain' }); answer.end('not found'); return;
  }
  const body = fs.readFileSync(file);
  answer.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  answer.end(body);
});
await new Promise((done, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', done); });
const base = `http://127.0.0.1:${server.address().port}/`;

let browser;
try {
  browser = await launch();
  // CI renders in software on a shared runner; a smaller viewport keeps frames cheap enough to stay responsive.
  const viewport = process.env.CI ? { width: 640, height: 360 } : { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message.split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(m.text().split('\n')[0]); });
  const asked = new Set();
  page.on('response', (r) => { if (r.url().startsWith(base)) asked.add(new URL(r.url()).pathname.slice(1) || 'index.html'); });

  const ready = async () => {
    for (let i = 0; i < 300; i++) {
      const ok = await page.evaluate(() => {
        const c = document.querySelector('canvas');
        const stop = document.querySelector('#stop');
        return { canvas: !!c && c.width > 300 && c.height > 150, loading: !!document.querySelector('#loading') && !document.querySelector('#loading').hidden, stopped: stop && !stop.hidden ? stop.innerText : null };
      });
      if (ok.stopped) throw new Error(`game stopped: ${ok.stopped}`);
      if (ok.canvas && !ok.loading) return true;
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  };

  const t0 = Date.now();
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  const drew = await ready();
  check('game draws on the canvas', drew, `${Date.now() - t0} ms from goto to first frame`);

  const dom = await page.evaluate(() => ({
    manifestLink: document.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? null,
    themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
    appleIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href') ?? null,
    swSupported: 'serviceWorker' in navigator,
    fullscreenHook: /requestFullscreen/.test(document.documentElement.innerHTML) && /display-mode: fullscreen/.test(document.documentElement.innerHTML),
    rotateHint: !!document.getElementById('rotate-hint'),
    rotateHidden: !!document.getElementById('rotate-hint') && getComputedStyle(document.getElementById('rotate-hint')).display === 'none',
  }));
  check('index.html has manifest link', dom.manifestLink === './manifest.webmanifest', dom.manifestLink);
  check('index.html has theme-color', dom.themeColor === '#1B9AD8', dom.themeColor);
  check('index.html has apple-touch-icon', dom.appleIcon === './icons/apple-touch-icon.png', dom.appleIcon);
  check('index.html has installed-app fullscreen hook', dom.fullscreenHook, String(dom.fullscreenHook));
  check('landscape shows no rotate hint', dom.rotateHint && dom.rotateHidden, `present ${dom.rotateHint}, hidden ${dom.rotateHidden}`);

  const manifestRes = await page.evaluate(async () => { const r = await fetch('./manifest.webmanifest'); return { status: r.status, type: r.headers.get('content-type'), body: await r.text() }; });
  let manifest = null;
  try { manifest = JSON.parse(manifestRes.body); } catch {}
  check('manifest.webmanifest served and parses', manifestRes.status === 200 && !!manifest, `${manifestRes.status} ${manifestRes.type}`);
  if (manifest) {
    check('manifest name/display/orientation/start_url/scope', manifest.name === 'Dino Builder' && manifest.display === 'fullscreen' && Array.isArray(manifest.display_override) && manifest.display_override[0] === 'fullscreen' && manifest.display_override.includes('standalone') && manifest.orientation === 'landscape' && manifest.start_url === './' && manifest.scope === './', `${manifest.name} | ${manifest.display} | ${(manifest.display_override ?? []).join(',')} | ${manifest.orientation} | ${manifest.start_url} | ${manifest.scope}`);
    const sizes = (manifest.icons ?? []).map((i) => `${i.sizes}:${i.purpose}`);
    check('manifest icons 192/512 + maskable', sizes.includes('192x192:any') && sizes.includes('512x512:any') && sizes.includes('192x192:maskable') && sizes.includes('512x512:maskable'), sizes.join(', '));
    for (const i of manifest.icons ?? []) {
      const res = await page.evaluate(async (u) => { const r = await fetch(u); const b = await r.blob(); return { status: r.status, bytes: b.size, type: r.headers.get('content-type') }; }, i.src);
      check(`icon ${i.src}`, res.status === 200 && res.type === 'image/png' && res.bytes > 500, `${res.status} ${res.type} ${res.bytes} B`);
    }
    const apple = await page.evaluate(async () => { const r = await fetch('./icons/apple-touch-icon.png'); return { status: r.status, bytes: (await r.blob()).size }; });
    check('apple-touch-icon served', apple.status === 200 && apple.bytes > 500, `${apple.status} ${apple.bytes} B`);
  }

  const reg = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { error: 'no serviceWorker API' };
    try {
      const r = await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('service worker not ready after 30s')), 30000))]);
      return { scope: r.scope, active: !!r.active, script: r.active?.scriptURL ?? null, state: r.active?.state ?? null };
    } catch (e) { return { error: e.message }; }
  });
  check('service worker registers and activates', reg.active && reg.state === 'activated' && reg.scope === base, reg.error ?? `${reg.state} ${reg.scope} ${reg.script}`);

  // A reload is now controlled by the worker; then everything the shell needs is in the cache.
  // The reload can take a while while the software renderer is busy; give it time and one retry.
  for (let attempt = 1; ; attempt++) {
    try { await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); break; }
    catch (e) { if (attempt >= 2) throw e; }
  }
  await ready();
  const sw = await page.evaluate(async () => {
    const names = await caches.keys();
    const name = names.find((n) => n.startsWith('dino-builder-')) ?? null;
    let entries = [], assetEntries = [];
    if (name) {
      const c = await caches.open(name);
      const keys = await c.keys();
      entries = keys.map((k) => new URL(k.url).pathname);
      assetEntries = entries.filter((p) => p.includes('/assets/'));
    }
    return { controller: !!navigator.serviceWorker.controller, names, name, entries, assetEntries, controlled: navigator.serviceWorker.controller?.scriptURL ?? null };
  });
  check('reload is controlled by the service worker', sw.controller, sw.controlled);
  check('one build cache exists', sw.names.filter((n) => n.startsWith('dino-builder-')).length === 1, sw.names.join(', '));
  const need = ['index.html', 'game.wasm', 'main.js', 'game.js', 'worker.js', 'sound-worker.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png'];
  const missing = need.filter((f) => !sw.entries.some((e) => e.endsWith('/' + f)));
  check('app shell is precached', missing.length === 0, missing.length ? `missing: ${missing.join(', ')}` : `${sw.entries.length} entries, ${sw.assetEntries.length} asset entries cached so far`);
  // Screenshots are evidence only; on slow software-rendered CI runners they can time out, so they never fail the smoke test.
  if (shot && !process.env.CI) { fs.mkdirSync(path.dirname(shot), { recursive: true }); await page.screenshot({ path: shot, timeout: 15000 }).catch(() => {}); }

  // Offline: kill the network and reload; the navigation must be answered from the cache.
  await context.setOffline(true);
  let offlineOk = false, offlineDetail = '';
  try {
    const resp = await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
    offlineOk = await ready();
    offlineDetail = `status ${resp?.status() ?? 'from sw'}, drew=${offlineOk}`;
    if (offlineOk && shot && !process.env.CI) { const off = shot.replace(/\.png$/, '-offline.png'); const saved = await page.screenshot({ path: off, timeout: 15000 }).then(() => true).catch(() => false); if (saved) offlineDetail += `, shot ${path.basename(off)}`; }
  } catch (e) { offlineDetail = e.message.split('\n')[0]; }
  check('offline reload is served from the cache', offlineOk, offlineDetail);
  await context.setOffline(false);

  // A portrait browser tab is asked to turn the phone: the hint overlay appears, then goes again in landscape.
  await page.setViewportSize({ width: viewport.height, height: viewport.width });
  await new Promise((r) => setTimeout(r, 200));
  const rotateShown = await page.evaluate(() => { const el = document.getElementById('rotate-hint'); return el ? getComputedStyle(el).display : null; });
  check('portrait shows the rotate hint', rotateShown === 'flex', String(rotateShown));
  await page.setViewportSize(viewport);

  const realErrors = pageErrors.filter((e) => !/Failed to load resource/.test(e));
  check('no page errors', realErrors.length === 0, realErrors.slice(0, 3).join(' | ') || 'none');
  const summary = { command: 'pwa-smoke', url: base, pass: checks.every((c) => c.ok), checks, asked: [...asked].sort(), shot };
  if (asJson) console.log(JSON.stringify(summary, null, 1));
  else { for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}${c.detail ? `: ${c.detail}` : ''}`); console.log(summary.pass ? 'PASS' : 'FAIL'); }
  process.exitCode = summary.pass ? 0 : 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  server.close();
}
