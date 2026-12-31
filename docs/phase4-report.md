# Phase 4 report — Dino Valley (habitat): terrain, water, first-person walk / swim / dive, photos

Status: **done**. `orc check` PASS, 0 hints: rules, engine, types, build, sounds, picture, scenes, unit tests (5 tests), **16 plays**. `orc publish` PASS (7,779,493 B; startup 2,180,208 B; firstVisit 4,389,219 B). PWA build `015fc4acea52`, smoke 19/19, guard clean (128 built files). `docs/evidence/p6-*.json` holds the command output.

## What was built

| File | What it holds |
|---|---|
| `game/game/hab_ground.blood` | Port of Clay `ground.ts`: analytic `ground_h(x,z)`, lake ellipse `lake_d`, `water_depth_at`, path distance, `place_code` (0 Deep Lake … 4 Sunny Meadow, same order as `ALBUM_PLACES`), `yaw_to`, and `lay_out()` — the deterministic scenery layout (hero tree, dock with mooring posts, signpost, stone arch, 8 tree placements + 42 rim trees + 16 rim rocks, 30 bushes, 44 ferns/mushrooms + 6 hand-placed, rocks/logs/stepping stones/pebbles, 30 reeds, 24 lily pads, 12 corals + bubble spots, 28 seaweeds, 76 flowers, 190 grass tufts, 11 clouds, welcome cluster; ~645 props, colliders for trees/rocks/arch/dock/logs/signpost) and `resolve_at()` circle collision. |
| `game/game/hab_world.blood` | The valley drawn as **own meshes** (`kit.Mesh`, painted corners, `blown` wind): 4 meshes — `M_TERRAIN` (96×96 quads over ±100 m, vertex heights and colours by ground_h/lake/forest/path/hills/rock/beach/bed rules from Clay's terrain shader), `M_SOFT` (mushrooms, reeds, lilies, seaweed, coral, flowers, grass, ferns — with wind bend), `M_HARD` (trees, bushes, rocks, logs, dock, signpost, arch, stepping stones, pebbles, clouds excluded), `M_WING` (butterfly wings). `build_valley_meshes() -> Vec<kit.Mesh>`. Clouds are 33 `.Ball` things (no shadow, drift with time); 10 butterflies × 2 wing instances flap along fixed spots. |
| `game/game/habitat.blood` | The habitat state (`Hab`), `enter_habitat` / `leave_habitat`, `hab_step` (first-person movement, run, jump, auto swim, dive, underwater, camera bob, footsteps/splash/bubble sounds, ripples, ambient loops), custom on-screen pad + JUMP/DIVE + home + camera buttons with pointer hit tests, drag-to-look from `point_x/point_y` deltas, `capture_photo` (nearest dino in view, place name, flash, photo toast), toasts, `draw_habitat` (camera, sun/sky/sea `p.sea = Some(kit.Sea{ level: WATER_Y, waves: 0.34, clear: 2.8, foam: 0.8 })`, underwater tint, ripples as `p.ring`), `hab_hud`, `hab_scene` named scenes. |
| `game/game/game.blood` | Wired: actions `run` (Shift), `dive` (C / Down), `photo` (KeyP); 9 new recipes (`sfx_step`, `sfx_hop`, `sfx_splash`, `sfx_bubble`, `sfx_chime`, `sfx_discover`, `sfx_photo`, `amb_wind`, `amb_under`); `Play.props/cols/mobs/hab`; `meshes()` → `build_valley_meshes()`; `step` → `hab_step`; `draw` → `draw_habitat`; numbers: `habitat, swim, under, air, hx, hz, hy, h_yaw, h_pitch, dive, toast, place, photos`; EXPLORE! button on the pick screen (right of BUILD!) and the built screen (under the name pill), only when at least one dino is built; scenes `hab_spawn, hab_lake, hab_swim, hab_under, hab_forest, hab_arch`. |
| `game/game/hab_tests.blood` | 2 unit tests: ground/lake/places/layout sanity; the valley door opens when a dino is built. |
| `game/plays/habitat.play`, `game/plays/swim.play` | Playable tests (below). |

## How controls work

- **Desktop**: W A S D / arrows move, Shift run, Space jump (or swim up), C / Down arrow dive, drag with the mouse (hold click) to look, P photo, click the on-screen home / camera / JUMP / DIVE / pad.
- **Phone / touch**: the same custom overlay — bottom-left pad (walk/turn), JUMP (green) and DIVE (blue) discs bottom-right, home and pink camera top corners, drag anywhere else to look. This is drawn with `kit.Words` and hit-tested from `point_x/point_y` (`.mouse(.Point).even().touch()`); ORC's `.thumbs` is not used because it would blank out taps in the left half of the picture and with `.mouse(.Look)` kill all HUD buttons (see `cli/web/main.js`). The pad is visible on desktop too (harmless).
- No `ControlLeft` binding: Chrome ignores Control-held keys and Ctrl+W closes tabs (the LOOK hint said so); C and ArrowDown replace it.

## Verified behaviour (plays)

| Play | Steps | Expects | What it checks |
|---|---|---|---|
| `habitat.play` | 158 | 15 | Enter valley from `hab_spawn` (mode 6, land, meadow), walk forward 1 s (`hz` drops), jump + land, photo with no dino → toast "Look at a dino!" and photos still 0, pad press + push, drag look (yaw changes), home button → back to pick screen (mode 0). |
| `swim.play` | 880 | 11 | From `hab_lake` walk into the lake → `swim` true; hold DIVE → `under` true, `dived` saved flag true, dive depth rises, toast "Deep dive!"; hold JUMP → surface; turn round and swim back → land again. |

All 14 earlier plays (build, celebrate, take apart, album, pick, turntable, back, demo, per-dino) still pass unchanged.

## Numbers (`orc see --scene …`)

| Scene | Draws | Triangles | Things (seen / total) |
|---|---|---|---|
| `hab_spawn` | 36 | 233,086 | 56 / 25 |
| `hab_lake` | 36 | 238,734 | 56 / 14 |
| `hab_forest` | 34 | 231,038 | 56 / 8 |
| `hab_arch` | 36 | 227,214 | 56 / 8 |
| `hab_swim` | 35 | 223,550 | 56 / 4 |
| `hab_under` | 31 | 221,437 | 56 / 3 |
| `built_demo` (pick room) | 61 | 278,389 | 55 / 36 |

- Memory in `orc see` (pick state): textureBytes 9,437,200, bufferBytes ~34 MB, wasmBytes ~63.6 MB. The valley adds no textures.
- Valley triangles: 221–239k per frame, above ORC's 150,000 picture budget, mostly the terrain (18,432 quads → 2 tris each) plus ~4,000 low-poly props. No LOOK hint applies because these are drawn as 3 own-mesh things. If a phone needs it, terrain can drop to 64×64 quads (≈ −13k tris) and grass/flowers counts halved.
- Publish: total 7,779,493 B, startup 2,180,208 B, firstVisit 4,389,219 B (valley adds no files; the +60 KB over Phase 3 is code/wasm). PWA build `015fc4acea52`: shell 27 files 2,391,381 B, assets 100 files 6,320,387 B, index 20,565 B; publish folder 128 files 8,715,387 B; smoke 19/19; guard clean.

## Look: what matches Clay and what differs

Screenshots: `docs/p6-hab_spawn.png`, `docs/p6-hab_lake.png`, `docs/p6-hab_forest.png`, `docs/p6-hab_arch.png`, `docs/p6-hab_swim.png`, `docs/p6-hab_under.png`, `docs/p6-built.png` (EXPLORE! button on the built screen).

- **Matches the Clay layout**: spawn in the sunny meadow facing the forest with the lake to the left, signpost ahead, pink blossoms, pines, hero tree, stone arch, dock with posts, lake with lily pads/reeds/coral/seaweed, clouds and butterflies, same heights (ground_h is the same formula), same place names.
- **ORC gains**: real water surface (`p.sea`) with foam and waves, wind sway on grass/ferns/reeds/seaweed, soft sun shadows across the whole valley, real sky and haze, `p.ring` ripples on splashes.
- **ORC loses / differs**: the Clay game used custom terrain and water shaders, so terrain colours here are per-vertex painted (smooth blobs, no texture detail) and trees are chunky low-poly blobs (not Clay's GLB nature kit). No Snell window or volumetric underwater look — the underwater view is a murky blue tint with visible bed silhouettes (`hab_under.png`); acceptable, not a feature film. First-person hands/tools none (Clay had none either).

## Known gaps / carried to Phase 5

- **No dinos in the valley yet** (`mobs` is empty): photos always answer "Look at a dino!" and `found` / `pets` stay as saved. Phase 5 fills `mobs` and adds the 9 creatures, AI, calls, petting, Play pack (ball, stars, snacks), and the `found`/`pet`/`feed` events that write the Dino Book. `hab_ground.blood` already computes `sarc_x/z`, `brachio_x/z`, dock, arch; `Creature` and the toast codes `TOAST_FOUND` are ready.
- Petting (quick tap = pet in Clay) is not implemented — every tap is look/drag. It belongs with the creatures in Phase 5.
- `leave_habitat` returns to the pick screen (EXPLORE! is also on the built screen; home always goes to pick).
- Underwater visual is an approximation (no custom shaders in ORC).
- The valley is not saved while walking (position resets to spawn on each entry, as in Clay `enterHabitat`).

## Reproduce

```sh
cd game
node ../engine/orc-blood/cli/orc.mjs check --tests --json
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/habitat.play --json
node ../engine/orc-blood/cli/orc.mjs play plays/swim.play --json
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --out ../docs/p6-hab_spawn.png
cd ..
node tools/pwa/pwa.mjs --json && node tools/pwa/smoke.mjs --json
```
