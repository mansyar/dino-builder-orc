# Dino Builder — ORC BLOOD rewrite

Working project for evaluating and (if the spike passes) rewriting [mansyar/dino-builder](https://github.com/mansyar/dino-builder) (Clay Engine 0.5.10, TypeScript) as an [ORC BLOOD](https://github.com/TheOrcDev/orc-blood) 0.7.0 game, distributed as a browser game / PWA.

Status: **phase 0 spike done; phase 1 (asset pipeline + playroom pick screen) done on the ORC BLOOD recommended art pipeline (`orc make` only — no Clay assets remain): 66 models, 742,344 tris, measure 0 problems 0 hints, `orc check` pass, publish 18.5 MB (startup 3.46 MB), PWA build `0cf6955d4e00`, smoke 19/19 — see [docs/phase1-report.md](docs/phase1-report.md) and [docs/spike-report.md](docs/spike-report.md). The dino sculpt got a full polish pass (new bodies, legs, tails, heads, surfacing) and the pick screen a closer hero camera — screenshots `docs/p2-pick.png`, `docs/p2-trex.png`, `docs/p2-brachio.png`, `docs/p2-mega.png`, `docs/p2-para.png`, part sheets `docs/p2-models-*.png`. Phone test on the moto g55 5G (Android 15, PowerVR) FAILED (no WebGPU adapter; Chrome needs Android 16+ for PowerVR); the ASUS ROG Phone 3 (Adreno 650, Android 12) returns a WebGPU adapter, its in-game checklist is still to be run.**

**Live test build (phone test this): https://mansyar.github.io/dino-builder-orc/** — repo [mansyar/dino-builder-orc](https://github.com/mansyar/dino-builder-orc), deployed from `main` by [.github/workflows/pages.yml](.github/workflows/pages.yml).

## Layout

- `docs/feasibility-analysis.md` — full feasibility analysis: source inventory, GLB compatibility, subsystem mapping, visual/performance gaps, effort estimate, recommendation, PWA addendum.
- `docs/spike-report.md` — Phase 0 report: versions, GLB findings, numbers, PWA, phone test checklist, GO recommendation.
- `docs/kickoff-prompt.md` — copy-paste prompt used to start the Phase 0 thread.
- `docs/shot-*.png`, `docs/evidence/` — `orc see` screenshots and command JSON evidence.
- `engine/orc-blood/` — ORC BLOOD 0.7.0 clone at `c400a9460791` (pinned; not edited).
- `game/` — the ORC BLOOD game: `game/game/game.blood` (playroom pick screen), `game/models/` (ORC `orc make` Blood formulas: shared `dino_sculpt.blood`, generated `dino_specs.blood` + 63 part wrappers, `screw.blood`, `screwdriver.blood`, `wrench.blood`), `game/assets/*.glb` (66 made models), `game/game/rig_data.blood`, `game/plays/`.
- `publish/` — PWA-wrapped published build (`orc publish --out ../publish` then `node tools/pwa/pwa.mjs`).
- `tools/` — `assets/dino-spec.mjs`, `assets/write-models.mjs`, `assets/make-all.mjs`, `assets/contact-sheet.mjs` (ORC-native model pipeline); `pwa/pwa.mjs` post-publish wrapper, `pwa/smoke.mjs` local smoke test, `pwa/serve.mjs`, `compare-sheets.mjs`, fallback `orc-normalize-glb.mjs`, `strip-emissive-strength.mjs`; see `tools/README.md`.
- `.github/workflows/pages.yml` — build + publish + PWA + smoke, deploy to GitHub Pages (not run or pushed yet).

## Reference checkouts (read-only sources)

- Original Clay game: `D:/Projects/dino-builder` (commit `556eea1`, same as GitHub `mansyar/dino-builder`). **Do not modify.**
- ORC BLOOD engine: `https://github.com/TheOrcDev/orc-blood` at `c400a94` (v0.7.0, 2026-12-31), previously cloned for study in this session's scratch folder.
