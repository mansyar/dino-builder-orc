# Phase 2 report — the build table

Status: **done.** The pick screen now leads into the Clay playroom's build table: drag the six parts of a dino into place, hold a screw with the right tool (yellow screwdriver for cross-heads, red wrench for hex), watch the turntable bring the far side round, get the sticker and `RAWR!`, then take the dino apart again on the same table. All of it runs in ORC BLOOD 0.7.0 (Blood 0.0.26) with the hybrid art from Phase 1 (Clay-authored dino parts converted to ORC standard + `orc make` screw/screwdriver/wrench) and kit-built shapes for the playroom.

| what | result |
|---|---|
| `orc check --json` | PASS, exit 0 — 0 problems, 0 hints (rules, engine, types, build, sounds, picture + 12 plays) |
| `orc play` (12 plays) | PASS, exit 0 — 160 expects, all ok |
| `orc see` (pick screen, default camera) | PASS — 61 draws, 203 instances, 288,397 tris, 55 things / 36 seen, 0 lights |
| `orc publish --out ../publish --json` | PASS, exit 0 — total 7,507,310 B, startup 2,132,406 B, firstVisit 4,270,513 B |
| `tools/pwa/pwa.mjs` | PASS — build `6f3a106c2211`, cache `dino-builder-6f3a106c2211`, shell 27 files 2,343,209 B, assets 68 files 6,096,376 B |
| `tools/pwa/smoke.mjs` | PASS — 19/19 checks |
| `publish/` after PWA | 96 files, 8,443,204 B |
| `engine/orc-blood/tools/guard.mjs --built publish` | 96 built files, nothing private found |

Evidence: `docs/evidence/p4-*.json`. Screenshots: `docs/p4-*.png`.

## What was ported from the Clay game

The logic is read off `D:/Projects/dino-builder/src/game/game.ts`, `config.ts`, `effects.ts` and `src/ui/ui.ts` (read-only) and kept the same numbers and timing, so the toy feels the same.

### Modes

`mode` is one number in the game state:

| mode | name | what happens |
|---|---|---|
| 0 | pick | the Phase 1 picker: orbit camera, spin, hop + `RAWR!`; `BUILD!` / `BUILD AGAIN!` starts the table, `<` `>` switch dino, `n / 9 built` top right |
| 1 | build | parts start in their Clay tray spots, loose body screw with halo; drag, hold-to-tighten, turntable; when all parts placed and all 7 screws tight → celebrate |
| 2 | celebrate | `RAWR!`, hops, wing/fin flaps, confetti bursts (0.45, 1.05, 1.65, 2.3, 2.42 s), `NEW STICKER!` at 2.3 s (saved), 4.7 s long |
| 3 | built | idle dino, `TAKE APART` (yellow, left) and `ALL DONE` (green, right) buttons; the picker shows `BUILD AGAIN!` for a built dino |
| 4 | take apart | all screws tight, blue halos on the six looseable screws, hold with the tool to take a part off; when everything is in the tray back to build with only the body screw loose |

`ALL DONE` and `< DINOS` return to the picker; the built bit is saved (`kit.saves("dino-builder", 1)`, `built` 0..511) so `n / 9 built` and `BUILD AGAIN!` survive a reload.

### Timing and numbers (Clay `config.ts` → `game/game/build.blood`)

- hold-to-tighten 1.1 s, hold-to-loosen 0.95 s, snap 0.30 s, return 0.32 s, pop 0.62 s, turntable turn 1.05 s, auto-turn wait 0.55 s, close-camera move 0.38 s, celebrate 4.7 s
- loose screw: lifts 0.06 m along its axis, tilts 0.24 rad + 0.035·sin(5.5 t), spins while being driven; halo ring at 0.068 m
- drag hover plane 1.08 m; drop snap radius 0.38 m (nearest empty slot in the table plane); screw pick radius 0.30 m in pointer units (halves of picture height)
- tool assignments: body + hind legs = wrench; head + tail + front legs = screwdriver (trike/trex/… the Clay `SCREWS` table)
- tray homes, part pivots, screw seats/axes/tilts/quaternions: the Clay `HOMES` + rig positions, emitted into `game/game/rig_data.blood` by `tools/assets/clay-dinos.mjs` (`DINO_HOME_AT`, `DINO_HOME_RY`, `DINO_PART_MID`, `DINO_PART_RADIUS`, `DINO_SCREW`)
- celebrate motion: crouch 0.45 s, hops |sin|^0.85 every 0.6 s until 2.25 s, roar 0.62–1.85 s (head up, flutter), pterodactyl wing flap / megalodon fin flap, tail sway
- camera poses: pick eye (0.30, 1.90, 3.42) → look (0, 0.56, 0.08) lens 36°; build (0.90, 4.35, 5.85) → (0, 0.38, 0.45) lens 38°; close (0.90, 3.50, 5.15) → (0, 0.50, 0.30) lens 38°; cross-faded over 0.38 s

### Input

- `about(...).touch().mouse(.Point).even()` — one finger is the mouse; pointer coordinates arrive in halves of the picture height, so `camera.ray_through(point_x, point_y, 1.0)` and the even projection agree in every window shape and on every phone
- pick: pointer tap on `BUILD!`, `<`, `>`, or anywhere = hop + `RAWR!`; keys A/D or arrows, Space/Enter, R restart
- build: hold pointer on a tray part → it follows the pointer on the 1.08 m plane; release over a slot (green halo) → snap + seated + that screw becomes loose + `click`; release elsewhere → returns home
- tighten: hold pointer on a loose screw (yellow halo) with the right tool → screw driver tool appears on the screw head, progress ring/bar fills over 1.1 s, ticks speed up in pitch, `clack`, sparkle burst, gold ring pulse; heavy tool (wrench) turns slower in pitch
- turntable: `TURN` button top-right (manual half-turn, 1.05 s), or automatic half-turn after 0.55 s when no loose screw on the visible side can be reached
- take apart: `TAKE APART` button (bottom, left of centre) → hold each tight non-body screw 0.95 s → part pops to the tray; the turntable turns by itself for the far side; last part off → back to the build table
- the remaining thumbs for phones are still the pick-screen ones (`LEFT`, `RIGHT`, `BEGIN`); all build interactions are pointer (touch) driven

### Sound and effects

- Sounds stay 100 % ORC Blood kit recipes in `game/game/game.blood` (no audio files): `sfx_click`, `sfx_pop`, `sfx_roar`, `sfx_whoosh`, `sfx_tada`, `sfx_thud`, `sfx_tick`, `sfx_clack`, `sfx_star`
- Confetti and sparkles are kit `Picture.burst` sprites (Dust/Spark) driven by a 12-slot ring buffer of bursts in `build.blood`; ring pulses are thin torus-shape pulses drawn as `kit.Thing` rings around the screw axis (gold on tighten, blue on loosen/part pop), no custom shaders

## Files

- `game/game/game.blood` — `Play` state, `kit.Game` impl, pick screen, celebrate/idle pose (`show_dino`), HUD (`pick_hud`, `show_hud`), room, 9 sound recipes, save/load
- `game/game/build.blood` — the build table: mode machine, camera poses, drag/drop, screws, tools, turntable, FX, table HUD (`< DINOS`, pips, `TURN`, hint line, `BUILD!`, `TAKE APART`, `ALL DONE`)
- `game/game/rig_data.blood` — generated by `tools/assets/clay-dinos.mjs` (models list, part models, homes, mid points/radii, `ScrewDef` table)
- `tools/assets/clay-dinos.mjs` — now also emits `DINO_HOME_AT`, `DINO_HOME_RY`, `DINO_PART_MID`, `DINO_PART_RADIUS` (measured with `orc model --measure`)
- `tools/play-coords.mjs` — prints `.even()` pointer coordinates for writing plays by hand: tray press points, slot drop pointers, facing screw heads in both yaw 0 and yaw π for any dino index (`node tools/play-coords.mjs 0`)
- `game/plays/` — 12 plays: the 6 Phase 1 pick plays + 6 new ones

## Plays (all pass)

| play | steps | expects | what it proves |
|---|---|---|---|
| pick | 220 | 16 | picker: switch, spin, hop, `RAWR!`, restart, wrap |
| trex / brachio / mega / para | 47 / 64 / 127 / 47 | 1 each | `<` `>` cycling to each dino |
| demo | 625 | 3 | tour of all nine, ends on T-Rex |
| build-basic | 1,905 | 45 | Trike: BUILD!, six drags, 7 screws, auto-turn, celebrate, sticker, built 1 |
| build-trex | 2,025 | 17 | `>` to T-Rex, whole build, `ALL DONE` → picker shows T-Rex built |
| build-ptero | 2,044 | 19 | Pterodactyl (`>>>` three times): wings seat, whole build, sticker |
| takeapart | 3,122 | 35 | Trike built then `TAKE APART`: four legs off, auto-turn, head+tail off, back to build table with 6 parts in tray and body screw loose, `< DINOS` returns with `BUILD AGAIN!` |
| turntable | 246 | 9 | `TURN` button turns and turns back (whoosh, thud) |
| back | 172 | 12 | `< DINOS` mid-build resets the tray, parts and screws |

Play pointers were produced with `tools/play-coords.mjs`; the plays are a regression net for the whole Clay timing table. `orc check` runs all 12.

## Screenshots (`orc see plays/<play>.play --at <t> --out ...`)

| file | when |
|---|---|
| `docs/p4-pick.png` | pick screen after Phase 2 HUD (BUILD! pink, arrows, `0 / 9 built`, Triceratops pill) |
| `docs/p4-a-tray.png` | build table at start: body on mat with loose body screw halo, six parts in tray, tool pad, TURN/pips/HUD |
| `docs/p4-b-drag.png` | head dragged over its slot: green hover halo |
| `docs/p4-c-tighten.png` | holding LegFL screw with the yellow screwdriver, progress + blue halos on loose screws |
| `docs/p4-d-turned.png` | after the auto-turntable: flank side facing, 4 legs tight (gold pips), flank halos showing |
| `docs/p4-e2-body-later.png` | wrench on the body screw (ring around the hex head) |
| `docs/p4-f-roar.png` | celebrate: `RAWR!`, confetti, hop |
| `docs/p4-g-sticker.png` | celebrate 2.4 s: `NEW STICKER!`, `1 / 9 built`, second confetti burst |
| `docs/p4-h-built.png` | built mode: idle dino, `TAKE APART` / `ALL DONE`, name pill, `1 / 9 built` |
| `docs/p4-m-built-again.png` | picker after building: `BUILD AGAIN!`, `1 / 9 built` |
| `docs/p4-n-trex-built.png` | T-Rex built |
| `docs/p4-o-ptero-turned.png` | Pterodactyl in build mode, turned, wings seated, halos on flank |
| `docs/p4-p-ptero-built.png` | Pterodactyl built (wings out) |
| `docs/p4-j-tapart-pop.png` | take apart active: blue halos on flank, screwdriver on leg screw, blue progress, "Hold a screw to take the part off." |
| `docs/p4-k-tapart-turned.png` | take apart after the auto-turn: legs in tray, blue halos on flank screws |
| `docs/p4-l-tapart-head.png` | screwdriver on the head screw, blue progress bar |

## Deviations from Clay that are known and on purpose

- No custom shaders or DOM: the progress ring is kit shapes + words, the confetti is kit burst sprites. The table no longer has Clay's clearcoat / softbox look; the hybrid art compensates with the Clay dino GLBs.
- Ghost previews of parts are not translucent (ORC `kit.Thing` has no alpha): the slot is shown by its glowing ring instead (green when hovered, light blue otherwise).
- The build table on phones relies on touch-drag (pointer) for parts and screws; the picker still shows the `LEFT` / `RIGHT` / `BEGIN` thumbs. A dedicated thumbs layout for build mode is not needed (dragging and holding are pointer gestures) but should be checked on the ROG Phone 3 checklist ("touch look, .thumbs feel") when that test is resumed.
- Hall of fame / Dino Book, habitat, creatures and the Play pack are later phases (3–5) and untouched here.
- `sfx_*` recipe sounds are ORC-synthesised, not Clay's WebAudio samples; timbre differs, timing/volumes follow Clay.

## Reproduce

```sh
# from the workspace root
node tools/assets/clay-dinos.mjs --json        # regenerate dino parts + rig_data.blood (homes, radii, screws)
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/*.play --json
node ../engine/orc-blood/cli/orc.mjs see --inspect --json
node ../engine/orc-blood/cli/orc.mjs see plays/build-basic.play --at 2.0s --out ../docs/p4-a-tray.png
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

No commit was made for the report-only parts before this file; the Phase 2 work is pushed as one commit and deployed by GitHub Pages (`.github/workflows/pages.yml`), live at https://mansyar.github.io/dino-builder-orc/ .

## Not done yet / next

- **Phase 3** — Dino Book / album (portraits, stats, badges), richer HUD polish, the remaining picker buttons on the phone (thumbs) review
- **Phase 4** — habitat (first-person walk, lake, photos, saves)
- **Phase 5** — creatures (9 AI dinos), Play pack (ball, stars, feeding), creature sounds
- **Phase 6** — verification, phone checklist on the ASUS ROG Phone 3 (still deferred by the user), final report
- The phone list from the Phase 0 report still applies; the moto g55 5G (Android 15 / PowerVR) cannot get a WebGPU adapter in Chrome without an Android 16 or later OTA.
