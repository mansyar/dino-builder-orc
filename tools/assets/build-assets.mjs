#!/usr/bin/env node
// Phase 1 asset pipeline: splits the Clay-authored Dino Builder art into ORC BLOOD standard models.
//
//   node tools/assets/build-assets.mjs [--src DIR] [--out DIR] [--data FILE] [--json]
//
// Reads D:\Projects\dino-builder\assets\models (read-only) and writes into game/assets:
//   dinos/<id>/<part>.glb         body, head, tail, leg_fl, leg_fr, leg_bl, leg_br - one file per moving part,
//                                 origin at its joint, front to -Z (+90 degree yaw baked as the root rotation)
//   dinos/<id>/screw_<key>.glb    the screw of that part, origin at the screw seat, +Y along the screw axis
//   tools/screwdriver.glb, tools/wrench.glb
//   rooms/playroom.glb            the stage (emissive-strength extension baked)
//   nature/<name>.glb             the 32 habitat prototypes, one file each, origin at each prototype's pivot
// and regenerates game/game/rig_data.blood: model list (about chain), model indices and every part/screw transform.
//
// What it changes against the Clay files, and why:
//   - one file per moving thing (ORC kit moves whole files only) with its own pivot;
//   - KHR_materials_emissive_strength baked into emissiveFactor (ORC refuses that extension);
//   - +90 degrees about +Y so the toy faces -Z (ORC front) instead of +X (Clay front);
//   - unused accessors/materials are dropped and the binary buffer is repacked, nothing else is touched.
// Zero dependencies (Node 18+).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(HERE, '..', '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback; };
const has = (name) => args.includes(name);
if (has('-h') || has('--help')) {
  console.log('usage: node tools/assets/build-assets.mjs [--src DIR] [--out DIR] [--data FILE] [--json]');
  process.exit(0);
}
const SRC = path.resolve(opt('--src', 'D:/Projects/dino-builder/assets/models'));
const OUT = path.resolve(opt('--out', path.join(WORKSPACE, 'game', 'assets')));
const DATA = path.resolve(opt('--data', path.join(WORKSPACE, 'game', 'game', 'rig_data.blood')));
const TEXDIR = path.resolve(opt('--textures', path.join(WORKSPACE, 'game', 'art', 'textures'))); // rasterized PNGs, embedded into playroom.glb, not published
const asJson = has('--json');
const log = (...a) => { if (!asJson) console.log(...a); };

const YAW_DEG = 90; // Clay front +X -> ORC front -Z

// ---------- GLB ---------------------------------------------------------------------------------------------------
function readGlbBuffer(b, file = 'buffer') {
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546c67) throw new Error(`not a GLB: ${file}`);
  const total = Math.min(b.readUInt32LE(8), b.length);
  let off = 12;
  let json = null;
  let bin = Buffer.alloc(0);
  while (off + 8 <= total) {
    const len = b.readUInt32LE(off);
    const type = b.readUInt32LE(off + 4);
    const data = b.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
    else if (type === 0x004e4942) bin = Buffer.from(data);
    off += 8 + len;
  }
  if (!json) throw new Error(`no JSON chunk: ${file}`);
  return { json, bin };
}
function readGlb(file) { return readGlbBuffer(fs.readFileSync(file), file); }

function writeGlb(json, bin) {
  const jb = Buffer.from(JSON.stringify(json), 'utf8');
  const jchunk = Buffer.concat([jb, Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20)]);
  const bchunk = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4, 0)]);
  const total = 12 + 8 + jchunk.length + (bin.length ? 8 + bchunk.length : 0);
  const out = Buffer.alloc(total);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jchunk.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jchunk.copy(out, 20);
  if (bin.length) {
    const o = 20 + jchunk.length;
    out.writeUInt32LE(bchunk.length, o);
    out.writeUInt32LE(0x004e4942, o + 4);
    bchunk.copy(out, o + 8);
  }
  return out;
}

// ---------- quaternions (glTF order x, y, z, w) -------------------------------------------------------------------
const qId = [0, 0, 0, 1];
const qYaw = (deg) => { const a = (deg * Math.PI) / 360; return [0, Math.sin(a), 0, Math.cos(a)]; };
const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qRot = (q, v) => {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
};
const vlen = (v) => Math.hypot(v[0], v[1], v[2]);
const vnorm = (v) => { const l = vlen(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------- model extraction --------------------------------------------------------------------------------------
// Copies a subtree of nodes from a source document into a standalone GLB: a synthetic root (name, optional yaw
// rotation), the kept children, and only the meshes, materials, accessors and buffer views they use.
function extractModel(src, { name, roots, yawDeg = 0 }) {
  const out = { nodes: [], meshes: [], accessors: [], bufferViews: [], materials: [] };
  const chunks = [];
  let binLen = 0;
  const viewMap = new Map();
  const accMap = new Map();
  const matMap = new Map();
  const meshMap = new Map();
  const stats = { triangles: 0, primitives: 0, vertices: 0 };

  const copyView = (vi) => {
    if (viewMap.has(vi)) return viewMap.get(vi);
    const v = src.json.bufferViews[vi];
    if ((v.buffer ?? 0) !== 0) throw new Error('only one buffer is supported');
    const start = v.byteOffset || 0;
    const pad = (4 - (binLen % 4)) % 4;
    if (pad) { chunks.push(Buffer.alloc(pad)); binLen += pad; }
    chunks.push(Buffer.from(src.bin.subarray(start, start + v.byteLength)));
    const nv = { buffer: 0, byteOffset: binLen, byteLength: v.byteLength };
    if (v.byteStride) nv.byteStride = v.byteStride;
    if (v.target) nv.target = v.target;
    binLen += v.byteLength;
    out.bufferViews.push(nv);
    viewMap.set(vi, out.bufferViews.length - 1);
    return viewMap.get(vi);
  };
  const copyAccessor = (ai) => {
    if (accMap.has(ai)) return accMap.get(ai);
    const a = src.json.accessors[ai];
    if (a.sparse) throw new Error('sparse accessors are not supported');
    const c = { ...a };
    delete c.bufferView;
    if (a.bufferView !== undefined) c.bufferView = copyView(a.bufferView);
    out.accessors.push(c);
    accMap.set(ai, out.accessors.length - 1);
    return accMap.get(ai);
  };
  const copyMaterial = (mi) => {
    if (mi === undefined) return undefined;
    if (matMap.has(mi)) return matMap.get(mi);
    const m = JSON.parse(JSON.stringify(src.json.materials[mi]));
    if (m.extensions) {
      const es = m.extensions.KHR_materials_emissive_strength;
      if (es) {
        const s = es.emissiveStrength ?? 1;
        if (m.emissiveFactor) m.emissiveFactor = m.emissiveFactor.map((v) => Math.min(1, v * s));
        delete m.extensions.KHR_materials_emissive_strength;
      }
      const left = Object.keys(m.extensions).filter((k) => k !== 'KHR_materials_specular');
      if (left.length) throw new Error(`unsupported material extension: ${left.join(', ')}`);
      if (m.extensions.KHR_materials_specular) m.extensions = { KHR_materials_specular: m.extensions.KHR_materials_specular };
      else delete m.extensions;
    }
    out.materials.push(m);
    matMap.set(mi, out.materials.length - 1);
    return matMap.get(mi);
  };
  const copyMesh = (mi) => {
    if (meshMap.has(mi)) return meshMap.get(mi);
    const m = src.json.meshes[mi];
    const nm = { name: m.name ?? `mesh${mi}`, primitives: [] };
    for (const p of m.primitives) {
      if (p.extensions) throw new Error('mesh primitive extensions are not supported');
      if ((p.mode ?? 4) !== 4) throw new Error('only triangle lists are supported');
      const attrs = {};
      for (const [k, ai] of Object.entries(p.attributes)) attrs[k] = copyAccessor(ai);
      const np = { attributes: attrs, mode: 4 };
      if (p.indices !== undefined) np.indices = copyAccessor(p.indices);
      const mat = copyMaterial(p.material);
      if (mat !== undefined) np.material = mat;
      nm.primitives.push(np);
      const pos = src.json.accessors[p.attributes.POSITION];
      const indexCount = p.indices !== undefined ? src.json.accessors[p.indices].count : pos.count;
      stats.triangles += indexCount / 3;
      stats.primitives += 1;
      stats.vertices += pos.count;
    }
    out.meshes.push(nm);
    meshMap.set(mi, out.meshes.length - 1);
    return meshMap.get(mi);
  };

  const addNode = (si) => {
    const n = src.json.nodes[si];
    if (n.matrix) throw new Error(`node ${n.name} uses a matrix`);
    if (n.skin !== undefined || n.camera !== undefined || n.extensions) throw new Error(`node ${n.name} has unsupported data`);
    const ni = out.nodes.length;
    out.nodes.push({});
    const nn = { name: n.name ?? `node${si}` };
    if (n.translation) nn.translation = n.translation.slice();
    if (n.rotation) nn.rotation = n.rotation.slice();
    if (n.scale) nn.scale = n.scale.slice();
    if (n.mesh !== undefined) nn.mesh = copyMesh(n.mesh);
    out.nodes[ni] = nn;
    if (n.children && n.children.length) {
      const kids = n.children.filter((c) => roots.keepChild ? roots.keepChild(c) : true).map(addNode);
      if (kids.length) nn.children = kids;
    }
    return ni;
  };

  const root = { name };
  if (yawDeg) { root.rotation = qYaw(yawDeg); root.name = name; }
  out.nodes.push(root);
  const rootIndex = out.nodes.length - 1;
  const kids = roots.seeds.map(addNode);
  if (kids.length) root.children = kids;

  const json = {
    asset: { version: '2.0', generator: 'dino-builder-orc tools/assets/build-assets.mjs' },
    scene: 0,
    scenes: [{ nodes: [rootIndex] }],
    nodes: out.nodes,
    meshes: out.meshes,
    accessors: out.accessors,
    bufferViews: out.bufferViews,
    buffers: [{ byteLength: binLen }],
  };
  if (out.materials.length) json.materials = out.materials;
  if (stats.triangles !== Math.round(stats.triangles)) throw new Error('non-integer triangle count');
  return { glb: writeGlb(json, Buffer.concat(chunks)), stats };
}

// ---------- stage textures (Clay's src/game/stage.ts mapping) -------------------------------------------------------
// Clay painted the playroom with SVG textures. ORC reads pictures embedded in the GLB, so the PNGs that
// tools/assets/rasterize-textures.mjs makes from the SVGs are appended to the stage GLB, and each named mesh gets
// planar TEXCOORD_0 + a baseColorTexture material.
const STAGE_TEXTURES = [
  { node: 'MatTop', png: 'playmat', mode: 'fit', v: 'z' },
  { node: 'TableTop', png: 'wood', mode: 'tile', tile: 3.6, v: 'z' },
  { node: 'WallUpper', png: 'wallpaper', mode: 'tile', tile: 2.8, v: 'yUp' },
  { node: 'PosterArtL', png: 'poster', mode: 'fit', v: 'yUp' },
  { node: 'PosterArtR', png: 'poster_rainbow', mode: 'fit', v: 'yUp' },
  { node: 'ToolPad', png: 'toolpad', mode: 'fit', v: 'z' },
];
function readFloats(json, bin, ai, comps) {
  const a = json.accessors[ai];
  const v = json.bufferViews[a.bufferView];
  if (a.componentType !== 5126 || a.type !== (comps === 3 ? 'VEC3' : 'VEC2')) throw new Error(`unexpected accessor layout ${a.type}/${a.componentType}`);
  const stride = v.byteStride || comps * 4;
  const base = (v.byteOffset || 0) + (a.byteOffset || 0);
  const out = new Float32Array(a.count * comps);
  for (let i = 0; i < a.count; i++) for (let c = 0; c < comps; c++) out[i * comps + c] = bin.readFloatLE(base + i * stride + c * 4);
  return out;
}
function bakeStageTextures(glb, texDir, log) {
  let { json, bin } = readGlbBuffer(glb, 'playroom');
  let len = bin.length;
  const append = (buf) => {
    const pad = (4 - (len % 4)) % 4;
    if (pad) { bin = Buffer.concat([bin, Buffer.alloc(pad)]); len += pad; }
    const view = { buffer: 0, byteOffset: len, byteLength: buf.length };
    bin = Buffer.concat([bin, buf]); len += buf.length;
    json.bufferViews.push(view);
    return json.bufferViews.length - 1;
  };
  json.images = json.images || [];
  json.textures = json.textures || [];
  json.samplers = json.samplers || [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  const baked = [];
  for (const spec of STAGE_TEXTURES) {
    const nodes = json.nodes.filter((n) => n.name === spec.node && n.mesh !== undefined);
    if (!nodes.length) { log(`  note: stage has no node ${spec.node}`); continue; }
    const pngFile = path.join(texDir, `${spec.png}.png`);
    if (!fs.existsSync(pngFile)) { log(`  note: ${spec.png}.png missing, ${spec.node} stays plain`); continue; }
    const imageView = append(fs.readFileSync(pngFile));
    json.images.push({ bufferView: imageView, mimeType: 'image/png', name: spec.png });
    json.textures.push({ source: json.images.length - 1, sampler: 0 });
    const texture = json.textures.length - 1;
    json.materials.push({
      name: `tex_${spec.png}`,
      pbrMetallicRoughness: { baseColorTexture: { index: texture }, metallicFactor: 0.0, roughnessFactor: 0.85 },
    });
    const material = json.materials.length - 1;
    for (const node of nodes) {
      const mesh = json.meshes[node.mesh];
      const t = node.translation ?? [0, 0, 0];
      for (const prim of mesh.primitives) {
        const pos = readFloats(json, bin, prim.attributes.POSITION, 3);
        const n = pos.length / 3;
        let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity, minz = Infinity, maxz = -Infinity;
        for (let i = 0; i < n; i++) {
          const x = pos[i * 3] + t[0], y = pos[i * 3 + 1] + t[1], z = pos[i * 3 + 2] + t[2];
          if (x < minx) minx = x; if (x > maxx) maxx = x;
          if (y < miny) miny = y; if (y > maxy) maxy = y;
          if (z < minz) minz = z; if (z > maxz) maxz = z;
        }
        const uv = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
          const x = pos[i * 3] + t[0], y = pos[i * 3 + 1] + t[1], z = pos[i * 3 + 2] + t[2];
          let u, v;
          if (spec.mode === 'tile') {
            u = x / spec.tile;
            v = spec.v === 'z' ? z / spec.tile : -y / spec.tile;
          } else if (spec.v === 'z') {
            u = (x - minx) / (maxx - minx);
            v = (z - minz) / (maxz - minz); // v=0 (top of the picture) at the wall side
          } else {
            u = (x - minx) / (maxx - minx);
            v = (maxy - y) / (maxy - miny); // v=0 at the top
          }
          uv[i * 2] = u; uv[i * 2 + 1] = v;
        }
        const uvBuf = Buffer.from(uv.buffer, uv.byteOffset, uv.byteLength);
        const uvView = append(uvBuf);
        json.accessors.push({ bufferView: uvView, componentType: 5126, count: n, type: 'VEC2' });
        prim.attributes.TEXCOORD_0 = json.accessors.length - 1;
        prim.material = material;
      }
    }
    baked.push(`${spec.node}<-${spec.png}.png`);
  }
  json.buffers[0].byteLength = len;
  return { glb: writeGlb(json, bin), baked };
}

// ---------- scene graph helpers -----------------------------------------------------------------------------------
function findDinoRig(json, file) {
  const roots = json.scenes[json.scene ?? 0].nodes;
  if (roots.length !== 1) throw new Error(`${file}: expected one scene root, got ${roots.length}`);
  return roots[0];
}
function childByName(json, parent, name) {
  for (const c of json.nodes[parent].children ?? []) if (json.nodes[c].name === name) return c;
  return -1;
}
// First node named `name` under `from` (depth first), skipping nothing.
function findNode(json, from, name) {
  const n = json.nodes[from];
  if (n.name === name) return from;
  for (const c of n.children ?? []) { const hit = findNode(json, c, name); if (hit >= 0) return hit; }
  return -1;
}
// Path of node indices from `from` (exclusive) to `name` (inclusive), or null.
function pathTo(json, from, name) {
  for (const c of json.nodes[from].children ?? []) {
    if (json.nodes[c].name === name) return [c];
    const sub = pathTo(json, c, name);
    if (sub) return [c, ...sub];
  }
  return null;
}
// Transform of node n relative to its parent: { t, q, s }.
function localTrs(n) {
  if (n.matrix) throw new Error('matrix nodes are not supported');
  return { t: n.translation ?? [0, 0, 0], q: n.rotation ?? qId, s: n.scale ?? [1, 1, 1] };
}
// Compose parent * child (TRS without shear).
function compose(a, b) {
  return {
    t: vadd(qRot(a.q, [b.t[0] * a.s[0], b.t[1] * a.s[1], b.t[2] * a.s[2]]), a.t),
    q: qMul(a.q, b.q),
    s: [a.s[0] * b.s[0], a.s[1] * b.s[1], a.s[2] * b.s[2]],
  };
}
function isIdentityTrs(x) {
  return Math.abs(x.t[0]) + Math.abs(x.t[1]) + Math.abs(x.t[2]) < 1e-9 &&
    Math.abs(x.q[0]) + Math.abs(x.q[1]) + Math.abs(x.q[2]) < 1e-9 && Math.abs(Math.abs(x.q[3]) - 1) < 1e-9 &&
    Math.abs(x.s[0] - 1) + Math.abs(x.s[1] - 1) + Math.abs(x.s[2] - 1) < 1e-9;
}

// ---------- build plan --------------------------------------------------------------------------------------------
const DINOS = [
  { id: 'trike', file: 'dino.glb', name: 'Triceratops' },
  { id: 'trex', file: 'trex.glb', name: 'T-Rex' },
  { id: 'brachio', file: 'brachio.glb', name: 'Brachiosaurus' },
  { id: 'steg', file: 'steg.glb', name: 'Stegosaurus' },
  { id: 'ptero', file: 'pterodactyl.glb', name: 'Pterodactyl' },
  { id: 'sarc', file: 'sarcosuchus.glb', name: 'Sarcosuchus' },
  { id: 'mega', file: 'megalodon.glb', name: 'Megalodon' },
  { id: 'anky', file: 'anky.glb', name: 'Ankylosaurus' },
  { id: 'para', file: 'para.glb', name: 'Parasaurolophus' },
];
const PARTS = ['Body', 'Head', 'Tail', 'LegFL', 'LegFR', 'LegBL', 'LegBR'];
const PART_FILES = ['body', 'head', 'tail', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br'];
// cross screws use the yellow screwdriver (0), hex bolts the red wrench (1)
const SCREW_TOOL = { Body: 1, Head: 0, Tail: 0, LegFL: 0, LegFR: 0, LegBL: 1, LegBR: 1 };

const models = []; // { file, sha256, bytes, triangles }
const written = [];
function emit(relFile, glb, stats) {
  const abs = path.join(OUT, relFile);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, glb);
  const sha256 = crypto.createHash('sha256').update(glb).digest('hex');
  models.push({ file: relFile, model: relFile, sha256, bytes: glb.length, triangles: stats.triangles });
  written.push(relFile);
  return { index: models.length - 1, sha256, bytes: glb.length };
}
function modelIndex() { return models.length; } // index the next emitted model will get

const Q0 = qYaw(YAW_DEG);
const rigData = { partModel: [], screwModel: [], partAt: [], screws: [] };
let totalTris = 0;

// --- dinos ---
for (const d of DINOS) {
  const src = readGlb(path.join(SRC, d.file));
  const rig = findDinoRig(src.json, d.file);
  if (src.json.nodes[rig].name !== 'DinoRig') throw new Error(`${d.file}: root is ${src.json.nodes[rig].name}`);
  for (let p = 0; p < PARTS.length; p++) {
    const key = PARTS[p];
    const partNode = childByName(src.json, rig, 'Part' + key);
    if (partNode < 0) throw new Error(`${d.file}: no Part${key}`);
    const partTrs = localTrs(src.json.nodes[partNode]);
    if (Math.abs(partTrs.q[0]) + Math.abs(partTrs.q[1]) + Math.abs(partTrs.q[2]) > 1e-9 || Math.abs(Math.abs(partTrs.q[3]) - 1) > 1e-9) throw new Error(`${d.file}: Part${key} is rotated`);
    if (Math.abs(partTrs.s[0] - 1) + Math.abs(partTrs.s[1] - 1) + Math.abs(partTrs.s[2] - 1) > 1e-9) throw new Error(`${d.file}: Part${key} is scaled`);

    // screw path (relative to the part): ScrewBoss/ScrewBody on Megalodon, Screw<Key> otherwise
    const spath = pathTo(src.json, partNode, 'Screw' + key);
    if (!spath) throw new Error(`${d.file}: no Screw${key} under Part${key}`);
    const screwNode = spath[spath.length - 1];
    const screwParent = spath.length > 1 ? spath[spath.length - 2] : partNode;
    // make sure nothing else hangs under the parent chain we drop
    for (const sp of spath) { const node = src.json.nodes[sp]; if (node.mesh !== undefined) throw new Error(`${d.file}: screw path node ${node.name} carries a mesh`); }
    for (let i = 0; i < spath.length - 1; i++) {
      const sp = spath[i];
      const others = (src.json.nodes[sp].children ?? []).filter((c) => c !== spath[i + 1]);
      if (others.length) throw new Error(`${d.file}: screw parent ${src.json.nodes[sp].name} has other children`);
    }
    let seatRel = { t: [0, 0, 0], q: qId, s: [1, 1, 1] };
    for (const sp of spath) seatRel = compose(seatRel, localTrs(src.json.nodes[sp]));
    if (Math.abs(seatRel.s[0] - 1) + Math.abs(seatRel.s[1] - 1) + Math.abs(seatRel.s[2] - 1) > 1e-9) throw new Error(`${d.file}: screw ${key} is scaled`);

    // part model: children of the part, minus the screw subtree
    const dropChild = spath[0];
    const partModelIndex = modelIndex();
    const partInfo = extractModel(src, {
      name: PART_FILES[p],
      roots: { seeds: (src.json.nodes[partNode].children ?? []).filter((c) => c !== dropChild), keepChild: (c) => c !== dropChild },
      yawDeg: YAW_DEG,
    });
    emit(`dinos/${d.id}/${PART_FILES[p]}.glb`, partInfo.glb, partInfo.stats);

    // screw model: children of the screw node (screw-local space)
    const screwModelIndex = modelIndex();
    const screwInfo = extractModel(src, {
      name: 'screw_' + key.toLowerCase(),
      roots: { seeds: src.json.nodes[screwNode].children ?? [] },
      yawDeg: YAW_DEG,
    });
    emit(`dinos/${d.id}/screw_${key.toLowerCase()}.glb`, screwInfo.glb, screwInfo.stats);

    // data, all in ORC space (yaw +90 applied): slot = Q0 * part translation
    const slot = qRot(Q0, partTrs.t);
    const seat = qRot(Q0, seatRel.t);
    const axis = vnorm(qRot(Q0, qRot(seatRel.q, [0, 1, 0])));
    // tilt axis: horizontal, perpendicular to the screw axis (same rule as Clay's game.ts)
    let tilt = [1 - axis[0] * axis[0], -axis[1] * axis[0], -axis[2] * axis[0]];
    if (vlen(tilt) < 0.1) tilt = [-axis[0] * axis[2], -axis[1] * axis[2], 1 - axis[2] * axis[2]];
    tilt = vnorm(tilt);
    const quat = qMul(Q0, seatRel.q);
    rigData.partModel.push(partModelIndex);
    rigData.screwModel.push(screwModelIndex);
    rigData.partAt.push(slot);
    rigData.screws.push({ key, tool: SCREW_TOOL[key], seat, axis, tilt, quat });
    totalTris += partInfo.stats.triangles + screwInfo.stats.triangles;
  }
  log(`dino ${d.id.padEnd(8)} ok`);
}

// --- tools ---
const toolsSrc = readGlb(path.join(SRC, 'tools.glb'));
const toolsRoot = findDinoRig(toolsSrc.json, 'tools.glb');
const toolIndex = {};
for (const [name, file] of [['Screwdriver', 'screwdriver'], ['Wrench', 'wrench']]) {
  const node = childByName(toolsSrc.json, toolsRoot, name);
  if (node < 0) throw new Error(`tools.glb: no ${name}`);
  const trs = localTrs(toolsSrc.json.nodes[node]);
  if (!isIdentityTrs(trs)) throw new Error(`tools.glb: ${name} has its own transform`);
  const mi = modelIndex();
  const info = extractModel(toolsSrc, { name: file, roots: { seeds: toolsSrc.json.nodes[node].children ?? [] } });
  emit(`tools/${file}.glb`, info.glb, info.stats);
  toolIndex[name] = mi;
}

// --- playroom stage ---
const stageSrc = readGlb(path.join(SRC, 'stage.glb'));
const stageRoot = findDinoRig(stageSrc.json, 'stage.glb');
if (stageSrc.json.nodes[stageRoot].name !== 'Stage') throw new Error(`stage.glb: root is ${stageSrc.json.nodes[stageRoot].name}`);
const stageIndex = modelIndex();
const stageInfo = extractModel(stageSrc, { name: 'playroom', roots: { seeds: stageSrc.json.nodes[stageRoot].children ?? [] } });
const stageBaked = bakeStageTextures(stageInfo.glb, TEXDIR, (m) => log(m));
if (stageBaked.baked.length) log(`  playroom textures: ${stageBaked.baked.join(', ')}`);
emit('rooms/playroom.glb', stageBaked.glb, stageInfo.stats);

// --- nature prototypes ---
const natureSrc = readGlb(path.join(SRC, 'nature.glb'));
const natureRoot = findDinoRig(natureSrc.json, 'nature.glb');
if (natureSrc.json.nodes[natureRoot].name !== 'Nature') throw new Error(`nature.glb: root is ${natureSrc.json.nodes[natureRoot].name}`);
const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').toLowerCase();
const nature = [];
for (const c of natureSrc.json.nodes[natureRoot].children ?? []) {
  const name = natureSrc.json.nodes[c].name;
  const trs = localTrs(natureSrc.json.nodes[c]);
  if (Math.abs(trs.q[0]) + Math.abs(trs.q[1]) + Math.abs(trs.q[2]) > 1e-9 || Math.abs(Math.abs(trs.q[3]) - 1) > 1e-9) log(`  note: nature prototype ${name} keeps its own rotation in its children`);
  const mi = modelIndex();
  const info = extractModel(natureSrc, { name: snake(name), roots: { seeds: natureSrc.json.nodes[c].children ?? [], keepChild: () => true } });
  emit(`nature/${snake(name)}.glb`, info.glb, info.stats);
  nature.push({ name, file: `nature/${snake(name)}.glb`, model: mi });
}

// ---------- generated Blood data ----------------------------------------------------------------------------------
const f = (x) => { let s = Number(x).toFixed(6); if (s === '-0.000000') s = '0.000000'; return s; };
const vec = (v) => `kit.vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;
const turn = (q) => `kit.Turn { x: ${f(q[0])}, y: ${f(q[1])}, z: ${f(q[2])}, w: ${f(q[3])} }`;
const allModels = models.map((m) => m.file);
let src = '';
src += '// GENERATED by tools/assets/build-assets.mjs. Do not edit by hand; re-run the script instead.\n';
src += '// Model order = the order of kit.About.model(..) calls in add_models below = .Model(n) indices.\n';
src += 'namespace game\n\n';
src += `pub const DINO_COUNT: u32 = ${DINOS.length}\n`;
src += `pub const PART_COUNT: u32 = ${PARTS.length}\n`;
src += `pub const SCREW_COUNT: u32 = ${PARTS.length}\n`;
src += `pub const TOOL_DRIVER: u32 = ${toolIndex.Screwdriver}\n`;
src += `pub const TOOL_WRENCH: u32 = ${toolIndex.Wrench}\n`;
src += `pub const MODEL_PLAYROOM: u32 = ${stageIndex}\n\n`;
src += '@derive(Copy)\npub struct ScrewDef {\n    pub key: u32,\n    pub tool: u32,\n    pub seat: kit.Vec3,\n    pub axis: kit.Vec3,\n    pub tilt: kit.Vec3,\n    pub quat: kit.Turn,\n}\n\n';
src += '// [dino * 7 + part], part 0..6 = Body, Head, Tail, LegFL, LegFR, LegBL, LegBR\n';
src += `pub const DINO_PART_MODEL: [u32; ${rigData.partModel.length}] = [${rigData.partModel.join(', ')}]\n`;
src += `pub const DINO_SCREW_MODEL: [u32; ${rigData.screwModel.length}] = [${rigData.screwModel.join(', ')}]\n`;
src += `pub const DINO_PART_AT: [kit.Vec3; ${rigData.partAt.length}] = [\n${rigData.partAt.map((v) => '    ' + vec(v) + ',').join('\n')}\n]\n`;
src += `pub const DINO_SCREW: [ScrewDef; ${rigData.screws.length}] = [\n${rigData.screws.map((s, i) => `    ScrewDef { key: ${i % 7}, tool: ${s.tool}, seat: ${vec(s.seat)}, axis: ${vec(s.axis)}, tilt: ${vec(s.tilt)}, quat: ${turn(s.quat)} },`).join('\n')}\n]\n\n`;
src += `pub const NATURE_MODEL: [u32; ${nature.length}] = [${nature.map((n) => n.model).join(', ')}]\n`;
for (const n of nature) src += `pub const NATURE_${n.name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase()}: u32 = ${n.model}\n`;
src += '\n// Every model of this game, in index order: eager ones first (the picker needs them for the first picture), later ones after.\n';
src += 'pub fn add_models(move a: kit.About) -> kit.About {\n';
src += '    let a = a\n';
for (let i = 0; i < allModels.length; i++) {
  src += `        .model("${allModels[i]}")`;
  if (i % 4 === 3 && i + 1 < allModels.length) src += '\n    a = a\n';
  else if (i + 1 < allModels.length) src += '\n';
  else src += '\n';
}
src += '    a = a.later(MAY_COME_LATER)\n';
src += '    a\n}\n\n';
src += '// The models that may arrive while one plays: everything except the first dino (Triceratops), the two tools and the playroom.\n';
const laterFiles = models.slice(14).filter((m) => m.file !== 'tools/screwdriver.glb' && m.file !== 'tools/wrench.glb' && m.file !== 'rooms/playroom.glb').map((m) => m.file);
src += `pub const MAY_COME_LATER: [str; ${laterFiles.length}] = [${laterFiles.map((x) => JSON.stringify(x)).join(', ')}]\n`;
fs.mkdirSync(path.dirname(DATA), { recursive: true });
fs.writeFileSync(DATA, src);

// ---------- report ------------------------------------------------------------------------------------------------
const manifest = {
  source: 'D:/Projects/dino-builder/assets/models (Clay Engine 0.5.10, commit 556eea1, read-only)',
  yawDeg: YAW_DEG,
  modelCount: models.length,
  totalTriangles: models.reduce((s, m) => s + m.triangles, 0),
  totalBytes: models.reduce((s, m) => s + m.bytes, 0),
  models,
  dataFile: path.relative(WORKSPACE, DATA).replace(/\\/g, '/'),
};
const manifestFile = path.join(WORKSPACE, 'game', 'models.json');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + '\n');
if (asJson) console.log(JSON.stringify({ ok: true, modelCount: manifest.modelCount, totalTriangles: manifest.totalTriangles, totalBytes: manifest.totalBytes, dataFile: manifest.dataFile, manifest: manifestFile }, null, 1));
else {
  log(`${models.length} models, ${manifest.totalTriangles.toLocaleString('en-US')} triangles, ${(manifest.totalBytes / 1024 / 1024).toFixed(2)} MB -> ${OUT}`);
  log(`data -> ${DATA}`);
}
