# Workspace reorganization to the ORC BLOOD example layout

Date: 2027-01-01. Done right after the 0.7.0 -> 0.12.0 engine upgrade (`docs/engine-upgrade.md`).

## Why

The engine's `AGENTS.md` template ("Folder layout") and its example games (`starters/arena` = Sun Court, `starters/space` = Slipstream) put the game at the **root of its folder**:

```
workspace.blood  game/  engine/  models/  assets/  plays/  CREDITS.md  AGENTS.md  CLAUDE.md  GEMINI.md  .gitattributes  package.lock
```

The README's setup also clones the engine repository *beside* the game (`../orc-blood`), because `engine/` inside the game is the vendored engine the game is pinned to (`engine/sums.json`), not the tool you run. Until now our repo root was a wrapper (`game/` held the ORC project, and `engine/orc-blood/` nested inside that), one level deeper than the example.

## What moved

| Before | After |
|---|---|
| `game/game/*.blood` | `game/*.blood` (the game code folder, as in the example) |
| `game/assets/` | `assets/` |
| `game/models/` | `models/` |
| `game/plays/` | `plays/` |
| `game/workspace.blood`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `CREDITS.md`, `package.lock`, `.gitattributes` | repo root |
| `game/engine/` (vendored 0.12.0) | `engine/` (tracked, byte-checked by `engine/sums.json`) |
| `game/.orc/` | `.orc/` (ignored) |
| `engine/orc-blood/` (CLI clone) | `D:\Projects\orc-blood\` (beside the project) |

Kept at the root as project extras that do not clash with the ORC layout: `docs/`, `tools/` (PWA wrapper, asset builders, play-coords), `publish/` (ignored output), `.github/workflows/pages.yml`, `README.md`, `tools/README.md`.

The `orc` command is now, from the repo root:

```sh
node ../orc-blood/cli/orc.mjs check --json
node ../orc-blood/cli/orc.mjs see
node ../orc-blood/cli/orc.mjs publish --json
```

The vendored `engine/` is 0.12.0 and is never edited by hand. A newer engine is brought the ORC way: `git -C ../orc-blood pull` then `node ../orc-blood/cli/orc.mjs upgrade --yes` here.

## Files updated to the new layout

- `.gitignore` - no longer ignores `engine/` (the vendored engine is tracked); ignores `publish/`, `.orc/`, `.blood/`, `publish.html`, `tools/out/`, `node_modules/`, `*.log`. `game/.gitignore` folded into it.
- `tools/assets/clay-dinos.mjs` - writes `assets/dinos/...`, `game/rig_data.blood`, `CREDITS.md`; measures with `../orc-blood/cli/orc.mjs model --measure` run from the repo root; credits text now names `models/*.blood` and `game/game.blood`. `game/CREDITS.md` regenerated at the root.
- `tools/assets/make-all.mjs` - reads `models/*.blood`, writes `assets/*.glb`, runs `../orc-blood/cli/orc.mjs make` with cwd = repo root.
- `tools/pwa/pwa.mjs`, `tools/pwa/smoke.mjs`, `tools/compare-sheets.mjs`, `tools/assets/contact-sheet.mjs`, `tools/assets/render-album-art.mjs`, `tools/assets/render-ui-art.mjs` - default engine `../orc-blood`, art output `assets/art/`, sheets `.orc/see/`, publish `publish/`.
- `tools/play-coords.mjs` - reads `game/rig_data.blood`.
- `.github/workflows/pages.yml` - checks out `TheOrcDev/orc-blood` at `2d86ae292deafc0991ae6732c1bdc34f3b495525` (v0.12.0) into `orc-blood/` inside the runner checkout (GitHub's checkout action refuses paths outside the workspace, so `../orc-blood` is only the local layout), runs every `orc` step from the repo root (`publish` writes `publish/` by default), then PWA wrapper, smoke test and Pages upload.
- First CI run after the move failed at the engine checkout (`Repository path ... is not under ...`); fixed by checking the engine out as `orc-blood/` in the runner only (untracked, never committed). Live site after the fix: index 27,015 B, service-worker cache `dino-builder-6af93eaa8334`.

## Verification after the move (all from the repo root, ORC BLOOD 0.12.0)

| Check | Result |
|---|---|
| `orc check --json` | PASS, exit 0, 0 problems, 0 hints, 30 checks (6 unit tests, 23 plays) |
| `orc see --out docs/q5-pick.png` | PASS, 77 draws / 361,713 tris |
| `node tools/assets/clay-dinos.mjs --json` | ok, 83 models, eager 19, later 64 |
| `node tools/assets/make-all.mjs --only screw --json` | ok, 3,000 tris |
| `orc publish --json` | PASS, total 10,854,803 B, startup 3,376,267 B, firstVisit 7,373,763 B |
| `node tools/pwa/pwa.mjs --json` | PASS, build `9f0da9a7ae38`, shell 32 files / 2,302,971 B, assets 127 files / 9,485,196 B |
| `node tools/pwa/smoke.mjs --json` | PASS 21/21 |
| `guard.mjs --built publish` | 160 built files, nothing private found (no private-words list) |

`game/web.blood`, `game/package.blood` and everything in `engine/` stayed as `orc upgrade` wrote them.
