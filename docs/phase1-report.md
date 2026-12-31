# Phase 1 report — asset pipeline and playroom pick screen

Status: **Phase 1 done on the hybrid pipeline chosen by the user (Option B).** The nine toy dinos are the Clay-authored
GLBs from the Dino Builder repository, converted to the ORC BLOOD standard by our own Node script; the screw,
screwdriver and wrench are made with `orc make`. The earlier all-`orc make` dino sculpt was retired after the user
judged the Clay models better. Phone check still deferred. Date: 2026-12-31.

| item | result |
|---|---|
| art pipeline | `tools/assets/clay-dinos.mjs` (63 dino part GLBs + `rig_data.blood` + credits) and `tools/assets/make-all.mjs` (`orc make` for 3 props) |
| models in game | 66 GLBs: 63 Clay dino parts (517,886 tris, 15,667,992 B) + 3 `orc make` props (15,000 tris, 390,972 B) |
| total model art | 532,886 tris, 16,058,964 B on disk (≈6.1 MB gzipped in `publish/assets`) |
| `orc model --measure` (all 66) | **pass, exit 0, 0 problems**, 80 hints (63 own origins, 9 origin outside, 7 zero-area, 1 many tris) |
| `orc check` | **pass, exit 0, 0 LOOK hints**, all 6 plays judged |
| `orc play` | pass — pick 220 steps, trex 47, brachio 64, mega 127, para 47, demo 625 |
| `orc see` pick screen | 65 draws, 205 instances, 312,373 tris, 35/57 things seen, 0 lights |
| `orc publish --out ../publish` | 7,485,035 B total, startup 2,110,131 B, firstVisit 4,118,414 B |
| `tools/pwa/pwa.mjs` | build `9cbefb4b0524`, cache `dino-builder-9cbefb4b0524`, shell 27 files 2,320,934 B, assets 68 files 6,096,376 B |
| `publish/` folder | 96 files, 8,420,929 B |
| `tools/pwa/smoke.mjs` | **19/19** checks (http, manifest, SW, offline reload draws) |
| `guard.mjs --built publish` | 96 files, nothing private found (private-words list absent → unchecked) |

---

## 1. Pipeline: hybrid art

```
D:\Projects\dino-builder\assets\models\*.glb   (read-only source: Clay-authored dino GLBs)
        │  node tools/assets/clay-dinos.mjs
        ▼
game/assets/dinos/<id>/<part>.glb   63 part GLBs (screw subtree removed, +90° yaw baked, emissive strength stripped)
game/game/rig_data.blood            model indices, part pivots, ScrewDef table, add_models(), MAY_COME_LATER
game/CREDITS.md                     credit lines (Clay-derived dinos + orc make props)

game/models/screw.blood             orc make: one cross-head screw shared by all 63 seats
game/models/screwdriver.blood       orc make: yellow grip-ringed handle, steel shaft
game/models/wrench.blood            orc make: red open jaw + ring
        │  node tools/assets/make-all.mjs
        ▼
game/assets/{screw,screwdriver,wrench}.glb
```

### Clay → ORC conversion (`tools/assets/clay-dinos.mjs`)

- Each dino is one scene root `DinoRig` with 7 translation-only children `PartBody, PartHead, PartTail, PartLegFL,
  PartLegFR, PartLegBL, PartLegBR`; inside each part a `Screw<Key>` node and a `Socket<Key>` node.
- For every part the script extracts the part's children **minus the screw subtree** into its own GLB, adds a root
  rotation of +90° about +Y (Clay models lie along +X; ORC expects front −Z), strips
  `KHR_materials_emissive_strength` by baking it into `emissiveFactor` (clamped to 1), packs only the used
  nodes/meshes/materials/accessors/bufferViews, and refuses anything it can't convert safely (node matrices, other
  extensions, non-triangle primitives).
- Screw seating is read from the same nodes: `seat = Q0·seatRel.t`, `axis = normalize(Q0·(seatQ·+Y))`, `tilt`
  horizontal perpendicular to the axis, `quat = Q0·seatRel.q`, `tool` from the Clay rule (Body + back legs wrench;
  Head + Tail + front legs screwdriver). Megalodon's nested `ScrewBoss/ScrewBody` path is handled.
- Order of models: trike 7 parts (indices 0–6, eager), then `screw.glb` 7, `screwdriver.glb` 8, `wrench.glb` 9,
  then the other 8 dinos' 56 parts (10–65) in `MAY_COME_LATER`.
- Writes `game/game/rig_data.blood` and `game/CREDITS.md`. Source files in `D:\Projects\dino-builder` are never
  modified.

### `orc make` props (`tools/assets/make-all.mjs`)

| model | triangles | picture size | disk bytes | build time |
|---|---|---|---|---|
| `screw.glb` | 3,000 | 256 | 83,356 | 9.3 s |
| `screwdriver.glb` | 6,000 | 512 | 151,204 | 8.9 s |
| `wrench.glb` | 6,000 | 512 | 156,412 | 9.0 s |

The dinos' own screws are drawn with the single shared `screw.glb` at all 63 seats.

### Dinos (Clay art)

All nine share the Clay palette and construction: blue plastic body, cream belly, teal limbs with pink bead collars
and yellow toes, glossy cartoon eyes with glints and blush. Differences: Triceratops (large frill with lime spots and
blue rim beads, two big lime brow horns, small nose horn, lime beak), T-Rex (open jaw with teeth and tongue, side
eyes, red back fins, tiny arms), Brachiosaurus (long neck, yellow-beaked head, yellow ridge), Stegosaurus (red back
plates, thagomizer spikes), Pterodactyl (pink membrane wings, long red crest, yellow beak), Sarcosuchus (long
crocodile snout with white teeth), Megalodon (shark head with teeth and ink eyes, dorsal fin, flippers, tail fin),
Ankylosaurus (yellow armour scutes, shoulder spikes, club tail), Parasaurolophus (long red crest tube, yellow bill).

## 2. Model checks

- `orc model --measure assets/*.glb --json` → **pass, exit 0, 0 problems**, 80 hints (`docs/evidence/p3-measure.json`):
  63 "parts have origins of their own" (each part GLB keeps its own joint origin), 9 "origin lies outside of it"
  (limbs, wings, fins pivot outside their mesh), 7 "triangles have no area" (sub-pixel degenerate faces in the Clay
  meshes), 1 "triangles are many for one thing" (T-Rex body 60k-class meshes; hero budget is 15k, picture 150k).
  All hints, no failures — the game builds and draws them as they are.
- `orc check` → **pass, 0 hints**. The earlier `orc make` texture-memory hint is gone (the Clay models carry no
  baked pictures; only the 3 tiny props do).

## 3. Game slice: playroom pick screen

`game/game/game.blood` (~360 lines): the playroom is built from kit boxes/balls (floor, wooden table, cream mat with
border, striped wall with wainscot and rail, two posters with paper corners, bunting, blocks, topiary pot, pencil,
crayon cup, tool pad); the selected dino's 7 parts + 7 screws stand on the mat; the screwdriver and wrench lie on the
pad; nine `kit recipe` sounds (`sfx_click pop roar whoosh tada thud tick clack star`).

- Choose with A/D or ←/→ (or phone thumbs) — one step per press; 1/9 … 9/9; name + home pill at the bottom.
- Drag / touch look orbits the camera (±0.9 rad); the dino rests turned `DINO_REST = 0.45` rad plus its own slow
  `g.turn` spin (0.45 rad/s) until it shouts — a three-quarter view so eyes and face read (side-set Clay eyes are
  hidden straight-on).
- Camera: `PICK_EYE (0.30, 1.90, 3.42)`, `PICK_LOOK (0.0, 0.56, 0.08)`, `LENS 36`. Sun `−0.50, 0.72, 0.48`,
  shade 0.55, vivid 0.06, exposure 1.08, bloom 0.45.
- Enter / Space / begin button: the dino hops (4.6 m/s, gravity 16) and shouts "RAWR!" for 1.1 s with a roar tuned by
  dino index; landing thud. R restarts the screen (keeps "begun").
- Phone: `.touch().mouse(.Look).thumbs([LEFT, RIGHT, BEGIN])`.
- Later models: 10 eager (trike's 7 parts + screw + screwdriver + wrench) and 56 `later` (other 8 dinos' parts).

Plays: 6 files; `orc check` judges them and `orc play` passes them (pick 220 steps, trex 47, brachio 64, mega 127,
para 47, demo 625). Screenshots (`orc see`, 1280×720, software medium): `docs/p3-pick.png` (triceratops),
`docs/p3-trex.png`, `docs/p3-brachio.png`, `docs/p3-mega.png`, `docs/p3-para.png`.

### `orc see` stats (pick screen, medium, 1280×720)

| picture | draws | instances | triangles | things seen |
|---|---|---|---|---|
| pick (trike) | 65 | 205 | 312,373 | 35 / 57 |
| trex | 65 | 207 | 302,389 | 36 / 57 |
| brachio | 65 | 207 | 290,725 | 36 / 57 |
| mega | 65 | 207 | 275,317 | 36 / 57 |
| para | 65 | 207 | 337,677 | 36 / 57 |

Memory: `textureBytes` 9,437,200 (was 442 MB with painted `orc make` dinos), `bufferBytes` 29,987,696,
`wasmBytes` 63,569,920. Lights 0/0. Triangle total per frame is above the 150,000 "picture" LOOK budget (≈2×) because
one Clay dino is ~35–45k tris; `orc check` does not count loaded `.later` models, so no hint appears.

### Look compared with the Clay game (`D:\Projects\dino-builder\media\screenshot.png`)

- **Same toys**: the dino art is the Clay art, with its fine features (open jaws, teeth, tongues, eyelids, nostrils,
  blush, bead collars, toe nails) intact.
- **Lighting**: ORC's soft sun + sky gives a clean bright playroom with readable shadows; Clay's clearcoat/softbox
  gloss is slightly stronger on the plastic, but ORC's exposure 1.08 / bloom 0.45 / three-quarter camera gets close
  to the original screenshot.
- **Playroom**: boxes for table/wall/props without the Clay SVG textures (wood grain, mat pattern, poster art,
  wallpaper) — that is the main remaining visual gap; it belongs to Phase 2/3 polish.

## 4. Publish + PWA

`orc publish --out ../publish --json` (no `--one-file`):

| | bytes |
|---|---|
| total | 7,485,035 |
| startup (first picture) | 2,110,131 — runner + `game.wasm` + trike 7 parts + screw + 2 tools |
| firstVisit | 4,118,414 — adds the next dinos' parts ORC prefetches |
| `publish/` folder after `tools/pwa/pwa.mjs` | 96 files, 8,420,929 B |

`tools/pwa/pwa.mjs --json`: build `9cbefb4b0524`, cache `dino-builder-9cbefb4b0524`, shell 27 files 2,320,934 B,
assets 68 files 6,096,376 B, `index.html` 19,484 B, icons 5 PNGs, manifest, `sw.js`, `gpu-check.html`.
`tools/pwa/smoke.mjs`: 19/19 (server, canvas, manifest, icons, SW register/activate/control, shell cache, offline
reload draws). `guard.mjs --built publish`: 96 files clean.

## 5. What is not done yet (next phases)

1. **Phase 2 — build play**: drag the 4 part containers / 6 parts to their seats (screen-space picking + analytic
   seats; ORC has no GLB raycast), hold-to-tighten screws (driver for Head/Tail/front legs, wrench for Body/back
   legs), loose-screw tilt/spin/lift animation, celebrate → sticker, take apart. Rig data (`DINO_PART_AT`,
   `DINO_SCREW` seat/axis/tilt/quat/tool) is already in `game/game/rig_data.blood`.
2. **Phase 3 — HUD + Dino Book**: album portraits, badges, save (`kit.about(...).saves`).
3. **Phase 4 — habitat**, **Phase 5 — creatures + Play pack**, **Phase 6 — verification**, phone checklist on the
   ASUS ROG Phone 3.
4. Playroom textures/props (wood grain, mat, posters) — needs ORC-made or rasterised textures; `orc check` texture
   budget is per model, keep them small.
5. Triangle budget: Clay dino parts are 10k–25k tris each (one dino ≈ 75k); if picture-budget warnings or phone fps
   matter, keep the pick screen to one dino at a time (already the case) and re-check fps on the phone.
6. `docs/demo-pick.webm` (removed old demo) — re-render a demo film after Phase 2.
7. PWA icon is still the Clay `icon.png` copy; optional new icon.

## 6. Reproduce

```sh
# from the workspace root
node tools/assets/clay-dinos.mjs --json        # 63 dino part GLBs + rig_data.blood + credits
node tools/assets/make-all.mjs --json          # 3 orc make props (~30 s)
cd game
node ../engine/orc-blood/cli/orc.mjs model --measure assets/*.glb --json
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/pick.play --json
node ../engine/orc-blood/cli/orc.mjs see plays/trex.play --out ../docs/p3-trex.png --json
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

Evidence: `docs/evidence/p3-dinos.json`, `p3-measure.json`, `p3-see*.json`, `phase1-check.json`, `phase1-play.json`,
`phase1-publish.json`, `phase1-pwa.json`, `phase1-smoke.json`.
