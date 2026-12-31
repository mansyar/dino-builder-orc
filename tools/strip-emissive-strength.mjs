#!/usr/bin/env node
// Strip KHR_materials_emissive_strength from a .glb so ORC BLOOD (0.7.0) accepts it.
//
// ORC refuses any glTF extension except KHR_materials_specular. nature.glb uses
// KHR_materials_emissive_strength (one material, strength 1.5). We bake the strength into
// emissiveFactor (component-wise multiply, clamped to glTF's 0..1 range) and drop the
// extension from every material and from extensionsUsed/extensionsRequired.
//
// Usage: node tools/strip-emissive-strength.mjs <in.glb> <out.glb>
// Idempotent: a file without the extension is copied unchanged. Zero dependencies, Node 18+.
// The BIN chunk is copied byte for byte; only the JSON chunk is rewritten and repadded.

import fs from 'node:fs';
import path from 'node:path';

const EXT = 'KHR_materials_emissive_strength';
const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node tools/strip-emissive-strength.mjs <in.glb> <out.glb>');
  process.exit(2);
}

const buf = fs.readFileSync(input);
if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${input}: not a .glb (bad magic)`);
if (buf.readUInt32LE(4) !== 2) throw new Error(`${input}: glTF version ${buf.readUInt32LE(4)} is not 2`);
if (buf.readUInt32LE(8) !== buf.length) throw new Error(`${input}: header length ${buf.readUInt32LE(8)} != file size ${buf.length}`);

const jsonLen = buf.readUInt32LE(12);
if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error(`${input}: first chunk is not JSON`);
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));

// Remaining chunks (BIN and anything else) are passed through untouched.
const rest = buf.subarray(20 + jsonLen);

const report = [];
let baked = 0;
for (const mat of json.materials ?? []) {
  const ext = mat.extensions?.[EXT];
  if (!ext) continue;
  const strength = typeof ext.emissiveStrength === 'number' && Number.isFinite(ext.emissiveStrength) ? ext.emissiveStrength : 1;
  const before = mat.emissiveFactor ?? [0, 0, 0];
  const after = before.map((c) => Math.min(1, Math.max(0, c * strength)));
  const clamped = before.some((c, i) => c * strength > 1);
  mat.emissiveFactor = after;
  delete mat.extensions[EXT];
  if (Object.keys(mat.extensions).length === 0) delete mat.extensions;
  baked += 1;
  report.push(`  material "${mat.name ?? '(unnamed)'}": emissiveStrength ${strength} baked into emissiveFactor ${JSON.stringify(before.map((c) => +c.toFixed(4)))} -> ${JSON.stringify(after.map((c) => +c.toFixed(4)))}${clamped ? ' (clamped to 1; ORC already renders emissive 1 four times over)' : ''}`);
}

for (const key of ['extensionsUsed', 'extensionsRequired']) {
  if (!Array.isArray(json[key])) continue;
  const had = json[key].includes(EXT);
  json[key] = json[key].filter((e) => e !== EXT);
  if (json[key].length === 0) delete json[key];
  if (had) report.push(`  removed ${EXT} from ${key}`);
}

if (json.extensions && Object.keys(json.extensions).length === 0) delete json.extensions;

let jsonBytes = Buffer.from(JSON.stringify(json), 'utf8');
const pad = (4 - (jsonBytes.length % 4)) % 4;
if (pad) jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(pad, 0x20)]); // JSON chunk pads with spaces

const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0); // 'glTF'
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + jsonBytes.length + rest.length, 8);
header.writeUInt32LE(jsonBytes.length, 12);
header.writeUInt32LE(0x4e4f534a, 16); // 'JSON'

fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, Buffer.concat([header, jsonBytes, rest]));

console.log(`${path.basename(input)} -> ${output}: ${baked ? `baked ${EXT} (${baked} material${baked === 1 ? '' : 's'})` : `no ${EXT} present, copied as-is`}; ${buf.length} -> ${20 + jsonBytes.length + rest.length} bytes`);
for (const line of report) console.log(line);
