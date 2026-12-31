# tools/

Zero-dependency Node scripts around ORC BLOOD. Run them with `node tools/...` from the workspace root.

| script | what it does |
|---|---|
| `strip-emissive-strength.mjs IN.glb OUT.glb [--json]` | Bakes `KHR_materials_emissive_strength` into `emissiveFactor` (clamped to 0..1) and removes the extension from materials and `extensionsUsed/Required`. BIN/rest chunks copied byte for byte. Idempotent. Fallback for foreign GLBs (Phase 0 spike); the game now uses only `orc make` models. |
| `orc-normalize-glb.mjs IN.glb OUT.glb [--yaw DEG] [--no-strip] [--json]` | ORC BLOOD standard upgrade of a foreign GLB: strips the extension as above **and** bakes a rotation about +Y onto every scene root node (quaternion on the root; refuses nodes with `matrix`), so a Clay model whose head is at +X faces ORC's ahead (-Z) with `--yaw 90`. Reports unsupported extensions and a JSON summary with sizes, sha256, tris, materials. Fallback only (Phase 0 spike); the game now uses only `orc make` models. |
| `assets/dino-spec.mjs` | Data of the nine Dino Builder toy dinos for the ORC-native art: names, homes, proportions, feature kinds (head/tail/legs/plates), the Clay toy palette (blue body, cream belly, teal limbs, pink collars, lime/red accents) and `rigOf()` — part pivots and screw seats/axes/tools. |
| `assets/write-models.mjs [--json]` | Reads `dino-spec.mjs` and generates `game/models/dino_specs.blood` (one `lk_<id>() -> Look` per dino), the 63 part wrappers `game/models/<id>_<part>.blood`, `game/game/rig_data.blood` (model indices, part pivots, screw seats, `add_models`, `MAY_COME_LATER`) and `game/CREDITS.md` (one line per made model). Do not run while `make-all` is compiling. |
| `assets/make-all.mjs [--draft] [--only PREFIX] [--triangles N] [--size N] [--json]` | Runs `orc make NAME` for every model in `game/models/` (skips `dino_sculpt.blood` and `dino_specs.blood`), writing `game/assets/NAME.glb` and its sheet in `game/.orc/see/`. Full builds use per-model budgets: body/head/tail 15,000 tris at 1024 pictures, legs 9,000 at 512, screw 3,000 at 256, screwdriver/wrench 6,000 at 512; `--draft` builds all at 1/3 tris and 512 pictures (or 256 with `--size`); explicit `--triangles/--size` override every model. Reports triangles, bytes, seconds and problems per model. |
| `assets/contact-sheet.mjs [--prefix PREFIX \| --names a,b,c] [--out FILE] [--cols N] [--json]` | One PNG of several `orc make` sheets from `game/.orc/see/model-<name>.png` (e.g. all seven parts of one dino), rendered in ORC's headless Chrome; used to inspect new models picture by picture. |
| `pwa/pwa.mjs [--publish DIR] [--icon FILE] [--engine DIR] [--skip-icons] [--json]` | Post-publish PWA wrapper. Writes `manifest.webmanifest`, `icons/` (192/512 any + maskable + apple-touch-icon 180, rendered from `pwa/icon-source.png` in ORC's headless Chrome), `sw.js` (build-hash cache name, app-shell precache, stale-while-revalidate `assets/`, network-first navigation with cached `index.html` fallback, skipWaiting + clients.claim, old-cache cleanup) and injects manifest/theme/apple-touch-icon/fullscreen-on-first-tap (installed app only)/SW registration into `publish/index.html`. Manifest `display` is `fullscreen` (`display_override: ["fullscreen","standalone"]`) so the installed app hides the phone's status and navigation bars. Idempotent: strips its `<!-- pwa:start -->`…`<!-- pwa:end -->` block first, so the build hash is the same on every run until ORC publishes something new. Run after **every** `orc publish` (not `--one-file`). Also copies `pwa/gpu-check.html` to `publish/gpu-check.html` (phone graphics diagnostic page: WebGPU API/adapter info, phone model, WebGL renderer). |
| `pwa/smoke.mjs [--publish DIR] [--engine DIR] [--shot FILE] [--json]` | Serves `publish/` on a random localhost port (plain http), opens it in ORC's headless Chrome and checks: canvas draws, manifest links/tags, manifest parses with the right fields and icons, SW registers/activates/controls the page, build cache with the shell files exists, offline reload is served from cache and draws, no page errors. Exit 0 only when all pass. |
| `pwa/serve.mjs [--publish DIR] [--port 8080] [--host 127.0.0.1]` | Plain static server with correct MIME types, for local checks and for phone testing over USB with `adb reverse tcp:8080 tcp:8080` then `http://localhost:8080` on the phone. |
| `compare-sheets.mjs [--left FILE] [--right FILE] [--out FILE] [--engine DIR] [--json]` | Side-by-side comparison picture (`docs/shot-12-compare-sheets.png`) of two `orc model` sheets: default left = `shot-07-trex-orc-upgraded-sheet.png` (Clay `trex.glb`, baked yaw +90), right = `shot-09-orc-trex-sheet.png` (`orc make` rebuild). Renders a 4-view grid (front, side, back, three-quarter) in ORC's headless Chrome with the sheets embedded as data URLs. |

Note: every model of the game is made the ORC-recommended way: `orc make NAME` from `game/models/NAME.blood` (`engine/orc-blood/docs/models.md`). The sculpting library is `game/models/dino_sculpt.blood`; `screw.blood`, `screwdriver.blood` and `wrench.blood` are written by hand. Sounds are kit recipes in `game/game/game.blood`; the playroom is kit shapes there too.

Art loop (from the workspace root):

```sh
node tools/assets/write-models.mjs        # after editing dino-spec.mjs
node tools/assets/make-all.mjs --draft --only trex   # quick look at sheets in game/.orc/see/
node tools/assets/make-all.mjs            # full builds, writes game/assets/*.glb
```

`out/` holds script outputs (generated, ignored). `pwa/icon-source.png` is a copy of the original Clay game's
`assets/icon.png` (1024×1024 RGBA; the read-only old checkout is never modified).

Typical local publish loop (from `game/`):

```sh
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
node tools/pwa/pwa.mjs --json            # from the workspace root
node tools/pwa/smoke.mjs --json
```
