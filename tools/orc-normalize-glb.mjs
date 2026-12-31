#!/usr/bin/env node
// Bring a Dino Builder (Clay) .glb up to the ORC BLOOD 0.7.0 static-model standard, without touching the source file.
//
// ORC accepts a static model only when it is glTF 2.0 binary, metres, +Y up, FRONT TO -Z, indexed triangles with
// normals, no node matrices, no cameras/lights/skins/animations, and no extension except KHR_materials_specular.
// The Clay models already meet every point except two:
//   1. KHR_materials_emissive_strength on some materials (nature.glb). We bake the strength into emissiveFactor
//      (clamped to 0..1; ORC already draws an emissive of 1 four times over) and drop the extension.
//   2. Facing: Clay creatures are authored with the head at +X and the tail at -X; ORC's ahead is -Z.
//      `--yaw 90` adds a rotation of +90 degrees about +Y to every scene root, which takes +X to -Z.
//      This is exactly the runtime turn the game otherwise does with kit.turn_about(kit.UP, 1.5707964).
//
// Usage: node tools/orc-normalize-glb.mjs <in.glb> <out.glb> [--yaw DEG] [--no-strip] [--json]
// Idempotent for the extension strip; --yaw is applied whenever given, so do not run the same yaw twice.
// Zero dependencies, Node 18+. Only the JSON chunk is rewritten; the BIN chunk is copied byte for byte.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SUPPORTED = new Set(['KHR_materials_specular']);
const BAKE = 'KHR_materials_emissive_strength';

const args = process.argv.slice(2);
const positional = [];
let yawDeg = 0;
let strip = true;
let jsonOut = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--yaw') { yawDeg = Number(args[++i]); if (!Number.isFinite(yawDeg)) { console.error('--yaw needs degrees'); process.exit(2); } }
  else if (a === '--no-strip') strip = false;
  else if (a === '--json') jsonOut = true;
  else if (a === '-h' || a === '--help') { console.log('usage: node tools/orc-normalize-glb.mjs <in.glb> <out.glb> [--yaw DEG] [--no-strip] [--json]'); process.exit(0); }
  else positional.push(a);
}
const [input, output] = positional;
if (!input || !output) { console.error('usage: node tools/orc-normalize-glb.mjs <in.glb> <out.glb> [--yaw DEG] [--no-strip] [--json]'); process.exit(2); }

const buf = fs.readFileSync(input);
if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${input}: not a .glb (bad magic)`);
if (buf.readUInt32LE(4) !== 2) throw new Error(`${input}: glTF version ${buf.readUInt32LE(4)} is not 2`);
if (buf.readUInt32LE(8) !== buf.length) throw new Error(`${input}: header length ${buf.readUInt32LE(8)} != file size ${buf.length}`);
const jsonLen = buf.readUInt32LE(12);
if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error(`${input}: first chunk is not JSON`);
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
const rest = buf.subarray(20 + jsonLen); // BIN and any other chunks, untouched

const changes = [];

// 1. Extensions ORC does not accept.
if (strip) {
  let baked = 0;
  for (const mat of json.materials ?? []) {
    const ext = mat.extensions?.[BAKE];
    if (!ext) continue;
    const strength = typeof ext.emissiveStrength === 'number' && Number.isFinite(ext.emissiveStrength) ? ext.emissiveStrength : 1;
    const before = mat.emissiveFactor ?? [0, 0, 0];
    mat.emissiveFactor = before.map((c) => Math.min(1, Math.max(0, c * strength)));
    delete mat.extensions[BAKE];
    if (Object.keys(mat.extensions).length === 0) delete mat.extensions;
    baked += 1;
    changes.push(`material "${mat.name ?? '(unnamed)'}": ${BAKE} ${strength} baked into emissiveFactor ${JSON.stringify(before.map((c) => +c.toFixed(4)))} -> ${JSON.stringify(mat.emissiveFactor.map((c) => +c.toFixed(4)))}`);
  }
  for (const key of ['extensionsUsed', 'extensionsRequired']) {
    if (!Array.isArray(json[key])) continue;
    const kept = json[key].filter((e) => e !== BAKE || !strip);
    if (kept.length !== json[key].length) { json[key] = kept; changes.push(`removed ${BAKE} from ${key}`); }
    if (json[key].length === 0) delete json[key];
  }
  if (baked) changes.push(`baked ${BAKE} on ${baked} material${baked === 1 ? '' : 's'}`);
}

const unsupported = [...new Set([...(json.extensionsUsed ?? []), ...(json.extensionsRequired ?? [])])].filter((e) => !SUPPORTED.has(e));

// 2. Facing: turn every scene root about +Y so Clay's head at +X faces ORC's ahead at -Z.
if (yawDeg !== 0) {
  const rad = (yawDeg * Math.PI) / 180;
  const qy = [0, Math.sin(rad / 2), 0, Math.cos(rad / 2)]; // x, y, z, w
  const mul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const roots = new Set();
  for (const s of json.scenes ?? []) for (const n of s.nodes ?? []) roots.add(n);
  for (const r of roots) {
    const n = json.nodes[r];
    if (n.matrix) throw new Error(`${input}: node ${r} has a matrix; ORC refuses node matrices, flatten it first`);
    n.rotation = mul(qy, n.rotation ?? [0, 0, 0, 1]).map((v) => +v.toFixed(7));
    changes.push(`root node "${n.name ?? r}" turned ${yawDeg} deg about +Y (quaternion ${JSON.stringify(n.rotation)})`);
  }
}

let jsonBytes = Buffer.from(JSON.stringify(json), 'utf8');
const pad = (4 - (jsonBytes.length % 4)) % 4;
if (pad) jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(pad, 0x20)]);
const header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67, 0); // glTF
header.writeUInt32LE(2, 4);
header.writeUInt32LE(20 + jsonBytes.length + rest.length, 8);
header.writeUInt32LE(jsonBytes.length, 12);
header.writeUInt32LE(0x4e4f534a, 16); // JSON
const out = Buffer.concat([header, jsonBytes, rest]);
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, out);

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const tris = (json.meshes ?? []).reduce((sum, m) => sum + (m.primitives ?? []).reduce((s, p) => s + (p.indices !== undefined && json.accessors?.[p.indices] ? json.accessors[p.indices].count / 3 : 0), 0), 0);
const summary = {
  input: path.resolve(input),
  output: path.resolve(output),
  bytesIn: buf.length,
  bytesOut: out.length,
  sha256In: sha(buf),
  sha256Out: sha(out),
  triangles: tris,
  primitives: (json.meshes ?? []).reduce((s, m) => s + (m.primitives ?? []).length, 0),
  materials: (json.materials ?? []).length,
  nodes: (json.nodes ?? []).length,
  extensionsUsed: json.extensionsUsed ?? [],
  unsupportedExtensions: unsupported,
  yawDeg,
  changes,
};
if (jsonOut) console.log(JSON.stringify(summary, null, 1));
else {
  console.log(`${path.basename(input)} -> ${output}: ${buf.length} -> ${out.length} bytes, ${tris} triangles`);
  for (const c of changes) console.log(`  - ${c}`);
  if (unsupported.length) console.log(`  ! still has extensions ORC refuses: ${unsupported.join(', ')}`);
}
