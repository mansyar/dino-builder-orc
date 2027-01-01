#!/usr/bin/env node
// Hybrid dino art pipeline: the nine Clay-authored toy dinos, converted to ORC BLOOD standard.
//
//   node tools/assets/clay-dinos.mjs [--src DIR] [--out DIR] [--data FILE] [--json]
//
// Reads D:\Projects\dino-builder\assets\models (read-only) and writes into assets/dinos:
//   dinos/<id>/<part>.glb   body, head, tail, leg_fl, leg_fr, leg_bl, leg_br - one moving part per file,
//                           origin at its joint, front to -Z (+90 degree yaw baked as the root rotation),
//                           the part's own Clay screw subtree removed (the ORC-made shared screw is used).
// It also regenerates game/rig_data.blood (model order, part slots, screw seats) and CREDITS.md.
//
// Small props (screw, screwdriver, wrench) stay ORC-native `orc make` models in assets/*.glb;
// they are listed here at fixed indices (MODEL_SCREW, TOOL_DRIVER, TOOL_WRENCH).
//
// What changes against the Clay files: one file per moving thing, KHR_materials_emissive_strength baked into
// emissiveFactor, +90 degrees about +Y so the toy faces -Z, unused accessors/materials dropped, binary repacked.
// Zero dependencies (Node 18+).

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const WORKSPACE = path.resolve(HERE, '..', '..')
const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback; };
const has = (name) => args.includes(name);
if (has('-h') || has('--help')) {
  console.log('usage: node tools/assets/clay-dinos.mjs [--src DIR] [--out DIR] [--data FILE] [--json]');
  process.exit(0);
}
const SRC = path.resolve(opt('--src', 'D:/Projects/dino-builder/assets/models'));
const OUT = path.resolve(opt('--out', path.join(WORKSPACE, 'assets')));
const DATA = path.resolve(opt('--data', path.join(WORKSPACE, 'game', 'rig_data.blood')));
const asJson = has('--json');
const log = (...a) => { if (!asJson) console.log(...a); };

const YAW_DEG = 90; // Clay front +X -> ORC front -Z

// ---------- GLB ---------------------------------------------------------------------------------------------------
function readGlb(file) {
  const b = fs.readFileSync(file);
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
    asset: { version: '2.0', generator: 'dino-builder-orc tools/assets/clay-dinos.mjs' },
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
function pathTo(json, from, name) {
  for (const c of json.nodes[from].children ?? []) {
    if (json.nodes[c].name === name) return [c];
    const sub = pathTo(json, c, name);
    if (sub) return [c, ...sub];
  }
  return null;
}
function localTrs(n) {
  if (n.matrix) throw new Error('matrix nodes are not supported');
  return { t: n.translation ?? [0, 0, 0], q: n.rotation ?? qId, s: n.scale ?? [1, 1, 1] };
}
function compose(a, b) {
  return {
    t: vadd(qRot(a.q, [b.t[0] * a.s[0], b.t[1] * a.s[1], b.t[2] * a.s[2]]), a.t),
    q: qMul(a.q, b.q),
    s: [a.s[0] * b.s[0], a.s[1] * b.s[1], a.s[2] * b.s[2]],
  };
}

// ---------- build plan --------------------------------------------------------------------------------------------
const DINOS = [
  { id: 'trike', file: 'dino.glb' },
  { id: 'trex', file: 'trex.glb' },
  { id: 'brachio', file: 'brachio.glb' },
  { id: 'steg', file: 'steg.glb' },
  { id: 'ptero', file: 'pterodactyl.glb' },
  { id: 'sarc', file: 'sarcosuchus.glb' },
  { id: 'mega', file: 'megalodon.glb' },
  { id: 'anky', file: 'anky.glb' },
  { id: 'para', file: 'para.glb' },
];
const PARTS = ['Body', 'Head', 'Tail', 'LegFL', 'LegFR', 'LegBL', 'LegBR'];
const PART_FILES = ['body', 'head', 'tail', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br'];
// cross screws use the yellow screwdriver (0), hex bolts the red wrench (1)
const SCREW_TOOL = { Body: 1, Head: 0, Tail: 0, LegFL: 0, LegFR: 0, LegBL: 1, LegBR: 1 };
// Tray homes on the mat (Clay src/game/config.ts), in drag order Head, Tail, LegFL, LegFR, LegBL, LegBR: x, y, z, yaw.
const PI = Math.PI;
const HOME_HEAD = [-2.35, 0.135, 0.42, -0.5];
const HOME_TAIL = [2.45, 0.17, 0.38, 0.35];
const HOMES = {
  trike: [HOME_HEAD, HOME_TAIL, [-1.08, 0.42, 1.92, 0.28], [-0.36, 0.42, 2.08, -0.16], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
  trex: [HOME_HEAD, HOME_TAIL, [-1.08, 0.38, 1.96, 0.28], [-0.36, 0.38, 2.1, -0.16], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
  brachio: [HOME_HEAD, HOME_TAIL, [-1.08, 0.42, 1.92, 0.28], [-0.36, 0.42, 2.08, -0.16], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
  steg: [HOME_HEAD, HOME_TAIL, [-1.08, 0.388, 1.92, 0.28], [-0.36, 0.388, 2.08, -0.16], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
  ptero: [HOME_HEAD, HOME_TAIL, [-1.08, 0.045, 1.92, PI], [-0.36, 0.045, 2.02, 0], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
  sarc: [HOME_HEAD, HOME_TAIL, [-1.08, 0.35, 1.92, 0.28], [-0.36, 0.35, 2.08, -0.16], [0.36, 0.35, 2.08, 0.16], [1.08, 0.35, 1.92, -0.28]],
  mega: [[-2.35, 0.42, 0.42, -0.5], [2.45, 0.44, 0.38, 0.35], [-1.08, 0.04, 1.92, PI], [-0.36, 0.04, 2.02, 0], [0.42, 0.04, 2.0, PI], [1.14, 0.04, 1.88, 0]],
  anky: [HOME_HEAD, HOME_TAIL, [-1.08, 0.38, 1.92, 0.28], [-0.36, 0.38, 2.08, -0.16], [0.36, 0.38, 2.08, 0.16], [1.08, 0.38, 1.92, -0.28]],
  para: [HOME_HEAD, HOME_TAIL, [-1.08, 0.38, 1.96, 0.28], [-0.36, 0.38, 2.1, -0.16], [0.36, 0.42, 2.08, 0.16], [1.08, 0.42, 1.92, -0.28]],
};

// Model order: Trike's seven parts, then the three ORC-made props, then the other eight dinos' parts.
const models = []; // { file, role, dino?, part?, sha256, bytes, triangles }
// Windows briefly locks freshly made files; retry a few times before giving up.
function writeFile(abs, data) {
  for (let i = 0; ; i++) {
    try { fs.writeFileSync(abs, data); return; } catch (e) {
      if (i >= 20 || !['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
}
function emit(relFile, glb, stats, extra) {
  const abs = path.join(OUT, relFile);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  writeFile(abs, glb);
  const sha256 = crypto.createHash('sha256').update(glb).digest('hex');
  models.push({ file: relFile, ...extra, sha256, bytes: glb.length, triangles: stats.triangles });
  return models.length - 1;
}

const Q0 = qYaw(YAW_DEG);
const PROPS = [
  'screw.glb', 'screwdriver.glb', 'wrench.glb',
  'playroom_mat.glb', 'playroom_plant.glb', 'playroom_cup.glb', 'playroom_pencil.glb',
  // seen on the first pick screen: eager
  'playroom_wall.glb', 'playroom_table.glb', 'playroom_poster_a.glb', 'playroom_poster_b.glb', 'playroom_bunting.glb',
  // only seen at the build table: later
  'playroom_blocks.glb', 'playroom_block_low.glb', 'playroom_toolpad.glb',
  // valley hero props, loaded when the valley opens: later
  'nature_arch.glb', 'nature_signpost.glb', 'nature_dock.glb', 'nature_log.glb', 'nature_rock.glb',
];
const EAGER_PROPS = 12;
// The T-Rex parts are resculpted ORC-natively with `orc make` (models/trex_*.blood), already in ORC standard and in
// their own pivot frames. The Clay trex.glb is still read below only for its pivots and screw seats.
const ORC_TREX = {
  body: 'trex_body.glb', head: 'trex_head.glb', tail: 'trex_tail.glb',
  leg_fl: 'trex_leg_fl.glb', leg_fr: 'trex_leg_fr.glb', leg_bl: 'trex_leg_bl.glb', leg_br: 'trex_leg_br.glb',
};
function glbTriangles(buf) {
  const jl = buf.readUInt32LE(12);
  const j = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  let n = 0;
  for (const m of j.meshes ?? []) for (const pr of m.primitives ?? []) {
    const acc = j.accessors[(pr.indices ?? pr.attributes.POSITION)];
    n += acc.count / (pr.indices !== undefined ? 3 : 3);
  }
  return Math.round(n);
}
const partModelOf = []; // [dino * 7 + part]
const partAt = [];
const screws = [];

for (let d = 0; d < DINOS.length; d++) {
  const dino = DINOS[d];
  const src = readGlb(path.join(SRC, dino.file));
  const rig = findDinoRig(src.json, dino.file);
  if (src.json.nodes[rig].name !== 'DinoRig') throw new Error(`${dino.file}: root is ${src.json.nodes[rig].name}`);
  for (let p = 0; p < PARTS.length; p++) {
    const key = PARTS[p];
    const partNode = childByName(src.json, rig, 'Part' + key);
    if (partNode < 0) throw new Error(`${dino.file}: no Part${key}`);
    const partTrs = localTrs(src.json.nodes[partNode]);
    if (Math.abs(partTrs.q[0]) + Math.abs(partTrs.q[1]) + Math.abs(partTrs.q[2]) > 1e-9 || Math.abs(Math.abs(partTrs.q[3]) - 1) > 1e-9) throw new Error(`${dino.file}: Part${key} is rotated`);
    if (Math.abs(partTrs.s[0] - 1) + Math.abs(partTrs.s[1] - 1) + Math.abs(partTrs.s[2] - 1) > 1e-9) throw new Error(`${dino.file}: Part${key} is scaled`);

    // The Clay screw subtree (Screw<Key>, nested under ScrewBoss on Megalodon) is dropped: the
    // ORC-made shared screw is placed at this seat instead, so the seat transform is all we keep.
    const spath = pathTo(src.json, partNode, 'Screw' + key);
    if (!spath) throw new Error(`${dino.file}: no Screw${key} under Part${key}`);
    for (const sp of spath) { const node = src.json.nodes[sp]; if (node.mesh !== undefined) throw new Error(`${dino.file}: screw path node ${node.name} carries a mesh`); }
    for (let i = 0; i < spath.length - 1; i++) {
      const sp = spath[i];
      const others = (src.json.nodes[sp].children ?? []).filter((c) => c !== spath[i + 1]);
      if (others.length) throw new Error(`${dino.file}: screw parent ${src.json.nodes[sp].name} has other children`);
    }
    let seatRel = { t: [0, 0, 0], q: qId, s: [1, 1, 1] };
    for (const sp of spath) seatRel = compose(seatRel, localTrs(src.json.nodes[sp]));
    if (Math.abs(seatRel.s[0] - 1) + Math.abs(seatRel.s[1] - 1) + Math.abs(seatRel.s[2] - 1) > 1e-9) throw new Error(`${dino.file}: screw ${key} is scaled`);

    const dropChild = spath[0];
    const orcPart = dino.id === 'trex' ? ORC_TREX[PART_FILES[p]] : null;
    if (orcPart) {
      const abs = path.join(OUT, orcPart);
      if (!fs.existsSync(abs)) throw new Error(`missing ORC-made T-Rex part ${orcPart}: run "node tools/assets/make-all.mjs --only trex_" first`);
      const bytes = fs.readFileSync(abs);
      models.push({
        file: orcPart, role: 'part', dino: dino.id, part: key,
        sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length, triangles: glbTriangles(bytes),
      });
      partModelOf.push(models.length - 1);
    } else {
      const info = extractModel(src, {
        name: PART_FILES[p],
        roots: { seeds: (src.json.nodes[partNode].children ?? []).filter((c) => c !== dropChild), keepChild: (c) => c !== dropChild },
        yawDeg: YAW_DEG,
      });
      partModelOf.push(emit(`dinos/${dino.id}/${PART_FILES[p]}.glb`, info.glb, info.stats, { role: 'part', dino: dino.id, part: key }));
    }

    const slot = qRot(Q0, partTrs.t);
    const seat = qRot(Q0, seatRel.t);
    const axis = vnorm(qRot(Q0, qRot(seatRel.q, [0, 1, 0])));
    // tilt axis: horizontal, perpendicular to the screw axis (same rule as Clay's game.ts)
    let tilt = [1 - axis[0] * axis[0], -axis[1] * axis[0], -axis[2] * axis[0]];
    if (vlen(tilt) < 0.1) tilt = [-axis[0] * axis[2], -axis[1] * axis[2], 1 - axis[2] * axis[2]];
    tilt = vnorm(tilt);
    partAt.push(slot);
    screws.push({ key: p, tool: SCREW_TOOL[key], seat, axis, tilt, quat: qMul(Q0, seatRel.q) });
  }
  log(`dino ${dino.id.padEnd(8)} ok`);
  // The ORC-made props come after Trike's parts and before the other dinos: indices 7, 8, 9.
  if (d === 0) {
    if (models.length !== 7) throw new Error(`expected 7 parts before the props, got ${models.length}`);
    for (const f of PROPS) {
      const abs = path.join(OUT, f);
      if (!fs.existsSync(abs)) throw new Error(`missing ORC-made prop ${f}: run "node tools/assets/make-all.mjs" first`);
      models.push({ file: f, role: 'prop', bytes: fs.statSync(abs).size });
    }
  }
}

// The T-Rex is ORC-native now: its Clay split files would be stale and would still be published.
fs.rmSync(path.join(OUT, 'dinos', 'trex'), { recursive: true, force: true });

// ---------- part bounds (for picking and dragging with a finger or the mouse) -----------------------------------------
// Measured by the engine's own `orc model --measure`: middle and size of every part in its own pivot frame.
const partMid = [];
const partRadius = [];
{
  const files = models.slice().sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0)).filter((m) => m.role === 'part').map((m) => `assets/${m.file}`);
  const orc = path.join(WORKSPACE, '..', 'orc-blood', 'cli', 'orc.mjs');
  let raw;
  try {
    raw = execFileSync(process.execPath, [orc, 'model', '--measure', ...files, '--json'], { cwd: WORKSPACE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    raw = (e && e.stdout) || '';
    if (!raw.includes('"models"')) throw new Error('orc model --measure failed: ' + (e && e.message));
  }
  const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  const byFile = new Map(json.models.map((m) => [m.file, m]));
  for (let slot = 0; slot < partModelOf.length; slot++) {
    const m = models[partModelOf[slot]];
    const mm = byFile.get(`assets/${m.file}`);
    if (!mm) throw new Error(`no measure for ${m.file}`);
    const s = mm.size;
    partMid[slot] = mm.middle;
    partRadius[slot] = 0.5 * Math.hypot(s.x, s.y, s.z);
  }
}

// ---------- generated Blood data ----------------------------------------------------------------------------------
const f = (x) => { let s = Number(x).toFixed(6); if (s === '-0.000000') s = '0.000000'; return s; };
const vec = (v) => `kit.vec3(${f(v[0])}, ${f(v[1])}, ${f(v[2])})`;
const turn = (q) => `kit.Turn { x: ${f(q[0])}, y: ${f(q[1])}, z: ${f(q[2])}, w: ${f(q[3])} }`;
const allModels = models.map((m) => m.file);
let src = '';
src += '// GENERATED by tools/assets/clay-dinos.mjs. Do not edit by hand; re-run the script instead.\n';
src += '// Model order = the order of kit.About.model(..) calls in add_models below = .Model(n) indices.\n';
src += '// Dino parts are Clay-authored GLBs converted to ORC standard; the three props are orc make models.\n';
src += 'namespace game\n\n';
src += `pub const DINO_COUNT: u32 = ${DINOS.length}\n`;
src += `pub const PART_COUNT: u32 = ${PARTS.length}\n`;
src += `pub const SCREW_COUNT: u32 = ${PARTS.length}\n`;
src += `pub const MODEL_SCREW: u32 = ${models.findIndex((m) => m.file === 'screw.glb')}\n`;
src += `pub const TOOL_DRIVER: u32 = ${models.findIndex((m) => m.file === 'screwdriver.glb')}\n`;
src += `pub const TOOL_WRENCH: u32 = ${models.findIndex((m) => m.file === 'wrench.glb')}\n`;
src += `pub const MODEL_MAT: u32 = ${models.findIndex((m) => m.file === 'playroom_mat.glb')}\n`;
src += `pub const MODEL_PLANT: u32 = ${models.findIndex((m) => m.file === 'playroom_plant.glb')}\n`;
src += `pub const MODEL_CUP: u32 = ${models.findIndex((m) => m.file === 'playroom_cup.glb')}\n`;
src += `pub const MODEL_PENCIL: u32 = ${models.findIndex((m) => m.file === 'playroom_pencil.glb')}\n`;
src += `pub const MODEL_WALL: u32 = ${models.findIndex((m) => m.file === 'playroom_wall.glb')}\n`;
src += `pub const MODEL_TABLE: u32 = ${models.findIndex((m) => m.file === 'playroom_table.glb')}\n`;
src += `pub const MODEL_POSTER_A: u32 = ${models.findIndex((m) => m.file === 'playroom_poster_a.glb')}\n`;
src += `pub const MODEL_POSTER_B: u32 = ${models.findIndex((m) => m.file === 'playroom_poster_b.glb')}\n`;
src += `pub const MODEL_BUNTING: u32 = ${models.findIndex((m) => m.file === 'playroom_bunting.glb')}\n`;
src += `pub const MODEL_BLOCKS: u32 = ${models.findIndex((m) => m.file === 'playroom_blocks.glb')}\n`;
src += `pub const MODEL_BLOCK_LOW: u32 = ${models.findIndex((m) => m.file === 'playroom_block_low.glb')}\n`;
src += `pub const MODEL_TOOLPAD: u32 = ${models.findIndex((m) => m.file === 'playroom_toolpad.glb')}\n`;
src += `pub const MODEL_N_ARCH: u32 = ${models.findIndex((m) => m.file === 'nature_arch.glb')}\n`;
src += `pub const MODEL_N_SIGN: u32 = ${models.findIndex((m) => m.file === 'nature_signpost.glb')}\n`;
src += `pub const MODEL_N_DOCK: u32 = ${models.findIndex((m) => m.file === 'nature_dock.glb')}\n`;
src += `pub const MODEL_N_LOG: u32 = ${models.findIndex((m) => m.file === 'nature_log.glb')}\n`;
src += `pub const MODEL_N_ROCK: u32 = ${models.findIndex((m) => m.file === 'nature_rock.glb')}\n\n`;
src += '@derive(Copy)\npub struct ScrewDef {\n    pub key: u32,\n    pub tool: u32,\n    pub seat: kit.Vec3,\n    pub axis: kit.Vec3,\n    pub tilt: kit.Vec3,\n    pub quat: kit.Turn,\n}\n\n';
src += '// [dino * 7 + part], part 0..6 = Body, Head, Tail, LegFL, LegFR, LegBL, LegBR\n';
src += `pub const DINO_PART_MODEL: [u32; ${partModelOf.length}] = [${partModelOf.join(', ')}]\n`;
src += `pub const DINO_PART_AT: [kit.Vec3; ${partAt.length}] = [\n${partAt.map((v) => '    ' + vec(v) + ',').join('\n')}\n]\n`;
src += `pub const DINO_SCREW: [ScrewDef; ${screws.length}] = [\n${screws.map((s, i) => `    ScrewDef { key: ${i % 7}, tool: ${s.tool}, seat: ${vec(s.seat)}, axis: ${vec(s.axis)}, tilt: ${vec(s.tilt)}, quat: ${turn(s.quat)} },`).join('\n')}\n]\n\n`;
// Where each dino's waited-on part is drawn grey-blue on the body: the centroid of the whole assembled toy, and how far it reaches.
const homeAt = [];
const homeRy = [];
for (const d of DINOS) {
  for (const h of HOMES[d.id]) {
    homeAt.push([h[0], h[1], h[2]]);
    homeRy.push(h[3]);
  }
}
src += '// Tray homes on the mat, in drag order Head, Tail, LegFL, LegFR, LegBL, LegBR: [dino * 6 + slot]\n';
src += `pub const DINO_HOME_AT: [kit.Vec3; ${homeAt.length}] = [\n${homeAt.map((v) => '    ' + vec(v) + ',').join('\n')}\n]\n`;
src += `pub const DINO_HOME_RY: [f32; ${homeRy.length}] = [${homeRy.map(f).join(', ')}]\n\n`;
src += '// Each part in its own pivot frame: middle and a ball around it, metres (orc model --measure); [dino * 7 + part]\n';
src += `pub const DINO_PART_MID: [kit.Vec3; ${partMid.length}] = [\n${partMid.map((v) => '    ' + vec(v) + ',').join('\n')}\n]\n`;
src += `pub const DINO_PART_RADIUS: [f32; ${partRadius.length}] = [${partRadius.map(f).join(', ')}]\n\n`;
src += '// Every model of this game, in index order: eager ones first (the picker needs them for the first picture), later ones after.\n';
src += 'pub fn add_models(move a: kit.About) -> kit.About {\n';
src += '    let a = a\n';
for (let i = 0; i < allModels.length; i++) {
  src += `        .model("${allModels[i]}")`;
  if (i % 2 === 1 && i + 1 < allModels.length) src += '\n    a = a\n';
  else if (i + 1 < allModels.length) src += '\n';
  else src += '\n';
}
src += '    a = a.later(MAY_COME_LATER)\n';
src += '    a\n}\n\n';
const EAGER = 7 + EAGER_PROPS;
const eager = models.slice(0, EAGER).map((m) => m.file);
const laterFiles = models.slice(EAGER).map((m) => m.file);
src += '// The models that may arrive while one plays: every dino after Triceratops and the build-table props (Trike parts, screw, tools, pick-screen playroom props are eager).\n';
src += `pub const MAY_COME_LATER: [str; ${laterFiles.length}] = [${laterFiles.map((x) => JSON.stringify(x)).join(', ')}]\n`;
fs.mkdirSync(path.dirname(DATA), { recursive: true });
writeFile(DATA, src);

// ---------- credits -----------------------------------------------------------------------------------------------
const credits = `# Credits of game

## Who made this game
The Dino Builder project. This is the ORC BLOOD rewrite of Dino Builder, a toy-dino build-and-explore game for a
four-year-old. Eight toy dinos are the Clay-authored Dino Builder models (Clay Engine 0.5.10), split into
moving parts and converted to ORC BLOOD standard (front to -Z, one file per part) by \`tools/assets/clay-dinos.mjs\`.
The T-Rex is resculpted ORC-natively with \`orc make\` from \`models/trex_kit.blood\` and the seven \`models/trex_*.blood\` formulas (body, head, tail, two arms, two legs), in its own toy style.
The screw, the two tools and the playroom's mat, topiary, crayon cup, pencil, wall, table, two posters, bunting, toy blocks and tool pad, and the valley's hero props (the mossy stone arch, the signpost, the dock, the fallen log and the big boulder) are made with ORC BLOOD's own \`orc make\` from \`models/*.blood\` (screw, screwdriver, wrench, the \`playroom_*\` and \`nature_*\` formulas). Only the floor and the far room behind the wall stay kit shapes in \`game/game.blood\`,
the sounds are kit recipes and the music is four kit tones played on \`kit.tempo\` in the same file. The Dino Book's 2D portraits, icons and badges are the Clay
Dino Builder's own SVG illustrations, rasterized to PNG by \`tools/assets/render-album-art.mjs\`. The interface letters are the Fredoka variable font (OFL-1.1).

## What is by others
- assets/dinos/: the eight Clay-authored toy dinos (Trike, Brachiosaurus, Stegosaurus, Pterodactyl, Sarcosuchus, Megalodon, Ankylosaurus, Parasaurolophus), converted from the Clay Dino Builder models by tools/assets/clay-dinos.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/trex_body.glb: made for Dino Builder with orc make from models/trex_body.blood, this project, MIT OR Apache-2.0
- assets/trex_head.glb: made for Dino Builder with orc make from models/trex_head.blood, this project, MIT OR Apache-2.0
- assets/trex_tail.glb: made for Dino Builder with orc make from models/trex_tail.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_fl.glb: made for Dino Builder with orc make from models/trex_leg_fl.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_fr.glb: made for Dino Builder with orc make from models/trex_leg_fr.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_bl.glb: made for Dino Builder with orc make from models/trex_leg_bl.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_br.glb: made for Dino Builder with orc make from models/trex_leg_br.blood, this project, MIT OR Apache-2.0
- assets/art/: Dino Book portraits, icons and badges, from the Clay Dino Builder 2D art (src/ui/dinoArt.ts, src/ui/album.ts) rasterized by tools/assets/render-album-art.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/art/ui/: painted button plates, drawn by tools/assets/render-ui-art.mjs, this project, MIT OR Apache-2.0
- assets/screw.glb: made for Dino Builder with orc make from models/screw.blood, this project, MIT OR Apache-2.0
- assets/screwdriver.glb: made for Dino Builder with orc make from models/screwdriver.blood, this project, MIT OR Apache-2.0
- assets/wrench.glb: made for Dino Builder with orc make from models/wrench.blood, this project, MIT OR Apache-2.0
- assets/playroom_mat.glb: made for Dino Builder with orc make from models/playroom_mat.blood, this project, MIT OR Apache-2.0
- assets/playroom_plant.glb: made for Dino Builder with orc make from models/playroom_plant.blood, this project, MIT OR Apache-2.0
- assets/playroom_cup.glb: made for Dino Builder with orc make from models/playroom_cup.blood, this project, MIT OR Apache-2.0
- assets/playroom_pencil.glb: made for Dino Builder with orc make from models/playroom_pencil.blood, this project, MIT OR Apache-2.0
- assets/playroom_wall.glb: made for Dino Builder with orc make from models/playroom_wall.blood, this project, MIT OR Apache-2.0
- assets/playroom_table.glb: made for Dino Builder with orc make from models/playroom_table.blood, this project, MIT OR Apache-2.0
- assets/playroom_poster_a.glb: made for Dino Builder with orc make from models/playroom_poster_a.blood, this project, MIT OR Apache-2.0
- assets/playroom_poster_b.glb: made for Dino Builder with orc make from models/playroom_poster_b.blood, this project, MIT OR Apache-2.0
- assets/playroom_bunting.glb: made for Dino Builder with orc make from models/playroom_bunting.blood, this project, MIT OR Apache-2.0
- assets/playroom_blocks.glb: made for Dino Builder with orc make from models/playroom_blocks.blood, this project, MIT OR Apache-2.0
- assets/playroom_block_low.glb: made for Dino Builder with orc make from models/playroom_block_low.blood, this project, MIT OR Apache-2.0
- assets/playroom_toolpad.glb: made for Dino Builder with orc make from models/playroom_toolpad.blood, this project, MIT OR Apache-2.0
- assets/nature_arch.glb: made for Dino Builder with orc make from models/nature_arch.blood, this project, MIT OR Apache-2.0
- assets/nature_signpost.glb: made for Dino Builder with orc make from models/nature_signpost.blood, this project, MIT OR Apache-2.0
- assets/nature_dock.glb: made for Dino Builder with orc make from models/nature_dock.blood, this project, MIT OR Apache-2.0
- assets/nature_log.glb: made for Dino Builder with orc make from models/nature_log.blood, this project, MIT OR Apache-2.0
- assets/nature_rock.glb: made for Dino Builder with orc make from models/nature_rock.blood, this project, MIT OR Apache-2.0
- assets/fonts/Fredoka.ttf: Fredoka variable font, Milena Brandão and Hafontia, Google Fonts, OFL-1.1
- assets/fonts/OFL.txt: SIL Open Font License 1.1 text for Fredoka, Google Fonts, OFL-1.1
What the game runs on is ORC BLOOD and Blood, under the engine's own licences in its notices.

## What it began from
The starter \`arena\` of the ORC BLOOD engine, \`orc new game --from arena\`. Its starter assets, plays and game files
were removed; only the engine's own \`package.blood\` and \`web.blood\` remain. What the engine has from others is listed
in the engine's own notices. The game is under the MIT License or the Apache License 2.0, as you like.
`;
if (models.length && eager.length === EAGER) writeFile(path.join(WORKSPACE, 'CREDITS.md'), credits);

// ---------- report ------------------------------------------------------------------------------------------------
const parts = models.filter((m) => m.role === 'part');
const dinosTris = parts.reduce((s, m) => s + m.triangles, 0);
const dinosBytes = parts.reduce((s, m) => s + m.bytes, 0);
const propsBytes = models.filter((m) => m.role === 'prop').reduce((s, m) => s + m.bytes, 0);
const summary = {
  ok: true,
  modelCount: models.length,
  dinoPartFiles: parts.length,
  dinoTriangles: dinosTris,
  dinoBytes: dinosBytes,
  propFiles: PROPS.length,
  propBytes: propsBytes,
  eager: eager.length,
  later: laterFiles.length,
  dataFile: path.relative(WORKSPACE, DATA).replace(/\\/g, '/'),
  models: models.map((m) => ({ file: m.file, role: m.role, bytes: m.bytes, triangles: m.triangles ?? null, sha256: m.sha256 ?? null })),
};
if (asJson) console.log(JSON.stringify(summary, null, 1));
else {
  log(`${parts.length} dino part files (${dinosTris.toLocaleString('en-US')} triangles, ${(dinosBytes / 1024 / 1024).toFixed(2)} MB) + ${PROPS.length} orc make props (${(propsBytes / 1024).toFixed(0)} kB) -> ${path.join(OUT, 'dinos')}`);
  log(`data -> ${DATA}`);
}
