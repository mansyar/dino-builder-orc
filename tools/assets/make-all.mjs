// Builds every ORC `orc make` model of Dino Builder: one `orc make NAME` per game/models/NAME.blood.
//
//   node tools/assets/make-all.mjs [--draft] [--only trex] [--triangles N] [--size N] [--out DIR] [--json]
//
// Shared library files in game/models/ (dino_sculpt.blood, dino_specs.blood) are not models.
// Finer settings per group: bodies/heads/tails hero budgets, legs/screws/tools the default; the options
// above pass straight through to `orc make` for every model this run builds.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const WORKSPACE = path.resolve(HERE, '..', '..')
const GAME = path.join(WORKSPACE, 'game')
const CLI = path.join(WORKSPACE, 'engine', 'orc-blood', 'cli', 'orc.mjs')
const SHARED = new Set(['dino_sculpt', 'dino_specs'])

const argv = process.argv.slice(2)
const json = argv.includes('--json')
const flag = (name) => argv.includes(name)
const value = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined }
const draft = flag('--draft')
const only = value('--only')
const triangles = value('--triangles')
const size = value('--size')

const names = fs.readdirSync(path.join(GAME, 'models'))
  .filter((x) => x.endsWith('.blood'))
  .map((x) => x.slice(0, -6))
  .filter((x) => !SHARED.has(x))
  .filter((x) => !only || x.startsWith(only))
  .sort()

// Budgets of a full build (ignored when --triangles or --size is given for every model).
function budget(name) {
  if (/_(body|head|tail)$/.test(name)) return { triangles: '15000', size: '1024' }
  if (/_leg_/.test(name)) return { triangles: '9000', size: '512' }
  if (name === 'screw') return { triangles: '3000', size: '256' }
  if (name === 'nature_arch') return { triangles: '2600', size: '512' }
  if (name === 'nature_signpost') return { triangles: '2000', size: '512' }
  if (name === 'nature_dock') return { triangles: '1800', size: '512' }
  if (name === 'nature_log') return { triangles: '1800', size: '512' }
  if (name === 'nature_rock') return { triangles: '1000', size: '512' }
  if (name === 'playroom_mat') return { triangles: '6000', size: '1024' }
  if (name === 'playroom_plant') return { triangles: '4000', size: '512' }
  if (name === 'playroom_cup') return { triangles: '3000', size: '512' }
  if (name === 'playroom_pencil') return { triangles: '2500', size: '512' }
  if (name === 'playroom_table') return { triangles: '12000', size: '1024' }
  if (name === 'playroom_wall') return { triangles: '10000', size: '1024' }
  if (name === 'playroom_poster_a') return { triangles: '2500', size: '512' }
  if (name === 'playroom_poster_b') return { triangles: '2500', size: '512' }
  if (name === 'playroom_bunting') return { triangles: '2000', size: '512' }
  if (name === 'playroom_blocks') return { triangles: '3500', size: '512' }
  if (name === 'playroom_block_low') return { triangles: '1500', size: '512' }
  if (name === 'playroom_toolpad') return { triangles: '3000', size: '512' }
  return { triangles: '6000', size: '512' }
}

const results = []
for (const name of names) {
  const args = [CLI, 'make', name, '--json']
  if (draft) args.push('--draft')
  const b = budget(name)
  args.push('--triangles', triangles ?? b.triangles)
  args.push('--size', size ?? b.size)
  const t0 = Date.now()
  const r = spawnSync(process.execPath, args, { cwd: GAME, encoding: 'utf8', maxBuffer: 1 << 26 })
  const text = (r.stdout || '') + (r.stderr || '')
  let out = null
  const at = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (at >= 0 && end > at) { try { out = JSON.parse(text.slice(at, end + 1)) } catch { out = null } }
  const row = {
    name, ok: r.status === 0 && out?.verdict === 'pass', exit: r.status, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    triangles: out?.triangles ?? out?.stats?.triangles ?? null, bytes: out?.bytes ?? out?.file?.bytes ?? out?.size_bytes ?? null,
    problems: out?.problems ?? (out ? [] : [text.trim().split('\n').slice(0, 4).join(' | ')]),
  }
  results.push(row)
  if (!json) console.log(`${row.ok ? 'ok  ' : 'FAIL'} ${name.padEnd(18)} ${String(row.triangles ?? '-').padStart(7)} tris ${String(row.bytes ?? '-').padStart(8)} B ${row.seconds}s${row.ok ? '' : '  ' + row.problems.map((p) => p.what ?? p).join(' / ')}`)
}
const failed = results.filter((r) => !r.ok)
if (json) console.log(JSON.stringify({ command: 'make-all', draft, count: results.length, failed: failed.length, results }, null, 1))
else console.log(`${results.length - failed.length} of ${results.length} models made${failed.length ? '; FAILED: ' + failed.map((r) => r.name).join(', ') : ''}`)
process.exit(failed.length ? 1 : 0)
