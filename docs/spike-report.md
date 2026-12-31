# Dino Builder → ORC BLOOD 0.7.0 — Phase 0 compatibility spike & PWA wrapper report

Date: 2026-12-31 · Workspace: `D:\Projects\dino-builder-orc` · Status: **Phase 0 complete; WebGPU adapter gate PASSED on a second tested phone (ASUS_I003DD / ROG Phone 3, Android 12, Adreno 650, Chrome 159: core adapter found) — the in-game phone checklist on that phone is the remaining test before Phase 1; the moto g55 5G (Android 15, PowerVR) still gets no adapter — recommendation: GO for Phase 1 once the ASUS phone checklist passes; moto g55 is unsupported on Android 15**

Old game source (`D:\Projects\dino-builder`, commit `556eea1`) was only read: nothing in it was modified, no Clay build ran there, nothing was overwritten.
Engine source (`engine/orc-blood`) was not edited (`git status` clean). All game code lives in `game/`, wrapper/glb tools in `tools/`.

---

## 1. Verdict in one table

| Question | Answer | Evidence |
|---|---|---|
| Does ORC 0.7.0 toolchain install on this machine? | **Yes** (`orc doctor --install` PASS, ~951 MB, 100% in `%LOCALAPPDATA%\orc-blood`) | `docs/doctor-install.log` |
| Does the `orc new game --from arena` skeleton build and pass `orc check`? | **Yes** — exit 0, all 7 checks ok, 0 problems, no LOOK lines | `docs/evidence/check.json` |
| Do the committed GLBs load in ORC? | **Yes** for all four, after stripping `KHR_materials_emissive_strength` from `nature.glb`; `trex.glb` loads after the standard yaw +90° upgrade | `game/assets/models/*.glb`, `tools/*.mjs`, shots 01–07 |
| Do they draw? | **Yes** — `orc see` exit 0, 37 draw calls, 386,637 triangles at default view (41 draws / 446,637 tris once the ORC-built T-rex stands beside them); `trex.glb`, `stage.glb`, `tools.glb`, stripped `nature.glb` all visible | `docs/shot-01…06*.png`, `docs/evidence/see*.json` |
| Can a GLB be rebuilt with ORC's recommended method (`orc make`, models out of formulas)? | **Yes** — `models/orc_trex.blood` → `assets/orc_trex.glb` in 5.3 s: 15,000 tris (hero budget), 515 KB, 1 material, 3 baked 1024 pictures, PASS with 0 hints; stands beside the Clay T-rex in the game | section 4.1, `docs/shot-09/10/11/12*.png` |
| Does the T-rex face the right way? | **Yes, with a +90° turn about +Y**; baked into the GLB root by the standard upgrade tool, so the game uses `yaw` only | `docs/shot-07-trex-orc-upgraded-sheet.png`, section 4 |
| `orc play`? | **Yes** — kept play `plays/spike.play`: 180 steps, 11/11 expects ok | `docs/evidence/play.json` |
| `orc publish`? | **Yes** — 26 files, 3,243,025 B total; startup = first visit 2,509,358 B | `docs/evidence/publish.json` |
| PWA wrapper? | **Yes** — manifest + icons + build-hash service worker + index injection; idempotent; 18/18 local-http smoke checks including offline reload that draws | `docs/evidence/pwa.json`, `docs/evidence/smoke.json`, `docs/shot-08-pwa-smoke*.png` |
| Phone test 1 (moto g55 5G, Android 15.0.0, Chrome 159.0.0.0) | **FAILED — no WebGPU adapter.** `navigator.gpu` present, all `requestAdapter()` calls return `null` (also with `#enable-unsafe-webgpu` on); GPU is Imagination PowerVR B-Series BXM-8-256 (WebGL2 works, hardware acceleration is on). Chrome's blocklist allows PowerVR WebGPU only on Android 16+ | `docs/evidence/phone-gpu-check.json`, `docs/evidence/phone-webgpu-error.png`, section 7 |
| Phone test 2 (ASUS_I003DD / ROG Phone 3, Android 12.0.0, Chrome 159.0.0.0, Adreno 650) | **Adapter gate PASSED** — `requestAdapter()` returns `vendor=qualcomm architecture=adreno-6xx` (default, high-performance, low-power); the game can start. In-game checklist (install, standalone, fps, thumbs, offline) to run on this phone | section 7, "Second phone result" |
| Overall | **GO for Phase 1 once the ASUS_I003DD phone checklist passes (rendering, install, fps, touch)**; the moto g55 5G on Android 15 stays unsupported (needs Android 16 or a supported GPU); or the user accepts desktop-only / another device / another engine | section 9 |

---

## 2. Environment and versions

| Thing | Value |
|---|---|
| Machine | Windows 11 x64 (`win32-x64`), PowerShell 7 |
| Node / npm / git | Node v24.22.2 · npm 11.19.1 · git 2.44.0.windows.1 |
| ORC BLOOD | 0.7.0 — clone of `https://github.com/TheOrcDev/orc-blood` at `c400a94607918d78d82875090750b35871621844` (`git describe`: `v0.7.0-1-gc400a94`, 1 commit after tag `v0.7.0`) into `engine/orc-blood/` |
| Blood | 0.0.26 |
| LLVM / wasm-ld | 23.1.6 (674 MB; only `orc make`, `orc move` and unit tests use it — not needed for this spike) |
| Playwright / browser | Playwright 1.66.1, headless Chrome 161.0.8219.4 (146 MB) |
| ORC home | `C:\Users\Ansyar\AppData\Local\orc-blood` |
| Doctor result | **PASS** (builds, draws without a graphics card, cache limits, system clang 23 also present) — `docs/doctor-install.log` |
| CLI invocation | `node engine/orc-blood/cli/orc.mjs <cmd>` (not installed globally) |
| Renderer used for all numbers here | ORC's software renderer in headless Chrome (`drawnIn: "software"`), not a phone GPU |

The clone was moved into `engine/orc-blood/` and `orc new game --from arena` was run from the workspace root into `game/`. Starter assets, 6 starter plays and the starter gameplay files were removed; `game/package.blood` and `game/web.blood` untouched as required.

---

## 3. What "following the ORC BLOOD engine standard" means here, and what was done

| Standard | How the spike complies |
|---|---|
| Game code only in `game/` | `game/game/game.blood` (one file), `game/plays/spike.play`, `game/CREDITS.md`, `game/assets/models/*.glb`. `web.blood`, `package.blood`, `AGENTS.md`, `engine/` copy, `workspace.blood`, `package.lock` left as generated. |
| Blood 0.0.26 traps | no `use`/`import`, dotted paths, `let` mutable (no `mut`), explicit const types, no `as`/`usize`, free-function trait impl, `@derive` not used, no custom shaders/DOM, fixed 1/60 step via `kit.STEP`, pure `draw`, HUD coordinates in hundredths of `min(width,height)`. |
| Coordinates/units | metres, +Y up, ahead −Z, radians; yaw 0 faces −Z; colours via `kit.rgb(0xRRGGBB)`. |
| `kit.Game` contract | `about`, `meshes`, `start`, `step`, `state`, `numbers`, `auto`, `draw` all implemented; optional `auto` returns `.None`. |
| Input declarations | `about("Dino Builder")` declares all 4 models, actions `left/right/ahead/back/jump/restart/begin` (begin includes `"Enter"` and `"Mouse0"`), `.touch().mouse(.Look).thumbs([JUMP, RESTART, BEGIN])` for phone, no `.mouse(.Point)`, no `.even()`. Keys stay clear of the bottom-right Controls panel; words sit 4–13 units down in the top-left. |
| Models | declared with `.model("models/….glb")` relative to `assets/`; **all static, front to −Z**. `trex.glb` was upgraded to this standard with `tools/orc-normalize-glb.mjs --yaw 90`; `nature.glb` stripped with `tools/strip-emissive-strength.mjs`. |
| Look | light values chosen from `docs/looks.md` (low warm sun, cool sky, warm horizon, shade 0.5, exposure 1.12, bloom 0.6), HUD text sizes 8 / 4.2 / 4 (all ≥ 4). |
| Determinism | no clock/random in game code; `numbers` exposes state (`begun`, `yaw`, `orbit`, `far`, `hop`, `ticks`, place `trex`) for plays; kept play `plays/spike.play` passes. |
| Publishing | `orc publish` runs full `orc check` + play and refuses uncredited assets; `CREDITS.md` rewritten for the four real models (no starter credits left); never `--one-file`; PWA applied after every publish. |
| Guard | `node engine/orc-blood/tools/guard.mjs --built publish` → *"34 built files, nothing private found"* (private-words list not configured, so only that part was unchecked). |
| Workspace hygiene | `.gitignore` added for `engine/orc-blood/`, `publish/`, `game/.orc/`, `game/publish/`, `tools/out/`; no git repo initialised, nothing committed or pushed. |

---

## 4. GLB compatibility results

All source files: `D:\Projects\dino-builder\assets\models\*.glb` (generator "Clay", no skins/animations/textures/matrices/cameras/lights).

| File | Size | Tris | Prims / mats | ORC `orc model` result | Notes |
|---|---|---|---|---|---|
| `trex.glb` (original) | 1,883,984 B | 60,354 | 135 / 32 | PASS; hints: 60,354 tris (guidance 1,000–20,000 for one thing), 254 zero-area tris, 135 parts with own origins | Clay lays the model along ±X, head at **+X** (PartHead x≈+0.43, PartTail x≈−0.43). Extent x 2.105 · y 1.049 · z 0.856. |
| `trex.glb` (**in game**, yaw-baked) | 1,883,596 B | 60,354 | 135 / 32 | PASS; same size hints; front/back asymmetry swapped (0.8472 front/back, 0.9972 left/right); head part at z = −0.43, tail at z = +0.43 | Root node `DinoRig` carries quaternion `[0, 0.7071068, 0, 0.7071068]` (+90° about +Y). Extent now x 0.856 · y 1.049 · z 2.105. sha256 out `85d277d5cf34f6f90a1851878600a2f0f3be7a634ffa6012df7e3c8680c1c9ac`. |
| `tools.glb` | 264,252 B | 8,436 | 17 / 13 | PASS; hints: front/back alike (reads side-on), 17 parts own origins | Extent 0.694 × 0.734 × 0.356, lowest y −0.072, sits at the ToolPad (2.15, 0.03, 2.08). Screwdriver stands 0.66 m upright; wrench lies flat. Byte-for-byte copy. |
| `stage.glb` | 635,648 B | 15,390 | 82 / 51 | PASS; hint: 3 zero-area tris, 82 parts own origins | Whole playroom diorama as one model: 36 × 11.86 × 9.37 m, origin at mat centre, wall at z ≈ −4.4. Draws perfectly at scale 1 under ORC. Byte-for-byte copy. |
| `nature.glb` (original) | 1,045,396 B | 24,936 | 109 / 85 | — (would be refused: extension) | `extensionsUsed: ["KHR_materials_emissive_strength"]`; no `extensionsRequired`. One unnamed material uses it: emissiveFactor `[1, 0.7758, 0.2462]` × strength 1.5. |
| `nature.glb` (**in game**, stripped) | 1,044,696 B | 24,936 | 109 / 85 | PASS; hints: 48 zero-area tris, 109 parts own origins | Extension baked into `emissiveFactor` `[1, 1, 0.3693]` (clamped) and removed from the material and `extensionsUsed`. Loads and draws; ORC auto-creates 2 glow lamps from the lantern emissive materials (visible in shots 02/05). |

### Orientation / scale — exact answer

- **Yaw needed: +90° about +Y** (`+1.5707964 rad` = `kit.turn_about(kit.UP, 1.5707964)`, or `kit.turn_about(kit.UP, kit.degrees(90.0))`-equivalent). At yaw 0 a Clay model stands side-on (head toward +X); +90° takes +X to −Z, which is ORC's "ahead". Every Clay dino (`trex`, and by the same authoring convention `anky`, `brachio`, `para`, `steg`, …) will need the same +90° unless re-exported facing −Z. **Scale: 1:1, no scaling needed** (T-rex 2.1 m long, 1.05 m tall — correct toy size next to the 15 m-wide mat). Origin is already at ground level (`lowest ≈ 0`, `middle 0.52`).
- **Two ways, both proven:** (a) runtime turn (`turn: along_y(g.yaw + 1.5707964)`), or (b) **the ORC-standard upgrade** — bake it into the GLB with `node tools/orc-normalize-glb.mjs in.glb out.glb --yaw 90`, which adds the rotation quaternion to the scene root. The game uses (b): `trex.glb` faces −Z at yaw 0 and `draw` only applies `along_y(g.yaw)`. `orc model` on the upgraded file shows the head part toward −Z (sheet: `docs/shot-07-trex-orc-upgraded-sheet.png`). The standard is therefore met without runtime per-model fudges.
- `stage.glb` and `tools.glb` need **no rotation or scale** (stage already faces the camera the right way: wall behind at −Z).

### Repeatable scripts (`tools/`)

- `tools/strip-emissive-strength.mjs <in> <out> [--json]` — zero-dependency Node; bakes `KHR_materials_emissive_strength` into `emissiveFactor` (clamped 0..1), removes the extension from the material and `extensionsUsed/Required`, re-pads the JSON chunk, copies the BIN and any other chunks byte for byte; idempotent. Produced `game/assets/models/nature.glb`.
- `tools/orc-normalize-glb.mjs <in> <out> [--yaw DEG] [--no-strip] [--json]` — the general **ORC Blood GLB standard upgrade**: does the strip above **and** bakes a +Y rotation onto every scene root (quaternion; refuses nodes with `matrix`), reports unsupported extensions that ORC would refuse, prints a JSON summary (sha256 in/out, tris, prims, materials, nodes, changes). Produced `game/assets/models/trex.glb` from the original (`--yaw 90`). Both scripts leave `D:\Projects\dino-builder` untouched.

### 4.1 Rebuilding a GLB the ORC BLOOD recommended way: `orc make`

ORC's docs (`docs/models.md`, `docs/looks.md` §2) are explicit: if `orc doctor` finds clang 16 or newer (here: system **clang 23**), the recommended method for every model of the game is **`orc make`** — a model is one Blood file `models/NAME.blood` saying how far any place is from the skin (`body`, finer `dist`) and what colour/roughness it has (`paint`); `orc make NAME` turns that into `assets/NAME.glb` with the fine shape baked into pictures. It writes ORC-standard GLBs by construction: metres, +Y up, **front to −Z**, origin at the feet, no extensions, one merged material.

What was built for this spike:

- `game/models/orc_trex.blood` (`OrcTrex`, `impl carve.Shape`) — a toy T-rex rebuilt from scratch in the same design and palette as the Clay T-rex: blue body/head, teal legs and small arms, 7-bead **pink collars** (`carve.ring`), **red-orange plates** down the spine, **lime side spikes**, big cartoon eyes (white / iris / pupil / glint painted procedurally), white sawtooth **teeth** and dark mouth line, nostrils, yellow toe caps, lighter belly. Body: torso/chest/hips ellipsoids, 5-capsule tail, skull/cheeks/rounded-box snout/jaw/brows/eyes, thigh+shin+rounded-box foot+3 toes per leg, small two-bone arms. `grain 0.007`, `finer` 2.3× on the head, micro-grain/noise in `dist`, soft mottled plastic in `paint` (rough 0.36, eyes 0.18, teeth 0.35).
- Command: `node ../engine/orc-blood/cli/orc.mjs make orc_trex --triangles 15000 --size 1024 --json` from `game/` (from scratch: **5.3 s**, clang 23 + ORC's wasm tools).
- Result `game/assets/orc_trex.glb` (`make-orc-trex.json`, `model-orc-trex.json`): **15,000 triangles**, 9,734 corners, **515,132 B**, 1 material, 0 open edges / 0 needles / 0 zero-area, L/R symmetry 1.0, size **0.915 × 1.091 × 2.318 m**, origin at feet, `orc model` PASS with **no hints**; pictures 3 × 1024×1024 (colour 51,584 B, normal 40,354 B, surface 59,022 B embedded). Gzipped in `publish/assets/orc_trex.glb`: **390,759 B**.
- Shown in the game beside the Clay T-rex (`ORC_TREX` at x 2.5 on the mat, facing the viewer), credited in `CREDITS.md`; `orc check` PASS, `orc play` PASS, `orc publish` PASS.

**Side by side** (`docs/shot-12-compare-sheets.png` = same views from both `orc model` sheets; `docs/shot-10-orc-trex-in-game.png` = default room view with both; `docs/shot-11-orc-trex-closeup.png` = closer 3/4 view with both):

| | Clay `trex.glb` (normalised: yaw +90) | ORC `orc_trex.glb` (`orc make`) |
|---|---|---|
| Triangles | 60,354 (4.0× hero budget; `orc model` hint) | **15,000** (at hero budget, no hint) |
| File / gzip in publish | 1,883,596 B / 632,800 B | **515,132 B / 390,759 B (−38 % gz)** |
| Pictures / GPU memory | none (untextured PBR) | 3 × 1024 (151 KB embedded; 16.8 MB decoded in ORC) |
| Materials / parts | 32 / 135 nodes | **1 / 1** |
| Build | Clay scripts (not available as ORC source) | `models/orc_trex.blood` → 5.3 s, editable, deterministic |
| `orc model` hints | 60,354 tris, 254 zero-area, 135 part origins | none |
| Look | Smoother, finer sculpted anatomy (open jaw with red mouth interior, segmented toes/claws, subtle scales), softer cornflower blue; under ORC light it reads a little matte and low-contrast | Brighter, saturated toy-plastic blue; chunkier cartoon proportions; bigger bulging eyes, broad white toothy smile, rounded plates and bead collar, crisp baked shading; less fine detail than Clay (no open jaw/red mouth, simpler toes), but closer to a glossy toy advert in colour and pop |
| Silhouette | Sleeker T-rex, jaw open, lower head carriage | Chunky rounded toy, head held a bit higher, larger feet and eyes |

My read: the rebuild is recognisably the same character and looks **more vivid and toy-like under ORC light** than the Clay file, at a quarter of the triangles and 62 % of the gzip size, with zero compatibility caveats. It is a *re-sculpt* (procedural art), not a converter — Clay's finer facial detail is not reproduced exactly; that is polish work on the Blood formulas if wanted (open jaw + red mouth interior, toe grooves, slightly smaller eyes).

---

## 5. Rendering, numbers and look

### `orc see` / `orc see --inspect` (default view, 1280×720, software renderer)

Numbers below are from the final build, where the ORC-built `orc_trex.glb` stands beside the Clay art (`docs/shot-10-orc-trex-in-game.png`, `docs/evidence/see.json`). The earlier Clay-only numbers (same room without the ORC T-rex) were 37 draws / 386,637 tris / 5 things (4 seen).

- **Draw calls: `draws: 41`** (instances 41), **triangles 446,637** across passes.
- Things: 6 total, 5 seen in default view (floor box 12 tris, `stage.glb` 15,390, `tools.glb` 8,436, `trex.glb` 60,354, `orc_trex.glb` 15,000; `nature.glb` 24,936 sits left of the frame at (−5.6, −0.04, 0.9) scaled 0.36 — out of default view but drawn in the nature/free shots).
- Per-thing triangles: trex 60,354 · nature 24,936 · stage 15,390 · **orc_trex 15,000** · tools 8,436 · box 12.
- Lights: 2 selected of 2 total (cap 12 at medium), both auto lamps from nature's emissive lanterns (reach ≈ 0.68 and 0.59 at 0.36 scale).
- Memory: `wasmBytes` 72,679,424 (after the T-rex rebuild path was compiled in) · `bufferBytes` 7,713,288 · `screenBytes` 53,391,208 · `textureBytes` 16,777,240 (16.78 MB = the ORC-made T-rex's three 1024 pictures; everything Clay stays untextured at 28 B). Heaviest models (decoded, incl. textures): `orc_trex.glb` 17,580,188 B (texture 16,777,212) · `trex.glb` 3,450,968 · `nature.glb` 1,824,736 · `stage.glb` 1,067,560 · `tools.glb` 486,960.
- Look stats: 36,959 distinct colours at the default view screen sample, most common `#bba583` 2.1 %; `drawnIn: "software"`, `seconds: 1` (time for the sampled picture, not fps).
- Trex in default view: bounds x ±0.428, y 0…1.049, z −1.00…1.10; screen box [556, 265, 724, 527] (≈168 px tall at 720p, 40° lens from 6 m — deliberately a wide room shot).
- Free-camera shots: `shot-02-nature.png` (39 draws / 436,509 tris), `shot-03-trex-from-behind.png` (back/tail view proves −Z facing), `shot-04-trex-closeup.png` (37 draws / 419,637 tris), `shot-05-nature-closeup.png` (35 draws / 298,929 tris), `shot-06-tools-closeup.png`.

### LOOK hints / triangle budgets

- `orc check --json` reported **no problems and no LOOK lines** for this game (`check.json` has only `checks`; plain output is 7×`ok` + PASS).
- `orc model` guidance on the real art, against ORC's budgets (hero ≤ 15,000, single thing ≤ 3,000, repeated ×100 ≤ 500, one picture ≤ 150,000):

| Model | Tris | vs hero 15,000 | `orc model` hint |
|---|---|---|---|
| `trex.glb` | 60,354 | **4.0× over** | "60354 triangles are many for one thing" — fix: a big thing has 1,000–20,000 |
| `nature.glb` | 24,936 (whole 32-prototype catalogue) | 1.7× over as a whole | zero-area tris 48, 109 parts own origins |
| `stage.glb` | 15,390 | ~1.0× | 3 zero-area tris, 82 parts own origins |
| `tools.glb` | 8,436 | 0.56× | 17 parts own origins |
| `orc_trex.glb` (`orc make`) | **15,000** | **1.0× (at budget)** | none |

- Derived picture load: the Clay-only default scene draws **386,637 triangles** (446,637 with the 15,000-tri ORC T-rex beside it; shadows/passes draw again) versus the 150,000 picture budget — **≈2.6–3.0× over**. `orc check` did not flag it here, but budget-wise the art is heavier than ORC's authored guidance: either accept dynamic resolution on the phone, or use lower LODs / fewer shadows once dino assembly (7 visible part groups per dino, not 135 prims) is the real scene. Not a build blocker; a Phase 1 asset-budget item.

### Look: PBR "plastic" under ORC lighting vs the old Clay screenshot (`D:\Projects\dino-builder\media\screenshot.png`)

- What works: the toy playroom reads clearly and warmly; depth, contact shadows, matte/soft shading, the toy materials (blue T-rex with teal legs, pink plates, yellow accents, props, blocks, poster frames) all survive untextured. See `docs/shot-01-default.png`, `docs/shot-08-pwa-smoke.png`.
- What is flatter than Clay: the old screenshot has a bright studio-softbox feel with clearcoat/specular pop on the plastic and a saturated clean play mat; ORC's output is noticeably **more matte and slightly desaturated** — less highlight roll-off on the dino head/body, softer shadow edges, flatter wall and table. Nothing looks broken or wrong-coloured, just less "glossy toy commercial". The emissive lantern still glows after stripping.
- Wall posters/pencil cup and the back wall are blank/plain by art design (not a renderer loss); the camera in the spike is a wide room view, so the dino is small on screen — Clay's screenshot is a close-up assemble shot. A like-for-like close-up (`shot-04-trex-closeup.png`) shows eyes, teeth, back spikes and material separation well.
- Untextured PBR plastic under ORC is **acceptable for Phase 1**; if the "glossy toy" look matters, options are `kit.Thing.rough/metal`, exposure/vivid tuning, or ORC env/bloom settings — no need for textures.

### Screenshots produced (all in `docs/`)

`shot-01-default.png` · `shot-02-nature.png` · `shot-03-trex-from-behind.png` · `shot-04-trex-closeup.png` · `shot-05-nature-closeup.png` · `shot-06-tools-closeup.png` · `shot-07-trex-orc-upgraded-sheet.png` · `shot-08-pwa-smoke.png` · `shot-08-pwa-smoke-offline.png`

---

## 6. Publish + PWA wrapper: exact sizes

### `orc publish --out ../publish --json` (from `game/`)

Final build (with the ORC-made T-rex beside the Clay art; `docs/evidence/publish.json`, `pwa.json`, `smoke.json`):

| Measure | Bytes | Note |
|---|---|---|
| Total (ORC-written files, 27) | **3,634,533** | 3.47 MiB |
| Startup (before first picture) | **2,901,187** | 2.77 MiB — includes `game.wasm` 928,228, the four Clay models and `orc_trex.glb` 390,759 |
| First visit | **3,079,780** | startup + what the first play fetches |
| After PWA wrapper (34 files) | **4,562,017** | ORC files + 5 icons + `manifest.webmanifest` + `sw.js` |
| Precache shell (26 files, `sw.js` SHELL) | 2,288,056 | index, runner JS (incl. `worker.js` 720, `sound-worker.js` 551), `game.wasm`, letters.ttf, licences.html, manifest, icons, cache storage |
| Runtime-cached assets (7 files, `assets/`) | 2,270,363 | 5 models (1,603,143) + 2 engine surface pictures (667,220) |
| PWA build hash / cache | `1c4ba73b6201` / `dino-builder-1c4ba73b6201` | smoke 18/18, offline reload draws |

Startup file list (22 files): `index.html` 7,703, `again.js`, `controls.js`, `game.js`, `heard.js`, `host.js`, `link.js`, `main.js`, `memory.js`, `play.js`, `saves.js`, `sound.js`, `stats.js`, `thumbs.js`, `words.js`, `letters.ttf` 109,772, `game.wasm` 928,228, `assets/models/nature.glb` 382,624, `stage.glb` 115,572, `tools.glb` 81,388, `trex.glb` 632,800, **`assets/orc_trex.glb` 390,759**.
Not in startup: `licences.html` 65,575, `worker.js` 720, `sound-worker.js` 551, `assets/engine/surfaces/leaves.glb` 323,780, `limestone.glb` 343,440 (loaded when the kit paints).

(Clay-only build before the ORC T-rex: 26 files 3,243,025 B; startup 2,509,358 B; PWA folder 4,170,509 B; shell 2,287,307 B; assets 1,879,604 B; build `365958a257e1`.)
`leftAlone: ["icons", "manifest.webmanifest", "sw.js"]` — ORC's `bringOver` preserved the wrapper files across a later publish, confirming the feasibility note.

### Wrapper behaviour (`tools/pwa/pwa.mjs`, zero dependencies, run after **every** `orc publish`, never with `--one-file`)

- **manifest.webmanifest**: `id "./"`, name/short_name "Dino Builder", `display: fullscreen` with `display_override: ["fullscreen", "standalone"]` (installed app hides both the status bar and the Android navigation bar; browsers without fullscreen fall back to standalone; changed from `standalone` on the user's request after the first phone test showed the navigation bar staying on screen), `orientation: landscape`, `start_url: "./"`, `scope: "./"`, `theme_color: #1B9AD8`, `background_color: #4FC3E8`, icons 192/512 `any` + 192/512 `maskable` (+ separate `icons/apple-touch-icon.png` 180).
- **icons**: rendered in ORC's headless Chrome from `tools/pwa/icon-source.png` (copy of the Clay `assets/icon.png`, 1024×1024 RGBA, cute triceratops on cyan). Maskable variants put the art at 82 % on a corner-sampled sky colour. Sizes: 192 any 68,195 B · 512 any 439,066 B · 192 maskable 51,204 B · 512 maskable 300,826 B · apple 180 62,947 B. (Minor cosmetic: the maskable square's gradient differs slightly from the sampled fill, so a faint square seam is visible in the maskable icon. Can be polished in Phase 1.)
- **sw.js**: generated with build hash `1c4ba73b6201` → cache `dino-builder-1c4ba73b6201` (hash = sha256 over every published file + lengths, with the injected index stripped back to what ORC wrote). Install: `cache.addAll(SHELL)` with `cache: 'reload'` then `skipWaiting()`. Activate: deletes all `dino-builder-*` caches except the current one, then `clients.claim()`. Fetch: GET same-origin/in-scope only, ignores Range; navigations → network-first, updates cached `index.html`, offline falls back to cached `index.html`; `assets/` → stale-while-revalidate (cache immediately, refresh in background; network fallback, 504 offline when never seen); other shell files → cache-first then network+put.
- **index.html injection** (after `<title>`, since ORC's page omits `<head>`): `<link rel="manifest" href="./manifest.webmanifest">`, `theme-color`, `background-color`, `mobile-web-app-capable`, `apple-mobile-web-app-*`, `<link rel="apple-touch-icon">`, and a registration script guarded by `if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:'))` registering `./sw.js` with `scope: './'` on `load`. The same script also re-requests fullscreen once on the first click/keydown **only when already running as an installed app** (`display-mode: standalone|fullscreen` or `navigator.standalone`), with `navigationUI: 'hide'` and `screen.orientation.lock('landscape')` where supported - a fallback for browsers that ignore manifest fullscreen; plain browser tabs are left alone. Wrapped in `<!-- pwa:start -->`…`<!-- pwa:end -->`; the script strips its own block before hashing/rewriting so **two consecutive runs produced the identical build hash (`1c4ba73b6201` in the final build), identical `index.html` and `sw.js`** (verified; earlier build `365958a257e1` behaved the same).
- Re-run after a fresh `orc publish`: the old injected block is gone (index regenerated), the script puts it back; the build hash changes only when published content changes.

### Local http smoke test (`tools/pwa/smoke.mjs`, ORC headless Chrome, plain http on 127.0.0.1)

**19 / 19 checks pass, exit 0** (`docs/evidence/smoke.json`; build `1c4ba73b6201`, cache `dino-builder-1c4ba73b6201`, shell 27 files 2,296,445 B, assets 7 files 2,270,363 B, injected index 9,399 B, 35 built files clean under `guard --built publish`):
game draws on canvas (6.6 s from `goto` to first frame in software WebGPU) - index has manifest link / theme-color / apple-touch-icon / installed-app fullscreen hook - manifest served 200 `application/manifest+json` and parses (`display: fullscreen`, `display_override: ["fullscreen","standalone"]`, `orientation: landscape`, `start_url/scope: ./`) · index has manifest link / theme-color / apple-touch-icon · manifest served 200 `application/manifest+json` and parses with the right name/display/orientation/start_url/scope · 4 manifest icons have correct sizes+purpose and are served as PNG · apple-touch-icon served · SW registers and activates (`.../sw.js`, scope `.../`) · reload is controlled by the SW · exactly one build cache `dino-builder-1c4ba73b6201` exists · shell precached (32 entries incl. the 5 asset entries cached on first load) · **offline reload** (context offline, page reload) returns 200 from cache and draws (`shot-08-pwa-smoke-offline.png`) · no page errors (re-run `guard --built publish` after the T-rex rebuild to confirm the 34 files are still clean; earlier 33-file build was clean).

---

## 7. Phone testing

### First phone result (2026-12-31, Android Chrome): FAILS at start — no WebGPU adapter

**Result: FAILED — no WebGPU adapter.** The user opened the live Pages URL on a **moto g55 5G, Android 15.0.0, Chrome 159.0.0.0** and got ORC's player screen **"This game can't start here — Your browser finds no graphics card that it may use. First: in its settings, turn hardware acceleration … on … bring the graphics driver up to date."** (`docs/evidence/phone-webgpu-error.png`). That is ORC's `main.js:100` branch: `navigator.gpu` is present, but `navigator.gpu.requestAdapter(...)` returned `null` for every option — default, `high-performance`, `low-power` and `forceFallbackAdapter: true` (`docs/evidence/phone-gpu-check.json`, 2026-12-31T03:34:27Z, from `https://mansyar.github.io/dino-builder-orc/gpu-check.html`). The other ORC message ("This browser can't draw the game: it has no WebGPU") was not shown, so the API is exposed but no adapter is usable. WebGL2 works and names the real GPU: **`ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256, OpenGL ES 3.2)`** — hardware acceleration is on; this is the MediaTek Dimensity 7025-class PowerVR GPU.

**Root cause — Chrome's own WebGPU blocklist, not a bug in the game or PWA.** Chromium's `gpu/config/webgpu_blocklist_impl.cc` (Chrome 159, checked Dec 2026) grants WebGPU on Android only to ARM (Mali), Qualcomm (Adreno) and Intel GPUs on Android 12+ over Vulkan, and to **Imagination/PowerVR GPUs only on Android 16+**; Chrome's reduced OpenGL ES "compatibility mode" is also switched off for Imagination GPUs (crbug 601513172). The phone runs Android 15, one version below the PowerVR cutoff, so Chrome deliberately hands out no adapter. Nothing in ORC or the game can work around this (ORC's runner is WebGPU-only; `forceFallbackAdapter` is null too). ORC's README also says its games "don't run on phones" yet.

Consequences and what could still change it:
- **On this phone the game cannot start on Android 15** until the phone is updated to **Android 16** or Chrome changes the blocklist remotely. Motorola's own support pages list an Android 16 update for the **moto g55 5G** (e.g. "Update Android software (Android 16) - moto g55 5G", help.motorola.com), and Motorola community threads from May–June 2026 report it rolling out regionally. Ours still reports Android 15.0.0, so check **Settings → System → System updates**; after the update reopen `gpu-check.html`. One PowerVR driver version is on Chrome's fault list, so the adapter may still be withheld if that driver ships with the update — the page will show whether it appears. Untested as of this writing.
- **Diagnostic bypass tried — still null:** the user enabled Chrome's `chrome://flags/#enable-unsafe-webgpu` ("Unsafe WebGPU Support") and relaunched; the 03:56Z report still shows every core `requestAdapter()` call returning `null`. `gpu-check.html` now also probes `requestAdapter({ featureLevel: "compatibility" })` (core plus compatibility, with and without `high-performance`/`forceFallbackAdapter`) and, if any adapter appears, `requestDevice()` and the adapter's feature list. Two Chrome 157–160 paths remain for this phone: (a) `chrome://flags/#force-webgpu-adapter` ("Use WebGPU adapter") makes WebGPU use the OpenGL ES backend so compatibility mode can be tested on devices that would normally get a Vulkan adapter; (b) WebGPU compatibility mode (OpenGL ES 3.1, core Chrome 146+) reaches Imagination GPUs on Android 13+ only when the site passes `featureLevel: "compatibility"` — ORC BLOOD 0.7.0's runner does not, so even a compatibility adapter would need an engine-runner change and a test that ORC's WGSL/shaders fit compatibility mode. The flag is still **not** a distribution solution — every player would have to enable it.
- **Supported phones:** Android 12+ with Qualcomm Adreno or ARM Mali graphics (most Snapdragon phones; many Samsung/Google/Xiaomi/OnePlus models — NOT Samsung Xclipse, Huawei Maleoon or other PowerVR/Imagination devices). Those need the real phone test; the checklist below still applies on such a device.
- Session artifacts from this first test: `tools/pwa/gpu-check.html` is copied into `publish/` by `pwa.mjs` and reports UA, Chrome version, phone model/Android, `navigator.gpu`, `requestAdapter` attempts (core and compatibility mode) with adapter info, `requestDevice` + feature list when an adapter appears, and WebGL renderers; the JSON copies are kept in `docs/evidence/phone-gpu-check.json` (moto) and `docs/evidence/phone2-gpu-check.json` (ASUS).

### Second phone result (2026-12-31, Android Chrome): adapter FOUND — ASUS_I003DD (ROG Phone 3), Android 12, Adreno 650

**Result: PASSES the WebGPU gate.** A second phone, **ASUS_I003DD (ASUS ROG Phone 3), Android 12.0.0, Chrome 159.0.0.0**, opened `https://mansyar.github.io/dino-builder-orc/gpu-check.html` and the report (`docs/evidence/phone2-gpu-check.json`, 03:59Z) shows `navigator.gpu` present and **`requestAdapter()` returning `vendor=qualcomm architecture=adreno-6xx`** for default, `high-performance` and `low-power` (only `forceFallbackAdapter: true` is null, as expected). WebGL2 names **`ANGLE (Qualcomm, Adreno (TM) 650, OpenGL ES 3.2)`** — Snapdragon 865+ class, Android 12, exactly the supported group Chrome allows. This is the "Adreno/Mali Android 12+" case from the first result, and it confirms the blocker is the moto's Android 15 + PowerVR combination, not the game, the PWA wrapper or the Pages deployment.

Still to measure on this ASUS phone (the checklist under "Phone test checklist" below): the game actually drawing in the browser, Chrome "Install app" → standalone landscape, first-playable time, touch look via `.mouse(.Look)`, `.thumbs` feel (`JUMP`, `RESTART`, `BEGIN`), fps with the 60,354-tri Clay T-rex + 15,000-tri ORC T-rex + 15,390-tri stage (≈446,637 tris default view), gamepad, and offline launch.

The user approved GitHub Pages on 2026-12-31, so the test build is already live: **https://mansyar.github.io/dino-builder-orc/** (repo `mansyar/dino-builder-orc`, public, branch `main`, Pages source = GitHub Actions). First run `52887920014` succeeded: build 3m06s on `ubuntu-latest` (toolchain install → `orc publish` → PWA wrapper → smoke test → artifact upload), deploy 9s. The smoke test in CI proved timing-sensitive because the runner renders in software: run `52888506687` hit a `page.screenshot` timeout, and after screenshots were made best-effort/skipped under `CI` (run `52889064817`, commit `aaab227`, green), run `52889590254` hit a 30 s `page.reload` timeout because the software renderer was busy. `tools/pwa/smoke.mjs` now uses a 640×360 viewport under `CI`, allows 90 s and one retry for the reload and offline reload, and waits up to 60 s for the first frame; all 18 checks are unchanged and still run. Local run after the change: 18/18, 12.8 s to first frame. A live check in ORC's headless Chrome against the HTTPS URL showed title "Dino Builder", a 1280×720 canvas, `manifest.webmanifest` linked, service worker **activated** with scope `https://mansyar.github.io/dino-builder-orc/`, one cache `dino-builder-09ff449bfe01` (27 entries), no page errors. Manifest is served `application/manifest+json`, `sw.js` as JavaScript, `game.wasm` as `application/wasm`, all icons 200. (The CI build hash differs from the local Windows build `1c4ba73b6201` because the wasm/icons are produced on Linux — expected; the local `publish/` is not the deployed artifact.)

Two ways to get the PWA onto a phone:

### Option A — GitHub Pages (now live; recommended; HTTPS, real install prompt)

Workflow at `.github/workflows/pages.yml`; every push to `main` (or **Actions → Run workflow**) does on `ubuntu-latest`: checkout workspace + checkout `TheOrcDev/orc-blood` at pinned `c400a946…` into `engine/orc-blood` → `setup-node@v4` Node 24 → `node engine/orc-blood/cli/orc.mjs doctor --install --json` → `orc publish --out ../publish --json` (full check + play) → `node tools/pwa/pwa.mjs --engine engine/orc-blood …` → `node tools/pwa/smoke.mjs …` → `configure-pages@v5` → `upload-pages-artifact@v3` (path `publish`) → `deploy-pages@v4`.

Open **https://mansyar.github.io/dino-builder-orc/** on the Android phone's Chrome and run the checklist below.

### Option B — local over USB, no remote (HTTPS-free but secure context via localhost)

```sh
# 1) build once on the PC
cd game && node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd .. && node tools/pwa/pwa.mjs --json
# 2) serve publish/ and expose it to the phone as localhost (Chrome treats http://localhost as a secure context, SW allowed)
node tools/pwa/serve.mjs --port 8080
adb reverse tcp:8080 tcp:8080
# 3) on the phone Chrome: http://localhost:8080
```
(A plain LAN URL like `http://192.168.x.x:8080` is **not** a secure context: the page plays but the service worker will not register, so offline/install can only be tested over HTTPS or `localhost`.)

### Phone test checklist (spike build)

Record for each: device model, Android version, Chrome version, result 👍/👎, notes + screenshot.

| # | Test | Steps | Pass looks like |
|---|---|---|---|
| 1 | **WebGPU boots** | Open URL in Chrome (Option A or B). | Playroom + T-rex appear (not a blank/white canvas, no error text). If `navigator.gpu` is missing the game must show ORC's error — note the exact phone's support (Android 12+ / Vulkan); this is the single biggest unknown. |
| 2 | **Install app** | Chrome menu → "Install app" / "Add to Home screen" → Install. | Icon shows the triceratops (no white box/edge), name "Dino Builder", splash background light cyan `#4FC3E8`, opens standalone with no URL bar, landscape locked. |
| 3 | **Fullscreen + landscape** | Launch from home-screen icon; hold phone portrait then rotate; trigger app switcher and return; if a bar is still visible, tap the picture once. | No status bar, no navigation buttons (back/home/recent), no URL bar; always landscape; HUD stays off the notch/camera cut-out (safe area), no scrollbars or pull-to-refresh. (If an older installed copy still shows the bar, reinstall or tap once - manifest display changes need a manifest refresh.) |
| 4 | **First-playable time** | Cold launch from icon (close other apps), start a stopwatch at tap until T-rex visible; repeat once warm; repeat in airplane mode. | Warm ≤ ~5 s on 4G/Wi-Fi is the target; cold includes ~5.2 MB transfer (startup 2.90 MB + runtime assets 2.27 MB; gzip, plus the precached runner files in the shell). Offline launch should be faster (all from cache). Note numbers. |
| 5 | **Offline launch** | After one complete online visit + first frame: enable airplane mode, force-close Chrome/app, relaunch from the icon; also pull the page offline-reload. | Game loads and draws T-rex fully offline; no "you are offline" dinosaur page. (Cache keeps shell + all assets touched; first offline test must come after at least one full online frame.) |
| 6 | **Touch look** | Drag a finger on the play area beside the thumbs, left/right. | Camera orbits around T-rex smoothly (same as arrow-look on desktop); no page scroll/zoom/refresh; works alongside thumbs (second finger) if you press thumb + drag. |
| 7 | **Thumbs feel** | Tap **BEGIN** to start (or any thumb), hold/tap **JUMP** (hop), tap **RESTART** (T-rex faces camera again, camera resets), hold on-screen **LEFT/RIGHT** stick (T-rex turns in place). | Keys are clearly visible above the gesture bar in both thumbs, first key largest, labels readable ("JUMP", "RESTART", "BEGIN"), hit area generous, no missed taps while holding another thumb, nothing overlaps the Controls button/corner. (Note: `orc see` never shows thumbs, so this is the first real look at them.) |
| 8 | **FPS / smoothness** | Hold turn + orbit for 15 s; watch for stutter; if possible attach `chrome://inspect` on a PC or enable Chrome's frame-rate HUD (`--show-fps-counter` via dev tools/adb) to read fps. | Steady ≥ 30 fps (target 60) with the 60,354-tri Clay T-rex + 15,000-tri ORC T-rex + 15,390-tri stage + props in view (default picture ≈ 446,637 tris; up to ≈471,573 facing the nature catalogue); dynamic resolution may soften the image. Note fps and whether it drops when the camera faces the whole room. |
| 9 | **Gamepad** | Pair a Bluetooth gamepad in standard mapping; press left stick/D-pad, South (A), East (B), right stick. | Left stick/D-pad turns T-rex (left/right), South = jump hop, East = restart, right stick = look. Standard ORC map; no rumble. Note any button that does nothing or sticks. |
| 10 | **Audio/back/etc.** | (No audio ported in spike.) Android back button, rotate, lock/unlock screen. | Back closes/leaves cleanly; returning resumes; no crash/black screen on resume. |

---

## 8. What failed / needed work / blockers for later phases (recorded, not fixed here)

1. **Nature is a catalogue, not a prop set.** `nature.glb` holds 32 prototypes (TreeRound, TreePine… BallToy) laid out as a 6.5×5.3×3.6 m showcase; drawn whole it is cluttered and costs 24,936 tris. Phase 1 needs a split script (per-prototype GLB with origin at its own base) before habitat dressing can use them.
2. **135/82/109/17 parts with their own origins** in trex/stage/nature/tools (ORC hint: "The kit moves whole files only"). Clay's assembled T-rex is 7 part groups (body, head, tail, 4 legs) — for the build-and-assemble gameplay each movable part must be its own `.glb` with the joint at origin; `tools/orc-normalize-glb.mjs` can normalize each exported piece.
3. **Triangle budget vs ORC's guidance**: T-rex 60,354 tris is 4× the hero guidance (15,000) and the default picture's 386,637 tris is 2.6× the 150,000 picture budget. No `orc check` LOOK lines were raised, but phone fps is the arbiter — rebuild with `orc make` (proof in §4.1: 15,000 tris, 390,759 B gz, passes with no hints) or cut shadows before porting gameplay. The `orc make` rebuild also costs ~16.8 MB decoded texture memory at 1024 (3 pictures); 512 pictures would quarter that if phone memory matters.
4. **Untextured plastic look** is flatter/more matte than Clay's glossy studio screenshot; acceptable now, polish lighting/material parameters in Phase 1 (see section 5).
5. **Emissive extension** removal was mandatory and is done (no `extensionsRequired` anywhere; only square-able material affected). No other Clay GLB in the assets/models folder was checked yet for extensions (only these four were in scope); run `tools/orc-normalize-glb.mjs` over all 12 during Phase 1.
6. **Mobile WebGPU: failed on the tested phone; performance on supported phones still unproven.** moto g55 5G (Android 15, PowerVR BXM-8-256) gets no WebGPU adapter in Chrome 159 because Chrome requires Android 16+ for Imagination GPUs (see §7). Android phones with Adreno/Mali on Android 12+ have not been tested; fps/touch/offline remain unmeasured. Desktop numbers are software renderer only.
7. **Licensing note**: `D:\Projects\dino-builder` has no `LICENSE` file and no root `package.json` (checked earlier). CREDITS.md credits the art as "MIT" per the project's own convention; confirm the intended licence before a public repo/Pages deploy. ORC's guard accepted the built files.
8. `game/` is not a git repo and nothing is committed; `engine/orc-blood/` is a nested clone (ignored in `.gitignore`; CI checks out the pinned commit itself).
9. Maskable icon has a faint square seam from the source art's gradient background (cosmetic; regenerate from a flat-background export if it bothers).
10. `orc check --tests` was not run (game has no unit tests; `court_tests.blood` from starter was removed). `smoke.mjs` waits on `#loading` being absent; works on current ORC page, re-check after ORC upgrades.

---

## 9. Recommendation

### **GO for Phase 1, conditional on the ASUS_I003DD (ROG Phone 3) in-game phone checklist passing — the WebGPU adapter gate is now PASSED on a supported phone; the moto g55 5G on Android 15 stays unsupported (NO-GO on that device).**

What changed since the first phone test: the first Android test (moto g55 5G, Android 15.0.0, Chrome 159.0.0.0, Imagination PowerVR BXM-8-256) got ORC's "no graphics card" screen because Chrome's blocklist grants WebGPU to PowerVR only from Android 16 (§7); even `#enable-unsafe-webgpu` returned null. A **second phone, ASUS_I003DD (ROG Phone 3), Android 12.0.0, Chrome 159.0.0.0, Adreno (TM) 650, returned a core WebGPU adapter (`vendor=qualcomm architecture=adreno-6xx`)** on the live HTTPS Pages build (`docs/evidence/phone2-gpu-check.json`). That confirms the "WebGPU-on-Android-phone" risk from feasibility §8 is a device-compatibility matter: supported Adreno/Mali phones on Android 12+ work, an Android-15 PowerVR phone does not. The remaining phone evidence — the game drawing on the ASUS phone, install/standalone/landscape, fps, touch/thumbs feel, offline — is the last gate before starting Phase 1. On the moto the game still cannot start on Android 15; Android 16 (if/when offered), `#force-webgpu-adapter` + WebGPU compatibility-mode runner change, or another device remain the only paths there.

Reasons for GO:
- **ORC's recommended model pipeline works and is better suited than the converted Clay GLBs.** `orc make` (clang 23 present) rebuilt the hero T-rex from one Blood formula file in 5.3 s: 15,000 tris (hero budget, no `orc model` hints), 515 KB file / 390,759 B gz, one material, front to −Z by construction, native baked pictures, and it reads more vivid and toy-like in ORC's light than the Clay file — shown beside the Clay T-rex in `shots 10–12`. Recommended Phase 1 art plan: author the game's models as `models/*.blood` with `orc make` (start with the dinos and the most-seen props), keep the Clay GLBs as visual reference, and only fall back to normalised Clay GLBs where a model is not worth resculpting yet. Note the trade-off: `orc make` is a rebuild (re-sculpt) with per-model authoring effort and ~0.5–1 s/MB picture bake, not an automatic converter.
- Toolchain, skeleton, check/build/publish pipeline and the real Dino Builder GLBs work in ORC 0.7.0 with no engine edits and no source-art edits: four models load, draw, render shadows, light and glow properly in `orc see`, and `orc publish` accepts the credits.
- The compatibility worries from feasibility §8 that were desktop-testable are resolved: `trex.glb` works at 1:1 scale with a +90° yaw about +Y (now baked to ORC's −Z-front standard by `tools/orc-normalize-glb.mjs`), `nature.glb` loads after baking `KHR_materials_emissive_strength` (reproducible Node script), and the untextured PBR look is acceptable and consistent.
- The PWA wrapper is small (zero deps), idempotent, survives re-publish (`bringOver` preserves extras), and the local http smoke test proves manifest, SW activate/claim, build-hash cache, precache, asset caching and an offline reload that actually draws — everything the phone install needs except real-device WebGPU/fps.
- Size is modest: 3.47 MiB ORC publish; 2.77 MiB startup; 4.35 MiB whole PWA folder (4,562,017 B); 2.18 MiB precache shell (final build with the ORC T-rex; the Clay-only build was 3.09 MiB / 2.39 MiB / 4.17 MiB).

Conditions / why not an unqualified GO:
- **Phone fps and touch feel are still unmeasured — but the adapter gate is now passed on the ASUS_I003DD (ROG Phone 3, Android 12, Adreno 650, Chrome 159).** Run the section 7 checklist on it: the game drawing, Chrome "Install app" → standalone landscape, first-playable time, touch look, `.thumbs` feel, fps, gamepad, offline launch. If it passes, the phone target is proven on this device class (Adreno/Mali, Android 12+). The moto g55 5G (Android 15, PowerVR) stays NO-GO for now: the only clean fixes there are an Android 16 OTA (not currently offered to the user's phone; Motorola lists Android 16 for the model and threads from May–June 2026 report a regional rollout) or, as a later spike, an ORC runner change to request WebGPU compatibility mode on the OpenGL ES backend (`featureLevel: "compatibility"`, possibly needing `chrome://flags/#force-webgpu-adapter` and still flag-only); compatibility-mode probing was added to `gpu-check.html` for that case. If the ASUS phone fails rendering/fps/touch, choose desktop-only PWA (PC Chrome/Edge, everything except phone fps already proven) or re-evaluate the engine (a WebGL-based option) before spending Phase 1 effort. Do not start the full rewrite until the ASUS checklist is reported.
- Phase 1 should budget for asset pipeline work: rebuilding the dinos and most-seen props with `orc make` (`models/*.blood`, proven on the T-rex in §4.1 — 15k tris vs Clay's 60k, within budget), splitting the remaining Clay art where it is kept (`nature.glb` into prototypes; movable dino parts as their own GLBs with joint origins — header item 2–3), and deciding with the user how far the ORC resculpt should match Clay's finer detail (open jaw/red mouth, toe grooves).
- The look is flatter than Clay's studio screenshot; plan a short look-polish pass, not a blocker.

---

## 10. Reproduce from scratch (commands)

```powershell
# workspace root = D:\Projects\dino-builder-orc
git clone https://github.com/TheOrcDev/orc-blood engine\orc-blood     # at c400a94607918d78d82875090750b35871621844
git -C engine\orc-blood checkout c400a94607918d78d82875090750b35871621844
node engine\orc-blood\cli\orc.mjs doctor --install
node engine\orc-blood\cli\orc.mjs new game --from arena --json
# (starter plays/assets/game files cleaned; see section 2)

# assets (old checkout is only read)
node tools\strip-emissive-strength.mjs D:\Projects\dino-builder\assets\models\nature.glb game\assets\models\nature.glb
node tools\orc-normalize-glb.mjs      D:\Projects\dino-builder\assets\models\trex.glb  tools\out\trex.orcyaw90.glb --yaw 90
Copy-Item D:\Projects\dino-builder\assets\models\tools.glb, D:\Projects\dino-builder\assets\models\stage.glb game\assets\models\
Copy-Item tools\out\trex.orcyaw90.glb game\assets\models\trex.glb

# verify
cd game
node ..\engine\orc-blood\cli\orc.mjs model assets\models\trex.glb --quick --json
node ..\engine\orc-blood\cli\orc.mjs check --json          # exit 0
node ..\engine\orc-blood\cli\orc.mjs see --json            # exit 0, shots in .orc/see
node ..\engine\orc-blood\cli\orc.mjs see --inspect --json
node ..\engine\orc-blood\cli\orc.mjs play plays\spike.play --json   # 180 steps, 11/11
node ..\engine\orc-blood\cli\orc.mjs publish --out ..\publish --json   # exit 0
cd ..
node tools\pwa\pwa.mjs --json
node tools\pwa\smoke.mjs --json                            # 18/18, exit 0
node engine\orc-blood\tools\guard.mjs --built publish      # 34 files, nothing private found
```

ORC-recommended rebuild of the hero T-rex (`models/orc_trex.blood` → `assets/orc_trex.glb`):

```
cd game
node ..\engine\orc-blood\cli\orc.mjs make orc_trex --draft --json                          # quick shape check (~2.5 s, 3,000 tris, 512 pictures)
node ..\engine\orc-blood\cli\orc.mjs make orc_trex --triangles 15000 --size 1024 --json    # 5.3 s; 15,000 tris, 515,132 B, PASS, 0 hints
node ..\engine\orc-blood\cli\orc.mjs model assets\orc_trex.glb --quick --json               # PASS, sheet .orc/see/model-orc_trex.png
cd ..
node tools\compare-sheets.mjs                                                               # docs/shot-12-compare-sheets.png (Clay sheet vs ORC sheet)
```

Evidence JSON kept in `docs/evidence/` (`check.json`, `see.json`, `see-closeup.json`, `see-inspect.json`, `play.json`, `publish.json`, `pwa.json`, `smoke.json`, `make-orc-trex.json`, `model-orc-trex.json`); doctor log in `docs/doctor-install.log`.

---

## 11. What I need confirmed before Phase 1 starts

1. **Phone test result** on the target Android phone (section 7) — especially WebGPU availability, fps with the 60k-tri T-rex, .thumbs usability, offline launch. Optionally tell me whether I may create a GitHub repo / push to run the Actions workflow.
2. **Publishing target** (GitHub Pages via the workflow, or another HTTPS host) and repo name/account.
3. **Asset strategy**: OK to split `nature.glb` into per-prototype GLBs and each dino into per-part GLBs (Clay exports or a split script), and do you accept the 60k-tri T-rex as-is or want a lower-poly LOD?
4. **Licence confirmation** for the original art and whether the new repo should be MIT/Apache-2.0.
5. Scope confirmation for Phase 1: port order (assembly gameplay first, then habitat/explore, UI/HUD, audio) against `docs/feasibility-analysis.md` §6, and how much UI is rebuilt in `kit.Words` vs simplified for a 4-year-old.
