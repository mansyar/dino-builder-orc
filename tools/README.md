# tools/

Zero-dependency Node scripts around ORC BLOOD. Run them with `node tools/...` from the workspace root.

| script | what it does |
|---|---|
| `strip-emissive-strength.mjs IN.glb OUT.glb [--json]` | Bakes `KHR_materials_emissive_strength` into `emissiveFactor` (clamped to 0..1) and removes the extension from materials and `extensionsUsed/Required`. BIN/rest chunks copied byte for byte. Idempotent. Used for `game/assets/models/nature.glb`. |
| `orc-normalize-glb.mjs IN.glb OUT.glb [--yaw DEG] [--no-strip] [--json]` | ORC BLOOD standard upgrade: strips the extension as above **and** bakes a rotation about +Y onto every scene root node (quaternion on the root; refuses nodes with `matrix`), so a Clay model whose head is at +X faces ORC's ahead (-Z) with `--yaw 90`. Reports unsupported extensions and a JSON summary with sizes, sha256, tris, materials. Used for `game/assets/models/trex.glb` (`--yaw 90`, sha256 in `4215c3b2…`, out `85d277d5…`). |
| `assets/build-assets.mjs [--src DIR] [--out DIR] [--data FILE] [--textures DIR] [--json]` | Phase 1 asset pipeline: splits the 9 Clay dino GLBs into 7 part + 7 screw GLBs each (front to -Z via a +90 deg root yaw, emissive strength baked, unused nodes dropped), splits tools and the 32 nature prototypes, embeds the rasterized stage textures into `rooms/playroom.glb`, and writes `game/game/rig_data.blood` (model indices, part slots, screw seats/axes/tools, `add_models`, `MAY_COME_LATER`) plus `game/models.json` (sha256, bytes, triangles per model). 161 models, 684,440 triangles. |
| `assets/rasterize-textures.mjs [--src DIR] [--out DIR] [--engine DIR] [--json]` | Draws the 6 Clay SVG textures (playmat, wood, wallpaper, poster, poster_rainbow, toolpad) to PNG in ORC's headless Chrome into `game/art/textures/` (sources for build-assets; not published loose). |
| `assets/render-audio.mjs [--out DIR] [--json]` | Ports the Clay synths (`src/game/audio.ts`, `src/habitat/habAudio.ts`) to Node and writes 16-bit mono 44.1 kHz WAVs: 9 sfx, 7 habitat clips, 9 dino calls, wind and underwater loops into `game/assets/audio/`. |
| `pwa/pwa.mjs [--publish DIR] [--icon FILE] [--engine DIR] [--skip-icons] [--json]` | Post-publish PWA wrapper. Writes `manifest.webmanifest`, `icons/` (192/512 any + maskable + apple-touch-icon 180, rendered from `pwa/icon-source.png` in ORC's headless Chrome), `sw.js` (build-hash cache name, app-shell precache, stale-while-revalidate `assets/`, network-first navigation with cached `index.html` fallback, skipWaiting + clients.claim, old-cache cleanup) and injects manifest/theme/apple-touch-icon/fullscreen-on-first-tap (installed app only)/SW registration into `publish/index.html`. Manifest `display` is `fullscreen` (`display_override: ["fullscreen","standalone"]`) so the installed app hides the phone's status and navigation bars. Idempotent: strips its `<!-- pwa:start -->`…`<!-- pwa:end -->` block first, so the build hash is the same on every run until ORC publishes something new. Run after **every** `orc publish` (not `--one-file`). Also copies `pwa/gpu-check.html` to `publish/gpu-check.html` (phone graphics diagnostic page: WebGPU API/adapter info, phone model, WebGL renderer). |
| `pwa/smoke.mjs [--publish DIR] [--engine DIR] [--shot FILE] [--json]` | Serves `publish/` on a random localhost port (plain http), opens it in ORC's headless Chrome and checks: canvas draws, manifest links/tags, manifest parses with the right fields and icons, SW registers/activates/controls the page, build cache with the shell files exists, offline reload is served from cache and draws, no page errors. Exit 0 only when all pass. |
| `pwa/serve.mjs [--publish DIR] [--port 8080] [--host 127.0.0.1]` | Plain static server with correct MIME types, for local checks and for phone testing over USB with `adb reverse tcp:8080 tcp:8080` then `http://localhost:8080` on the phone. |
| `compare-sheets.mjs [--left FILE] [--right FILE] [--out FILE] [--engine DIR] [--json]` | Side-by-side comparison picture (`docs/shot-12-compare-sheets.png`) of two `orc model` sheets: default left = `shot-07-trex-orc-upgraded-sheet.png` (Clay `trex.glb`, baked yaw +90), right = `shot-09-orc-trex-sheet.png` (`orc make` rebuild). Renders a 4-view grid (front, side, back, three-quarter) in ORC's headless Chrome with the sheets embedded as data URLs. |

Note: the ORC-recommended way to make a model is `orc make NAME` from `game/models/NAME.blood` (see `game/models/orc_trex.blood`; `engine/orc-blood/docs/models.md`). The `strip-*` and `orc-normalize-glb.mjs` scripts above are the fallback for reusing Clay GLBs as-is.

`out/` holds script outputs (generated, ignored). `pwa/icon-source.png` is a copy of the original Clay game's
`assets/icon.png` (1024×1024 RGBA; the read-only old checkout is never modified).

Typical local publish loop (from `game/`):

```sh
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
node tools/pwa/pwa.mjs --json            # from the workspace root
node tools/pwa/smoke.mjs --json
```
