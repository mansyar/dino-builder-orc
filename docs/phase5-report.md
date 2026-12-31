# Phase 5 report — valley creatures and the Play pack

Status: **done**. `orc check` PASS, 0 problems, 0 hints — checks: rules, engine, types, build, sounds, picture, scenes, unit tests (5), **20 plays**. `orc publish` PASS: total **7,808,953 B**, startup **2,209,668 B**, firstVisit **4,418,679 B**. PWA build **5de1e1c19dc9** (shell 27 files 2,420,841 B, assets 100 files 6,320,387 B, index 20,565 B), smoke **19/19**, guard clean (128 built files, publish folder 8,744,847 B). Evidence: `docs/evidence/p7-*.json`; shots `docs/p7-mobs.png`, `docs/p7-spawn.png`, `docs/p7-lake.png`.

## What was built

| File | What it holds |
|---|---|
| `game/game/hab_play.blood` (~1,300 lines) | Port of Clay `creatures.ts` + `play.ts`: species table (kind land/air/water/amphib, scale, notice/leave/follow/pet radii, speeds, stride, leg/head/tail amplitudes, orbit, body radius, graze), homes from the layout (T-Rex peeking by the hero tree, Brachiosaurus/Sarcosuchus on the shore, Pterodactyl circling, Megalodon in the lake), mood machine idle → notice (1.25 s) → follow → happy (1.7 s) → return / fetch, per-kind movement (land walk/turn, air flight with bank, shark in-lake steering, amphib water/land settle), personal space, call sounds at intervals, petting, feeding, fetch ball (throw, flight, bounce, lake float, chase, carry back, drop), 12 collectible stars (2 under water), 14 snacks (berries/leaves/fish, 16 s respawn), hearts particles, and per-part animation of the 7 rigid dino parts (legs stride, arms, head look, tail sway, wings flap, shark fin, jump/hop). |
| `game/game/habitat.blood` | Pointer hit-tests fixed to the real Bottom coords (pad, JUMP, DIVE, PET, THROW!, FEED), drag-look, tap-to-pet (quick tap), toast codes 5–10 (`Ball back!`, `NAME got it!`, `Star n / 12!`, `All 12 stars found!`, `Berry/Leaf/Fish in hand`, `NAME says yum!`), snack pill, PET / THROW! / FEED buttons shown only when usable, scenes `hab_mobs` (all 9 dinos, everything found) and `hab_fresh` (Trike + T-Rex, nothing found). |
| `game/game/game.blood` | Actions `pet` (KeyE), `throw` (KeyF), `feed` (KeyG) on top of run/dive/photo; 9 call recipes `call_trike … call_para`; numbers `mobs, ball, fetch, snack, pet_near, fetch_ready, c0..c8_state/_found/_x/_z/_pet`; plays see all 20. |
| `game/game/hab_ground.blood` | Unchanged from Phase 4 (already had homes, dock, arch, shark/sarc/brachio positions). |

## Verified behaviour (new plays)

| Play | Steps | Expects | What it checks |
|---|---|---|---|
| `life.play` | 549 | 7 | From `hab_mobs`: 9 dinos, walk toward Parasaurolophus → it notices and comes close (`pet_near`), tap PET button → `pets` 1 (Friend badge), THROW! button → ball flies (state 2), para chases (state 5), brings it back → `fetch` 1, toast "got it!" (6). |
| `pack.play` | 250 | 10 | Drag to face the first star → walk → `stars` 1, toast 7; keep walking → berry picked up (`snack` 1, toast 9); wait for a dino to come close → FEED button → `snacks` 1, toast 10 "says yum!", snack used up (`snack` 0). |
| `meet.play` | 180 | 7 | From `hab_fresh` (Trike + T-Rex built, nothing found): walk toward the meadow → Trike notices → `found` 1, `c0_found`, toast 2 "Triceratops found!". |
| `habitat.play` | 158 | 15 | Phase 4 play updated: photo now succeeds because dinos stand in view → `toast` 3, `photos` 1. |
| `swim.play` | 880 | 11 | Phase 4 swim/dive play, unchanged and still passing. |

All other 15 plays (album, build/take-apart, pick, turntable, back, demo, per-dino) still pass.

## Numbers (`orc see --scene …`)

| Scene | Draws | Triangles | Things seen / total |
|---|---|---|---|
| `hab_mobs` (all 9 dinos, everything found) | 246 | 2,645,860 | 126 / 240 |
| `hab_spawn` (Trike + T-Rex only) | 98 | 958,182 | 85 / 142 |
| `hab_lake` (Trike + T-Rex only) | 68 | 668,482 | 30 / 148 |

- Memory in `orc see`: textureBytes 9,437,200, bufferBytes ~34.1 MB.
- **Triangles are far above ORC's 150k picture budget** once dinos are in view: a single Clay dino is 50–100k tris (4–8× the 15k hero guidance), and `hab_mobs` with all 9 at once is 2.65M tris. `orc check` raises no LOOK hint for them (the generated part GLBs are split small enough per file to sit under the hint threshold). On a phone this is the main performance risk for the deferred phone test; `hab_spawn` with the default 2 built dinos is 0.96M tris at the spawn camera. If the phone test needs it, the fixes are limiting how many dinos are visible at once or an ORC-native low-poly LOD for the valley.
- Publish: total 7,808,953 B (+29 KB over Phase 4: code + sounds), startup 2,209,668 B, firstVisit 4,418,679 B. PWA build `5de1e1c19dc9`.

## Look and feel

`docs/p7-mobs.png`: meadow with pink blossom trees, lake with reeds/lily pads, Ankylosaurus and Triceratops standing near the shore, Pterodactyl in the sky, hearts/stars HUD ("9 / 9" found, "0 / 12" stars), pad + JUMP/DIVE; hint line at the bottom. `docs/p7-lake.png`: lake view with the dock, stepping stones, reeds, floating stars and snacks. Matches the Clay valley mood; dinos are the original Clay GLB art (rig parts animated by code). `docs/p7-spawn.png`: fresh valley from spawn with Trike + T-Rex only.

Known limits:
- Valley triangle counts high at 9 dinos (see above); the deferred phone test should measure real fps.
- Tap-to-pet uses pointer travel/time (no separate hit area); works with mouse drag or finger tap.
- Underwater view is still the Phase 4 tint approximation; Megalodon only notices when the player is in the water (as in Clay).
- The valley position is not saved between visits; found/pets/dived/stars/snacks/fetch/photos are saved.

## Reproduce

```sh
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/life.play plays/pack.play plays/meet.play --json
node ../engine/orc-blood/cli/orc.mjs see --scene hab_mobs --out ../docs/p7-mobs.png
cd ..
node tools/pwa/pwa.mjs --json && node tools/pwa/smoke.mjs --json
```
