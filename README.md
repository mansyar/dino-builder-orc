# Dino Builder — ORC BLOOD rewrite

Working project for evaluating and (if the spike passes) rewriting [mansyar/dino-builder](https://github.com/mansyar/dino-builder) (Clay Engine 0.5.10, TypeScript) as an [ORC BLOOD](https://github.com/TheOrcDev/orc-blood) 0.7.0 game, distributed as a browser game / PWA.

Status: **phase 0 spike done; phase 1 (asset pipeline + playroom pick screen) done on the hybrid art pipeline (user's Option B); phase 2 (build table: drag parts, screw tightening with tools, turntable, celebrate + sticker, take apart, saves) done; phase 3 (Dino Book / album) done; phase 4 (Dino Valley habitat: terrain + lake, scenery, first-person walk/run/jump, swim/dive, photo camera with flash, on-screen pad + JUMP/DIVE/HOME/CAMERA, EXPLORE! entry) done. `orc check` PASS, 0 hints (rules, engine, types, build, sounds, picture, scenes, 5 unit tests, 16 plays); publish 7.78 MB (startup 2.18 MB), PWA build `015fc4acea52`, smoke 19/19 — see [docs/phase4-report.md](docs/phase4-report.md), [docs/phase3-report.md](docs/phase3-report.md), [docs/phase2-report.md](docs/phase2-report.md), [docs/phase1-report.md](docs/phase1-report.md) and [docs/spike-report.md](docs/spike-report.md). Screenshots `docs/p6-hab_spawn.png`, `docs/p6-hab_lake.png`, `docs/p6-hab_forest.png`, `docs/p6-hab_arch.png`, `docs/p6-hab_swim.png`, `docs/p6-hab_under.png`, `docs/p6-built.png`; album shots `docs/p5-*.png`; build-table shots `docs/p4-*.png`. Phone test on the moto g55 5G (Android 15, PowerVR) FAILED (no WebGPU adapter; Chrome needs Android 16+ for PowerVR); the ASUS ROG Phone 3 (Adreno 650, Android 12) returns a WebGPU adapter, its in-game checklist is still to be run (deferred by the user).**

**Live test build (phone test this): https://mansyar.github.io/dino-builder-orc/** — repo [mansyar/dino-builder-orc](https://github.com/mansyar/dino-builder-orc), deployed from `main` by [.github/workflows/pages.yml](.github/workflows/pages.yml).

## Layout

- `docs/feasibility-analysis.md` — full feasibility analysis: source inventory, GLB compatibility, subsystem mapping, visual/performance gaps, effort estimate, recommendation, PWA addendum.
- `docs/spike-report.md` — Phase 0 report: versions, GLB findings, numbers, PWA, phone test checklist, GO recommendation.
- `docs/kickoff-prompt.md` — copy-paste prompt used to start the Phase 0 thread.
- `docs/shot-*.png`, `docs/evidence/` — `orc see` screenshots and command JSON evidence.
- `engine/orc-blood/` — ORC BLOOD 0.7.0 clone at `c400a9460791` (pinned; not edited).
- `game/` — the ORC BLOOD game: `game/game/game.blood` (state, pick screen, celebrate/idle poses, HUD, room, sound recipes, save/load), `game/game/build.blood` (build table: drag/drop, screws, tools, turntable, FX, table HUD), `game/game/album.blood` (Dino Book pages, badges, polaroids, progress save) + `album_tests.blood`, `game/game/hab_ground.blood` (valley ground/lake/paths/places + deterministic scenery layout + colliders), `game/game/hab_world.blood` (valley drawn as 4 own meshes: terrain, soft plants, hard props, butterfly wings; clouds + butterflies), `game/game/habitat.blood` (first-person walk/run/jump/swim/dive, photo camera, pad + HUD, named scenes) + `hab_tests.blood`, `game/models/` (`orc make` formulas: `screw.blood`, `screwdriver.blood`, `wrench.blood`), `game/assets/` (63 Clay-derived dino part GLBs under `dinos/<id>/`, 3 made props, 32 Dino Book PNGs under `art/`), `game/game/rig_data.blood` (generated), `game/plays/` (16 plays).
- `publish/` — PWA-wrapped published build (`orc publish --out ../publish` then `node tools/pwa/pwa.mjs`).
- `tools/` — `assets/clay-dinos.mjs` (Clay dino GLBs → ORC part GLBs + rig data + CREDITS), `assets/make-all.mjs` (`orc make` props), `assets/dino-art.mjs` + `assets/album-icons.mjs` + `assets/render-album-art.mjs` (Dino Book SVG art → PNG); `play-coords.mjs` (pointer coordinates for plays); `pwa/pwa.mjs` post-publish wrapper, `pwa/smoke.mjs` local smoke test, `pwa/serve.mjs`, `compare-sheets.mjs`, `orc-normalize-glb.mjs`, `strip-emissive-strength.mjs`; see `tools/README.md`.
- `.github/workflows/pages.yml` — build + publish + PWA + smoke, deploy to GitHub Pages (live build above).

## Reference checkouts (read-only sources)

- Original Clay game: `D:/Projects/dino-builder` (commit `556eea1`, same as GitHub `mansyar/dino-builder`). **Do not modify.**
- ORC BLOOD engine: `https://github.com/TheOrcDev/orc-blood` at `c400a94` (v0.7.0, 2026-12-31), previously cloned for study in this session's scratch folder.
