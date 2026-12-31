# Phase 1 report — ORC-native asset pipeline and playroom pick screen

Status: **Phase 1 done on the ORC BLOOD recommended art pipeline (`orc make` everywhere). No Clay-derived assets remain
in the game.** Phone check still deferred by the user. Date: 2026-12-31.

| item | result |
|---|---|
| art pipeline | 66 models made by `orc make` from `game/models/*.blood` (66/66 pass, 13 min) |
| total model art | 742,344 tris, 22,328,792 B on disk (≈17 MB gzipped in `publish/`) |
| `orc model --measure` (all 66) | **pass, 0 problems, 0 hints** |
| `orc check` | **pass**, 1 LOOK hint (GPU picture memory), all 6 plays judged |
| `orc play` | pass — pick 220 steps, trex 47, brachio 64, mega 127, para 47, demo ok |
| `orc see` pick screen | 65 draws, 437,301 tris, 35/57 things seen, 0 lights |
| `orc publish --out ../publish` | 18,500,731 B total, startup 3,464,323 B, firstVisit 6,834,616 B |
| `tools/pwa/pwa.mjs` | build `0cf6955d4e00`, cache `dino-builder-0cf6955d4e00`, shell 27 files 2,329,734 B, assets 68 files 17,103,272 B |
| `publish/` folder | 96 files, 19,436,625 B |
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
game/models/<id>_<part>.blood      63 wrappers (generated): struct + impl carve.Shape (room, body, dist, paint)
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
- **Part codes** (`sc_sdf(lk, part, p)`): 0 body (rounded body with chest and hip volume, shoulder and hip bulges
  capped to the torso, neck stub, tail stub, belly shade, optional back plates/spikes/fin/armor), 1 head (nine kinds
  — see below), 2 tail (an 8-node tapered curve; plain, anky club with studs, mega two-lobe caudal fin, steg paired
  thagomizer spikes), 3–6 legs (chunky leg with thigh, knee, shin, ankle, foot, three yellow toe nails and a 7-bead
  pink collar; tiny arm with three yellow claws; ptero membrane wing under bones and a claw; mega swept flipper;
  brachio pillar leg with a wide flat foot).
- **Heads**: T-Rex (big eyes, zigzag teeth, pink mouth line, nostrils, blush, three red crest spikes), Triceratops
  (fan-shaped pink frill with lime dot pattern and teal rim beads, two curved lime brow horns, small nose horn, yellow
  beak, big eyes), Brachiosaurus (two-segment long neck with cream front stripe, yellow muzzle), Stegosaurus (yellow
  beak), Pterodactyl (yellow beak, long red crest), Sarcosuchus (long flat crocodile snout with white zigzag teeth),
  Megalodon (shark head with teeth and ink eyes, gill lines), Ankylosaurus (beaked, small horns), Parasaurolophus
  (yellow bill, long red crest tube). Eyes are geometric: sclera, sky-blue iris, pupil, glint.
- **One leg mesh for both sides**: a leg is sculpted once around `x = +leg_x` (`sc_leg_at`) and the game places the
  same mesh at the right side as well. (An earlier version folded the mirror inside the sculpt, which left a ghost
  copy for small `leg_x`; fixed.)
- **Materials**: one painted material per model with **3 baked pictures** (`paint` returns colour/rough/metal only);
  `dist` adds plastic grain and relief as baked normal-map detail (belly grooves, tail ring bands, screwdriver grip
  ribs, perlin grain). Roughness 0.28–0.38 plastic; eyes and beads glossier (0.10–0.16).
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

Full build: 66/66 pass, 762 s total (avg 11.5 s, max 14.9 s). Draft (`--draft`, 3,000 tris, 512/256 pictures) was
used for the look pass; all final models were built at the budgets above.

| group | files | disk bytes |
|---|---|---|
| body | 9 | 5,849,280 |
| head | 9 | 3,904,440 |
| tail | 9 | 3,491,244 |
| legs | 36 | 8,692,856 |
| screw | 1 | 83,356 |
| tools | 2 | 307,616 |
| **total** | **66** | **22,328,792** |

### Polish pass (second art iteration)

The first full build read as "cute but blobby" in the pick screen: flat bodies, tube legs, tiny eyes, a flat pink
trike frill, plain upright horns, T-Rex arms without claws, and a wide far camera. The whole `dino_sculpt.blood` was
rewritten and the pick screen restaged:

- Bodies got real silhouette: chest and hip volume, capped shoulder bulges so limbs read joined, belly countershade
  driven by normals, two-tone mottle.
- Legs: chunky thigh → knee → shin → ankle → foot with toe box, three toe nails, a pill sole (smax flat bottom) and a
  7-bead collar; T-Rex arms got three claws; Pterodactyl got a swept membrane under three bony fingers; Brachiosaurus
  got pillar legs with a wide foot and a beaded hip collar.
- Tails: 8-node curved taper with a tip; anky club with studs, mega caudal fin, steg thagomizer.
- Heads: geometric protruding eyes with sclera/iris/pupil/glint, brow, cheeks, nostrils, mouth lines and teeth; trike
  frill reshaped into a fan with a bead arc, curved brow horns and a smaller lime nose horn, beak painted only at the
  front so the face reads blue with a yellow beak instead of a yellow blob.
- Surfacing: `dist` relief (plastic grain, belly grooves, tail bands, wood/metal grain on tools) and broader `paint`
  variation (mottle, under-shade, blush, rim-light blends, gloss variety).
- Pick screen: closer hero camera (eye 1.05, 1.56, 3.30 · look 0, 0.62, 0.10 · lens 36°) with a per-dino zoom
  (`PICK_ZOOM`: brachio 1.30, para 1.08, ptero 1.06, sarc 1.04, rest 1.0) so the Brachiosaurus stays in frame; warmer
  key light (`sun −0.50, 0.72, 0.48`, shade 0.55, exposure 1.08, bloom 0.45).

Side by side: old Phase 1 look `docs/shot-10-orc-trex-in-game.png` (pre-`orc make`, Clay GLB) and the first
ORC-native pick shot replaced by the new `docs/p2-pick.png` / `docs/p2-trex.png`.

## 2. Model checks

- `orc model --measure assets/*.glb --json` → **pass, exit 0, 0 problems, 0 hints** (`docs/evidence/p2-measure.json`).
  (The Clay split set had 207 hints: 158 parts with own origins, 35 zero-area faces, 10 origins outside, etc.)
- `orc check` → pass. One LOOK hint remains:
  `assets/anky_body.glb: its 3 pictures and shapes take 18 MB on the graphics card on medium (5 MB on low, 310 MB
  total); loaded models total 649 MB there`. This is the price of painted 1024 pictures on 3 hero parts per dino. On
  low level each 1024 model takes ≈5 MB. Eager models (trike's 7 parts + screw + 2 tools) ≈ 80 MB of pictures at
  medium, a full dino ≈ 67 MB, all nine ≈ 310 MB. Acceptable on phones with 6 GB+; revisit if a low-RAM phone is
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
para 47, demo). Screenshots (`orc see`, 1280×720, software medium): `docs/p2-pick.png` (triceratops),
`docs/p2-trex.png`, `docs/p2-brachio.png`, `docs/p2-mega.png`, `docs/p2-para.png`.
Final-quality part sheets (one PNG per dino of its 7 `orc make` sheets): `docs/p2-models-<dino>.png` (9 files),
`docs/p2-models-tools.png`.

### `orc see` stats (pick screen, medium, 1280×720)

| measure | value |
|---|---|
| draws / instances | 65 / 205 |
| triangles | 437,301 (trike or any dino — same budgets; Clay split baseline 329,749–355,029) |
| things | 57 total, 35 seen |
| lights | 0 selected / 0 total |
| memory | textureBytes 442,564,372 · bufferBytes 36,009,576 · wasmBytes 82,444,288 |

Note: `textureBytes` counts every model the runner loaded by the time the picture is taken; ORC streams the `later`
models in during the first frames, so the figure rises from ≈80 MB (first frame) toward 442 MB if left running.

### Look compared with the Clay game (`D:\Projects\dino-builder\media\screenshot.png`)

- **Same toy set, own sculpt**: blue plastic body, cream belly, teal limbs with pink bead collars and yellow toes,
  big glossy cartoon eyes (sclera + sky-blue iris + pupil + glint), pink frill with blue rim beads and lime horns on
  the trike, red plates and crest on the T-Rex, yellow beaks, the T-Rex's tiny arms with three little claws, anky
  armour and club, shark head and flippers on the Megalodon.
- **Still not a Clay copy**: the Clay sculpts have finer creases, open jaws with tongues, cheek joints and clearcoat
  gloss from a softbox; ORC's plastic is softer and more matte. Within `orc make` (SDF shapes + baked pictures, no
  hand-modelled meshes) this is the ceiling of what the formulas give without another modelling pass.
- **Playroom is plainer**: boxes for table/wall/props without the Clay wood/paper SVGs, poster art is colour blocks.
  Consider it "needs work" for Phase 2/3 if visual fidelity matters.

## 4. Publish + PWA

`orc publish --out ../publish --json` (no `--one-file`):

| | bytes |
|---|---|
| total | 18,500,731 |
| startup (first picture) | 3,464,323 — runner + `game.wasm` ≈ 943 KB + trike 7 parts + screw + 2 tools |
| firstVisit | 6,834,616 — adds the next dinos' parts ORC prefetches |
| `publish/` folder after `tools/pwa/pwa.mjs` | 96 files, 19,436,625 B |

`tools/pwa/pwa.mjs --json`: build `0cf6955d4e00`, cache `dino-builder-0cf6955d4e00`, shell 27 files 2,329,734 B,
assets 68 files 17,103,272 B, `index.html` 20,342 B (ORC + injected PWA block), icons 5 PNGs, manifest, `sw.js`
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
5. `docs/demo-pick.webm` (old Clay-asset demo) was removed; re-render the film on the new build if wanted.
6. PWA icon is still the original Clay `icon.png` copy; new ORC-made dino icon optional.
7. `rig_data.blood`'s `MAY_COME_LATER` currently lists screw + tools too (harmless duplicates of eager models).

## 6. Reproduce

```sh
# from the workspace root
node tools/assets/write-models.mjs
node tools/assets/make-all.mjs --draft --only trex     # quick sheets
node tools/assets/make-all.mjs                         # 13 min, 66 models
node tools/assets/contact-sheet.mjs --prefix trex_ --out docs/p2-models-trex.png
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/pick.play --json
node ../engine/orc-blood/cli/orc.mjs see plays/trex.play --out ../docs/p2-trex.png --json
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

Evidence: `docs/evidence/p2-full.json`, `p2-measure.json`, `p2-see*.json`, `phase1-check.json`, `phase1-publish.json`,
`phase1-pwa.json`, `phase1-smoke.json`.
