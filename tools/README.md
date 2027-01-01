# tools/

Zero-dependency Node scripts around ORC BLOOD. Run them with `node tools/...` from the workspace root.

| script | what it does |
|---|---|
| `strip-emissive-strength.mjs IN.glb OUT.glb [--json]` | Bakes `KHR_materials_emissive_strength` into `emissiveFactor` (clamped to 0..1) and removes the extension from materials and `extensionsUsed/Required`. BIN/rest chunks copied byte for byte. Idempotent. Fallback for foreign GLBs (Phase 0 spike); `clay-dinos.mjs` does the same inline for the dinos. |
| `orc-normalize-glb.mjs IN.glb OUT.glb [--yaw DEG] [--no-strip] [--json]` | ORC BLOOD standard upgrade of a foreign GLB: strips the extension as above **and** bakes a rotation about +Y onto every scene root node (quaternion on the root; refuses nodes with `matrix`), so a Clay model whose head is at +X faces ORC's ahead (-Z) with `--yaw 90`. Reports unsupported extensions and a JSON summary with sizes, sha256, tris, materials. Fallback only (Phase 0 spike); `clay-dinos.mjs` does the same inline for the dinos. |
| `assets/clay-dinos.mjs [--src DIR] [--out DIR] [--data FILE] [--json]` | Hybrid dino generator. Reads the Clay-authored GLBs from the read-only Dino Builder repo (default `D:/Projects/dino-builder/assets/models`), splits eight dinos (trike, brachio, steg, ptero, sarc, mega, anky, para) into their 7 part GLBs under `assets/dinos/<id>/<part>.glb` (screw subtree removed, +90 deg yaw baked on the root so front is -Z, `KHR_materials_emissive_strength` baked into `emissiveFactor`). The T-Rex is **not** extracted: its 7 ORC-native parts (`assets/trex_*.glb`, made by `orc make` from `models/trex_*.blood`) are referenced as models (pivots and screw seats are still read from Clay `trex.glb` node transforms, so `game/rig_data.blood` keeps the same part slots and `ScrewDef` seats/axes/tilts/quats/tools for the game code). Writes `game/rig_data.blood` (model indices: trike 7 parts, the 12 eager `orc make` props (screw, screwdriver, wrench, playroom mat/plant/cup/pencil/wall/table/poster_a/poster_b/bunting) = 19 eager models, then the 3 later playroom props (blocks, block_low, toolpad), the 5 later valley hero props (`nature_arch/signpost/dock/log/rock`), the other 8 dinos including the ORC-made T-Rex in `MAY_COME_LATER` (64 later models) and `MODEL_MAT/PLANT/CUP/PENCIL/WALL/TABLE/POSTER_A/POSTER_B/BUNTING/BLOCKS/BLOCK_LOW/TOOLPAD/N_ARCH/N_SIGN/N_DOCK/N_LOG/N_ROCK`, part pivots) and regenerates `CREDITS.md`. Source files are never modified. |
| `assets/make-all.mjs [--draft] [--only PREFIX] [--triangles N] [--size N] [--json]` | Runs `orc make NAME` for every `models/*.blood` (27 models: 20 props - `screw`, `screwdriver`, `wrench`; playroom `mat`, `plant`, `cup`, `pencil`, `wall`, `table`, `poster_a`, `poster_b`, `bunting`, `blocks`, `block_low`, `toolpad`; valley `nature_arch`, `nature_signpost`, `nature_dock`, `nature_log`, `nature_rock` - plus the 7 T-Rex parts `trex_body`, `trex_head`, `trex_tail`, `trex_leg_fl`, `trex_leg_fr`, `trex_leg_bl`, `trex_leg_br`; the shared `trex_kit.blood` is skipped), writing `assets/NAME.glb` and its sheet in `.orc/see/`. Budgets: T-Rex body/head/tail 15,000 tris at 1024 pictures, T-Rex legs/arms 9,000 at 512; screw 3,000 at 256; screwdriver/wrench 6,000 at 512; playroom_mat 6,000 at 1024, wall 10,000 at 1024, table 12,000 at 1024; plant 4,000, cup 3,000, pencil 2,500, poster_a 2,500, poster_b 2,500, bunting 2,000, blocks 3,500, block_low 1,500, toolpad 3,000; nature_arch 2,600, nature_signpost 2,000, nature_dock 1,800, nature_log 1,800, nature_rock 1,000 (the rest at 512); `--draft` builds at 1/3 tris and 512 pictures; explicit `--triangles/--size` override. Reports triangles, seconds and problems per model. |
| `assets/contact-sheet.mjs --names a,b,c --out FILE [--cols N] [--engine DIR]` | Puts several `orc make` sheets (`.orc/see/model-<name>.png`) in one picture for viewing, e.g. `docs/q3-hero-props.png`. |
| `assets/dino-art.mjs`, `assets/album-icons.mjs` | Dino Book 2D art as data: the 9 Clay portrait SVGs (132×96) and the 23 UI icons + 7 badge labels, copied from the read-only Clay checkout (`src/ui/dinoArt.ts`, `src/ui/album.ts`). |
| `assets/render-album-art.mjs [--out DIR] [--engine DIR] [--json]` | Rasterizes that SVG art with ORC's headless Chrome to transparent PNGs under `assets/art/` (`album_<id>.png` 528×384; `ico_*.png`, `badge_*.png` 128×128): 32 files, 224 KB. Needed because `kit.Words.image` reads PNG/JPEG/WebP from `assets/` only. |
| `assets/render-ui-art.mjs [--out DIR] [--engine DIR] [--json]` | Paints the 8 glossy button plates (`plate_white/pink/green/yellow/orange/rose/blue/grey.png`, 192×96, ~2.6 KB each, `assets/art/ui/`) with ORC's headless Chrome. `button()` / `button_g()` (build.blood) and `button_mid_g()` (ui.blood) draw the plate for wide buttons and keep plain boxes for square ones. |
| `pwa/pwa.mjs [--publish DIR] [--icon FILE] [--engine DIR] [--skip-icons] [--json]` | Post-publish PWA wrapper. Writes `manifest.webmanifest`, `icons/` (192/512 any + maskable + apple-touch-icon 180, rendered from `pwa/icon-source.png` in ORC's headless Chrome), `sw.js` (build-hash cache name, app-shell precache, stale-while-revalidate `assets/`, network-first navigation with cached `index.html` fallback, skipWaiting + clients.claim, old-cache cleanup) and injects manifest/theme/apple-touch-icon/fullscreen-on-first-tap (installed app only)/SW registration into `publish/index.html`. Manifest `display` is `fullscreen` (`display_override: ["fullscreen","standalone"]`) so the installed app hides the phone's status and navigation bars. Idempotent: strips its `<!-- pwa:start -->`…`<!-- pwa:end -->` block first, so the build hash is the same on every run until ORC publishes something new. Run after **every** `orc publish` (not `--one-file`). Also copies `pwa/gpu-check.html` to `publish/gpu-check.html` (phone graphics diagnostic page: WebGPU API/adapter info, phone model, WebGL renderer). |
| `pwa/smoke.mjs [--publish DIR] [--engine DIR] [--shot FILE] [--json]` | Serves `publish/` on a random localhost port (plain http), opens it in ORC's headless Chrome and checks: canvas draws, manifest links/tags, manifest parses with the right fields and icons, SW registers/activates/controls the page, build cache with the shell files exists, offline reload is served from cache and draws, no page errors. Exit 0 only when all pass. |
| `pwa/serve.mjs [--publish DIR] [--port 8080] [--host 127.0.0.1]` | Plain static server with correct MIME types, for local checks and for phone testing over USB with `adb reverse tcp:8080 tcp:8080` then `http://localhost:8080` on the phone. |
| `compare-sheets.mjs [--left FILE] [--right FILE] [--out FILE] [--engine DIR] [--json]` | Side-by-side comparison picture (`docs/shot-12-compare-sheets.png`) of two `orc model` sheets: default left = `shot-07-trex-orc-upgraded-sheet.png` (Clay `trex.glb`, baked yaw +90), right = `shot-09-orc-trex-sheet.png` (`orc make` rebuild). Renders a 4-view grid (front, side, back, three-quarter) in ORC's headless Chrome with the sheets embedded as data URLs. |
| `play-coords.mjs [dinoIndex]` | Prints `.even()` pointer coordinates for writing `.play` files by hand: tray press points (BUILD camera), slot drop pointers at the 1.08 m hover plane, and facing screw heads for both turntable yaws (CLOSE camera). Mirrors the maths in `game/build.blood`; uses `game/rig_data.blood`. |

Note (hybrid art, user's Option B, plus the ORC-native T-Rex resculpt): eight dinos are the Clay-authored GLBs converted
to the ORC standard by `assets/clay-dinos.mjs`; the **T-Rex is resculpted ORC-natively with `orc make`** from
`models/trex_kit.blood` and the seven `models/trex_*.blood` wrappers (body, head, tail, two arms, two legs) in its own
"designer vinyl toy" style with coral leaf plates, pink bead cuffs, big glossy eyes and sculpted screw washer rings;
the screw, screwdriver, wrench, the playroom's 12 props (mat, topiary, crayon cup, pencil,
wall, table, two posters, bunting, toy blocks, low block, tool pad) and the valley's 5 hero props (stone arch,
signpost, dock, fallen log, boulder) are made the ORC-recommended way with `orc make` from `models/*.blood`
(`../orc-blood/docs/models.md`); eager props = 12 (all but blocks/block_low/toolpad and the 5 `nature_*` ones,
which load when the valley opens). Most of the valley (terrain, trees, grass, flowers, reeds, clouds) is still drawn
from painted own meshes in `game/hab_world.blood`; those thin out by quality level (`soft_keep`: low keeps about
a third of the grass and half the flowers, fewer far trees, no butterflies; medium keeps ~78% grass and ~82% flowers
and 6 butterflies; high keeps all).
Sounds are kit recipes in `game/game.blood`; the music is four kit tones played on `kit.tempo`; only the floor
and the room beyond the wall stay kit shapes. The UI font is Fredoka (OFL-1.1) in `assets/fonts/` (fetched
from Google Fonts, `Fredoka[wdth,wght].ttf` saved as `Fredoka.ttf`, with `OFL.txt`); credited in `CREDITS.md`.

Art loops (from the workspace root):

```sh
node tools/assets/clay-dinos.mjs --json   # after changing dino conversion or rig data
node tools/assets/make-all.mjs --json     # rebuild the 27 orc make models (~5-6 min; --only trex_ for the T-Rex, ~2 min)
```

T-Rex resculpt loop: edit `models/trex_kit.blood` (shared SDF/paint library) -> `node tools/assets/make-all.mjs --draft --only trex_` -> view `.orc/see/model-trex_*.png` or `node tools/assets/contact-sheet.mjs --names trex_head,trex_body,trex_tail,trex_leg_bl,trex_leg_fl,trex_leg_br --out .orc/see/trex-parts.png --cols 3` -> full build `node tools/assets/make-all.mjs --only trex_` -> `node tools/assets/clay-dinos.mjs` -> `node ../orc-blood/cli/orc.mjs check --json` and `orc see plays/trex.play`.

`out/` holds script outputs (generated, ignored). `pwa/icon-source.png` is a copy of the original Clay game's
`assets/icon.png` (1024×1024 RGBA; the read-only old checkout is never modified).

Typical local publish loop (from the repo root, which is the ORC game folder):

```sh
node ../orc-blood/cli/orc.mjs publish --json
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
```
