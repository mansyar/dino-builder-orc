#!/usr/bin/env node
// Serves a publish folder over plain http for local testing and phone tests through `adb reverse`.
// Usage: node tools/pwa/serve.mjs [--publish DIR] [--port 8080] [--host 127.0.0.1]
// Tip for a phone: `adb reverse tcp:8080 tcp:8080`, then open http://localhost:8080 on the phone.
// (http://localhost is a secure context, so the service worker registers; a LAN IP over http is not.)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKSPACE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 && i + 1 < args.length ? args[i + 1] : f; };
const root = path.resolve(opt('--publish', path.join(WORKSPACE, 'publish')));
const port = Number(opt('--port', '8080'));
const host = opt('--host', '127.0.0.1');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary',
};
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error(`no index.html in ${root}`); process.exit(1); }

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  let rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return;
  }
  const body = fs.readFileSync(file);
  res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': body.length, 'cache-control': 'no-cache' });
  res.end(body);
}).listen(port, host, () => console.log(`serving ${root} at http://${host}:${port}/`));
