// Screen coordinates (`.even()` units: halves of the picture's height) for writing plays by hand.
// node tools/play-coords.mjs [dinoIndex] [buildStartYaw]
// Mirrors game/game/build.blood: cameras, table turn, tray homes, slots, screw heads (close camera, lifted 0.07 m).
// The build table starts at BUILD_SIDE (PI/2, the dino's flank toward the camera); a TURN adds PI.
import fs from 'node:fs'
import path from 'node:path'

const t = fs.readFileSync(path.join(import.meta.dirname, '..', 'game', 'game', 'rig_data.blood'), 'utf8')
const vecs = (name) => {
  const m = t.match(new RegExp('pub const ' + name + ': \\[kit\\.Vec3; \\d+\\] = \\[([\\s\\S]*?)\\]'))
  return [...m[1].matchAll(/vec3\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/g)].map((x) => [+x[1], +x[2], +x[3]])
}
const nums = (name) => {
  const m = t.match(new RegExp('pub const ' + name + ': \\[f32; \\d+\\] = \\[([^\\]]*)\\]'))
  return m[1].split(',').map(Number)
}
const HOME = vecs('DINO_HOME_AT')
const HRY = nums('DINO_HOME_RY')
const PAT = vecs('DINO_PART_AT')
const PMID = vecs('DINO_PART_MID')
const PR = nums('DINO_PART_RADIUS')
const SCREW = [...t.match(/pub const DINO_SCREW: \[ScrewDef; \d+\] = \[([\s\S]*?)\n\]/)[1].matchAll(/key: (\d+), tool: (\d+), seat: kit\.vec3\(([-\d.]+), ([-\d.]+), ([-\d.]+)\), axis: kit\.vec3\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/g)]
  .map((m) => ({ tool: +m[2], seat: [+m[3], +m[4], +m[5]], axis: [+m[6], +m[7], +m[8]] }))

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const len = (a) => Math.hypot(...a)
const norm = (a) => a.map((v) => v / len(a))
function cam(eye, look, lens) {
  const ahead = norm(sub(look, eye))
  const right = norm(cross(ahead, [0, 1, 0]))
  const up = cross(right, ahead)
  return { eye, ahead, right, up, tan: Math.tan((lens * Math.PI) / 360) }
}
function even(c, p) {
  const d = sub(p, c.eye)
  const far = dot(d, c.ahead)
  const high = far * c.tan
  return [dot(d, c.right) / high, dot(d, c.up) / high]
}
// kit.turn_about(UP, a): (x, y, z) -> (x cos a + z sin a, y, -x sin a + z cos a)
const rotY = (a, v) => {
  const c = Math.cos(a), s = Math.sin(a)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}
const add = (a, b) => a.map((v, i) => v + b[i])
const fmt = (e) => e.map((v) => v.toFixed(3)).join(' ')

const BUILD = cam([0.9, 4.35, 5.85], [0.0, 0.38, 0.45], 38.0)
const CLOSE = cam([0.9, 3.5, 5.15], [0.0, 0.5, 0.3], 38.0)
const BASE = [0, 0, 0.15]
const PI = Math.PI
const who = Number(process.argv[2] || 0)
const names = ['Triceratops', 'T-Rex', 'Brachiosaurus', 'Stegosaurus', 'Pterodactyl', 'Sarcosuchus', 'Megalodon', 'Ankylosaurus', 'Parasaurolophus']
console.log(`== ${names[who]} (${who})`)
console.log('# tray press points (pointer on the part in the tray, far camera):')
for (let k = 0; k < 6; k++) {
  const h = HOME[who * 6 + k], ry = HRY[who * 6 + k], mid = PMID[who * 7 + k + 1]
  const c = add(h, rotY(ry, mid))
  console.log(`  k${k} press ${fmt(even(BUILD, c))}   ballR ${PR[who * 7 + k + 1].toFixed(2)}`)
}
const SIDE = Math.PI / 2
const START = process.argv[3] !== undefined ? Number(process.argv[3]) : SIDE
const turn = PI + START // table_turn at the build start yaw
console.log('# drop pointers (drag the part over its slot, far camera, pointer at the hover plane y=1.08):')
for (let k = 0; k < 6; k++) {
  const at = PAT[who * 7 + k + 1], mid = PMID[who * 7 + k + 1], hry = HRY[who * 6 + k]
  const root = add(BASE, rotY(turn, at))
  const hc = rotY(hry, mid)
  const hit = [root[0] + hc[0], 1.08, root[2] + hc[2]]
  console.log(`  k${k} drop ${fmt(even(BUILD, hit))}   slotRootXZ ${root[0].toFixed(2)} ${root[2].toFixed(2)}`)
}
for (const [label, yaw] of [['start (side)', START], ['after one TURN', START + PI]]) {
  console.log(`# screw heads, close camera, ${label} (lift 0.07):`)
  const tt = PI + yaw
  for (let j = 0; j < 7; j++) {
    const sd = SCREW[who * 7 + j]
    const at = PAT[who * 7 + j]
    const local = add(add(at, sd.seat), sd.axis.map((v) => v * 0.07))
    const p = add(BASE, rotY(tt, local))
    const axis = rotY(tt, sd.axis)
    const toCam = sub(CLOSE.eye, p)
    const facing = dot(axis, toCam) > 0
    console.log(`  j${j} tool ${sd.tool === 0 ? 'driver' : 'wrench'} ${fmt(even(CLOSE, p))} ${facing ? 'FACING' : 'hidden'}`)
  }
}
