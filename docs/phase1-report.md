# Phase 1 report — ORC-native asset pipeline and playroom pick screen

Status: **Phase 1 done on the ORC BLOOD recommended art pipeline (`orc make` everywhere). No Clay-derived assets remain
in the game.** Phone check still deferred by the user. Date: 2026-12-31.

| item | result |
|---|---|
| art pipeline | 66 models made by `orc make` from `game/models/*.blood` (66/66 pass, 13 min) |
| total model art | 741,896 tris, 18,967,504 B on disk (≈14 MB gzipped in `publish/`) |
| `orc model --measure` (all 66) | **pass, 0 problems, 0 hints** |
| `orc check` | **pass**, 1 LOOK hint (GPU picture memory), all 6 plays judged |
| `orc play` | pass — pick 220 steps, trex 47, brachio 64, mega 127, para 47, demo ok |
| `orc see` pick screen | 65 draws, 437,469 tris, 42/57 things seen, 0 lights |
| `orc publish --out ../publish` | 15,019,060 B total, startup 3,046,437 B, firstVisit 5,755,425 B |
| `tools/pwa/pwa.mjs` | build `8661574bee76`, cache `dino-builder-8661574bee76`, shell 27 files 2,329,679 B, assets 68 files 13,621,656 B |
| `publish/` folder | 96 files, 15,954,954 B |
| `tools/pwa/smoke.mjs` | **19/19** checks (http, manifest, SW, offline reload draws) |
| `guard.mjs --built publish` | 96 files, nothing private found (private-words list absent → unchecked) |

---

## 1. Pipeline: everything is `orc make`

The whole Clay branch of Phase 1 (split Clay GLBs, PNG ground textures, WAV renders) was **deleted**. The game holds
no file that came from Clay's GLBs, textures or audio. What stays is the *design*: the nine dinos, their names, homes,
the seven parts, the screw seats and the toy palette (blue body, cream belly, teal limbs, pink collars, lime/red
accents), taken from the Clay models' materials and node layout.

```
tools/assets/dino-spec.mjs         data: 9 dinos, proportions, feature kinds, Clay palette, rigOf() seats
        │  node tools/assets/write-models.mjs
        ▼
game/models/dino_specs.blood       lk_<id>() -> Look (generated)
game/models/<id>_<part>.blood      63 wrappers (generated): struct + impl carve.Shape
game/game/rig_data.blood           model indices, part pivots, ScrewDef table, add_models(), MAY_COME_LATER (generated)
game/CREDITS.md                    one credit line per model (generated)
game/models/dino_sculpt.blood      hand-written shared sculpt: 9 dinos × 7 parts from SDF formulas and paint()
game/models/screw.blood            one cross-head screw shared by all 63 seats (head 56 mm, stem below seat)
game/models/screwdriver.blood      yellow grip-ringed handle, steel shaft, flat blade (stands up, 0.62 m)
game/models/wrench.blood           red plastic, open jaw + ring, lies flat (0.61 m)
        │  node tools/assets/make-all.mjs
        ▼
game/assets/<name>.glb             66 files: 63 dino parts + screw + screwdriver + wrench
game/.orc/see/model-<name>.png    8-view sheets from orc make
```

### How a dino is built (same for all nine)

- **Seven rigid parts**, each its own model with its origin at its pivot: `body` (0,body_y,body_z), `head` at the neck
  joint, `tail` at the tail root, `leg_fl/leg_fr/leg_bl/leg_br` at the hips/shoulders. Front is −Z, up +Y, metres.
- **Part codes** (`sc_sdf(lk, part, p)`): 0 body (rounded body, chest/hip volume, neck stub, tail stub, belly shade,
  optional back plates/spikes/fin/armor), 1 head (nine kinds: T-Rex, trike frill+horns+beak, brachio, steg, ptero
  crest+beak, sarc long toothed snout, megalodon shark head, anky horns, para crest tube; eyes with sclera, sky-blue
  iris, pupil, two glints, brow), 2 tail (plain, anky club, mega tail fin, steg paired spikes, curved down),
  3–6 legs (chunky leg with thigh, shin, foot, three yellow toes and a pink bead collar; tiny clawed arm; wing;
  fin; brachio pillar).
- **One leg mesh for both sides**: a leg is sculpted once around `x = +leg_x` (`sc_leg_at`) and the game places the
  same mesh at the right side as well. (An earlier version folded the mirror inside the sculpt, which left a ghost
  copy for small `leg_x`; fixed.)
- **Materials**: one painted material per model (3 baked pictures, `paint` returns colour/rough/metal only). Roughness
  0.30–0.40 plastic; eyes glossier (0.18).
- **Screws**: one shared `screw.glb` drawn at each of the 63 seats (`DINO_SCREW`: seat, axis, tilt, quat, tool:
  Body + back legs wrench, Head + Tail + front legs screwdriver). Same seating rule as Clay: `seatPos`/`seatQuat`
  from the Clay node under `Part*` (Megalodon's `ScrewBoss` nesting handled).

### Budgets (`make-all.mjs`)

| model | triangles | picture size | why |
|---|---|---|---|
| `<dino>_body`, `_head`, `_tail` | 15,000 | 1024 | hero parts, seen up close |
| `<dino>_leg_*` (36 files) | 9,000 | 512 | four per dino on screen |
| `screw.glb` | 3,000 | 256 | 7 copies per dino, tiny on screen |
| `screwdriver.glb`, `wrench.glb` | 6,000 | 512 | hand props |

Full build: 66/66 pass, 781.6 s total (avg 11.8 s, max 14.2 s). Draft (`--draft`, 3,000 tris, 512/256 pictures) was
used for the look pass; all final models were built at the budgets above.

| group | files | disk bytes |
|---|---|---|
| body | 9 | 3,393,108 |
| head | 9 | 3,614,956 |
| tail | 9 | 3,184,928 |
| legs | 36 | 8,390,608 |
| screw | 1 | 83,124 |
| tools | 2 | 300,780 |
| **total** | **66** | **18,967,504** |

## 2. Model checks

- `orc model --measure assets/*.glb --json` → **pass, exit 0, 0 problems, 0 hints** (`docs/evidence/p1-measure.json`).
  (The Clay split set had 207 hints: 158 parts with own origins, 35 zero-area faces, 10 origins outside, etc.)
- `orc check` → pass. One LOOK hint remains:
  `assets/trike_head.glb: its 3 pictures and shapes take 18 MB on the graphics card on medium (5 MB on low, 309 MB
  total); loaded models total 649 MB there`. This is the price of painted 1024 pictures on 3 hero parts per dino. On
  low level each 1024 model takes ≈5 MB. Eager models (trike's 7 parts + screw + 2 tools) ≈ 80 MB of pictures at
  medium, a full dino ≈ 67 MB, all nine ≈ 309 MB. Acceptable on phones with 6 GB+; revisit if a low-RAM phone is
  targeted (drop hero parts to 512 or share one picture set).
- Sound hints: the first recipes produced 4 LOOK hints (beep, too thin, too low). Recipes were retuned
  (`sfx_click` wood strike 430 + 690 Hz + air, `sfx_roar` 185→116 + 310→190 + air 760→360, `sfx_tick` 1500 metal +
  620→380 slide, `sfx_thud` 230→120 + air 780→320 + room) → **0 sound hints**.

## 3. Game slice: playroom pick screen (same behaviour as the Clay pick screen)

`game/game/game.blood` (~360 lines): the playroom is built from kit boxes/balls (floor, wooden table, cream mat with
border, striped wall with wainscot and rail, two posters with paper corners, bunting, blocks, topiary pot, pencil,
crayon cup, tool pad); the selected dino's 7 parts + 7 screws stand on the mat; the screwdriver and wrench lie on
the pad; `kit recipe` sounds (9: `sfx_click pop roar whoosh tada thud tick clack star`).

- Choose with A/D or ←/→ (or the phone thumbs) — one step per press; 1/9 … 9/9; name + home pill at the bottom.
- Drag / touch look orbits the camera (±0.9 rad); dino slowly turns on the mat until it shouts.
- Enter / Space / begin button: the dino hops (4.6 m/s, gravity 16) and shouts "RAWR!" for 1.1 s with a roar tuned
  by dino index; landing thud.
- R restarts the screen (keeps "begun").
- Phone: `.touch().mouse(.Look).thumbs([LEFT, RIGHT, BEGIN])`.
- Later models: `rig_data.blood` declares 10 eager models (trike + screw + tools) and 59 `later` (other 8 dinos);
  ORC loads them in the background after the first picture, so the first dino does not wait for 59 files.

Plays: 6 play files; `orc check` judges them and `orc play` passes them (pick 220 steps, trex 47, brachio 64, mega 127,
para 47, demo). Screenshots (`orc see`, 1280×720, software medium): `docs/p1-orc-01-pick.png` (triceratops),
`docs/p1-orc-trex.png`, `docs/p1-orc-brachio.png`, `docs/p1-orc-mega.png`, `docs/p1-orc-para.png`.
Final-quality part sheets (one PNG per dino of its 7 `orc make` sheets): `docs/p1-models-<dino>.png`,
`docs/p1-models-tools.png`, `docs/p1-orc-trex-parts.png`.

### `orc see` stats (pick screen, medium, 1280×720)

| measure | value |
|---|---|
| draws / instances | 65 / 219 |
| triangles | 437,469 (trike or any dino — same budgets; Clay split baseline 329,749–355,029) |
| things | 57 total, 42 seen |
| lights | 0 selected / 0 total |
| memory | textureBytes 442,564,372 · bufferBytes 35,882,776 · wasmBytes 81,002,496 |

Note: `textureBytes` counts every model the runner loaded by the time the picture is taken; ORC streams the `later`
models in during the first frames, so the figure rises from ≈80 MB (first frame) toward 442 MB if left running.

### Look compared with the Clay game (`D:\Projects\dino-builder\media\screenshot.png`)

- **Reads as the same toy set**: blue plastic body, cream belly, teal limbs with pink bead collars and yellow toes,
  big glossy cartoon eyes (sclera + sky-blue iris + pupil + glint), pink frill with blue rim beads and lime horns on
  the trike, red plates on the T-Rex, yellow beaks, the T-Rex's tiny arms now have three little claws.
- **Chunkier, simpler shapes** than the Clay sculpts: single rounded body volume, no creases or toe grooves, collars
  are larger pom-pom beads, head sits big over the body. Swapping the palette to the Clay material colours did most
  of the work; more fidelity would mean more SDF detail per part.
- **Playroom is plainer**: boxes for table/wall/props without the Clay wood/paper SVGs, poster art is colour blocks,
  no clearcoat specular or softbox reflections; ORC lighting is soft and matte. Consider it "needs work" for Phase 2/3
  if visual fidelity matters.

## 4. Publish + PWA

`orc publish --out ../publish --json` (no `--one-file`):

| | bytes |
|---|---|
| total | 15,019,060 |
| startup (first picture) | 3,046,437 — runner + `game.wasm` 942,621 + trike 7 parts + screw + 2 tools |
| firstVisit | 5,755,425 — adds the next dinos' parts ORC prefetches |
| `publish/` folder after `tools/pwa/pwa.mjs` | 96 files, 15,954,954 B |

`tools/pwa/pwa.mjs --json`: build `8661574bee76`, cache `dino-builder-8661574bee76`, shell 27 files 2,329,679 B,
assets 68 files 13,621,656 B, `index.html` 20,342 B (ORC + injected PWA block), icons 5 PNGs, manifest, `sw.js`
3,619 B, `gpu-check.html`.

`tools/pwa/smoke.mjs`: 19/19 (http server, canvas draws, manifest, icons, SW register/activate/control, shell cache,
offline reload draws — `docs/shot-08-pwa-smoke-offline.png`).

## 5. What is not done yet (next phases)

1. **Phase 2 — build play**: drag parts from the 4 containers to their seats (screen-space picking + analytic seats;
   ORC has no GLB raycast), hold-to-tighten screws (driver for Head/Tail/front legs, wrench for Body/back legs),
   loose-screw tilt/spin/lift animation, the 4 tray containers and tool rest poses, celebrate → sticker, take apart.
   The rig data needed (`DINO_PART_AT`, `DINO_SCREW` seat/axis/tilt/quat/tool) is already in `game/game/rig_data.blood`.
2. **Phase 3 — HUD + Dino Book**: album portraits can be rendered from the made models; badges, save (`kit.about(...).saves`).
3. **Phase 4 — habitat** (ground, lake, sea, camera/first-person, weather), **Phase 5 — creatures + Play pack**
   (AI behaviours, photos, sounds), **Phase 6 — verification**, phone checklist on the ASUS ROG Phone 3.
4. Texture memory hint (section 2): decide 1024 vs 512 hero pictures after the phone fps test.
5. `docs/demo-pick.webm` is the old Clay-asset demo; re-render the film on the new build if wanted.
6. PWA icon is still the original Clay `icon.png` copy; new ORC-made dino icon optional.
7. `rig_data.blood`'s `MAY_COME_LATER` currently lists screw + tools too (harmless duplicates of eager models).

## 6. Reproduce

```sh
# from the workspace root
node tools/assets/write-models.mjs
node tools/assets/make-all.mjs --draft --only trex     # quick sheets
node tools/assets/make-all.mjs                         # 13 min, 66 models
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/pick.play --json
node ../engine/orc-blood/cli/orc.mjs see plays/trex.play --out ../docs/p1-orc-trex.png --json
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

Evidence: `docs/evidence/p1-make-full.json`, `p1-measure.json`, `phase1-check.json`, `p1-play.json`, `p1-see.json`,
`phase1-publish.json`, `phase1-pwa.json`, `phase1-smoke.json`.
