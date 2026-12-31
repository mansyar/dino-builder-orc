# Feasibility: rewriting Dino Builder (Clay Engine 0.5.10) into ORC BLOOD 0.7.0

- **Subject game:** [mansyar/dino-builder](https://github.com/mansyar/dino-builder), commit `556eea1` (2026-12-30), v1.2.0, Clay Engine 0.5.10, TypeScript.
- **Target engine:** [TheOrcDev/orc-blood](https://github.com/TheOrcDev/orc-blood), commit `c400a94` (2026-12-31), version 0.7.0, Blood 0.0.26.
- **Date of analysis:** 2026-12-31.

## Verdict

Technically feasible — more like a full rewrite with a strong head start than a port — but a poor fit for the game's current primary channel (a sideloaded Android APK for a 4-year-old).

- ORC BLOOD publishes only **WebGPU browser builds**. There is no APK, no native Windows `.exe`, no desktop runner. A **PWA wrapper** (manifest + service worker + icons layered onto `orc publish` output) recovers most of the phone experience: home-screen icon, standalone fullscreen landscape, offline play, auto-update, small download, free HTTPS hosting. It does not recover a sideloadable file, and it still requires a WebGPU-capable Chrome.
- The **committed GLBs are close to ORC-compatible** (indexed, normals, TRS nodes, no textures/skins): a scripted split/strip is enough to reuse the art; no Clay CLI needed to port geometry as-is.
- **Gameplay maps cleanly** to ORC's deterministic step model, and the test/replay harness would be stronger than Clay's DOM tests.
- **Visual fidelity is mixed:** likely gains in the habitat (SSAO, wind-swayed foliage, cloud shadows, sea foam, beams/mist) and losses in the playroom (no clearcoat/RectAreaLight softbox, no custom ghost/terrain/water shaders) and UI (no DOM/CSS; HUD is an immediate-mode line language).
- **Performance is unproven on the target device:** draw calls should drop sharply, but 60k–116k-triangle dinos are 4–8× ORC's own hero budget and ORC has no real-phone benchmarks.
- **Touch and gamepad are ORC's weakest area:** `.thumbs` was tried once on a real phone; the gamepad map is fixed (no custom RB/LB/X/Y mapping, no rumble).

**Recommendation:** run a 3–5 day phase-0 spike (see §8) on the actual Android phone via a PWA-hosted starter/`trex.glb` test before committing to the rewrite. If the spike passes, budget ~7–10 weeks (one experienced dev, agent-assisted); a stripped browser MVP is ~3–4 weeks.

---

## 1. What the existing game is (measured)

| Area | Size / facts |
|---|---|
| Game logic (TS) | **7,975 lines** across 21 files (`game.ts` 1,786; `creatures.ts` 1,227; `habitat.ts` 709; `ui.ts` 639; `world.ts` 612; `ground.ts` 520; `play.ts` 464; `album.ts` 275; `effects.ts` 252; `stage.ts` 326; `habAudio.ts` 205; `habSave.ts` 171; …) |
| UI / look | `ui.css` 768 lines (DOM overlay), 339 lines GLSL (terrain, water, ghost, sunbeam) |
| Models | 12 committed `.glb`, ~22 MB: 9 dinos 54k–108k tris each, stage 15k, nature 25k, tools 8k; **no textures, no skins, no animations** (flat PBR materials, rigid part nodes `PartBody/Head/Tail/LegFL/FR/BL/BR`, `Screw*` groups, tools) |
| Clay model sources | 3,707 lines of `clay/modeling` TS (proprietary Clay CLI required to re-bake) |
| Audio | 0 files — synthesized at boot in JS (`audio.ts` 122 + `habAudio.ts` 205 lines) |
| Tests | 1,765 lines of Clay tests, screenshot/video capture |
| Gameplay | Pick → drag 6 parts to slots → hold-to-tighten 6 screws (cross/hex) → celebrate/sticker → take apart; **Habitat**: first-person walk/run/jump, auto-swim/dive with depth, 9 AI dinos (hide, notice, follow, happy, return, flight, lake), photo captures, **Play pack** (fetch ball, 12 stars, snacks/feeding), **Dino Book** album with portraits, stats, badges, polaroids; saves in `collection` + `habitat` |
| Distribution today | Android APK (`Dino-Builder.apk`, ~60–67 MB, ARM64, Android 8+, debug-signed, built in GitHub Actions on macOS runners with Clay CLI), Windows zip (`Dino Builder.exe`), Clay Launcher, desktop builds; custom gamepad mapping incl. rumble; 3 quality tiers with auto-downgrade |

---

## 2. What transfers surprisingly well

### GLB inspection results

Parsed the JSON chunks of all 12 `.glb` files:

| File | Tris | Prims | Indexed / normals | Materials | Extensions |
|---|---|---|---|---|---|
| `anky.glb` | ~108k | 210 | all / all | 35 | none |
| `sarcosuchus.glb` | ~88k | 186 | all / all | 30 | none |
| `steg.glb` | ~75k | 146 | all / all | 28 | none |
| `para.glb` | ~69k | 140 | all / all | 30 | none |
| `dino.glb` (Triceratops) | ~63k | 132 | all / all | 32 | none |
| `pterodactyl.glb` | ~62k | 122 | all / all | 31 | none |
| `trex.glb` | ~60k | 135 | all / all | 32 | none |
| `brachio.glb` | ~57k | 121 | all / all | 25 | none |
| `megalodon.glb` | ~54k | 112 | all / all | 28 | none |
| `nature.glb` | ~25k | 109 | all / all | 85 | `extensionsUsed: ["KHR_materials_emissive_strength"]` |
| `stage.glb` | ~15k | 82 | all / all | 51 | none |
| `tools.glb` | ~8k | 17 | all / all | 13 | none |

- ORC requires indexed triangles + normals, glTF 2.0 binary, metres, `+Y` up, no node matrices, no compression, no cameras/lights, and no extensions except `KHR_materials_specular` (checked in `packages/model/load.blood`, both `extensionsUsed` and `extensionsRequired`). Everything checks out except **`nature.glb`, whose `KHR_materials_emissive_strength` will be refused** — strip it in the conversion script (bake emissive factor or drop). None of the files have `extensionsRequired`.
- Materials are untextured (`baseColorFactor`, `metallicFactor`, `roughnessFactor`, some `emissiveFactor`). ORC merges untextured materials into **one draw per model**, so a 135-primitive dino is ~1 draw instead of many Three.js draws.
- Nodes use TRS (`translation`/`rotation`/`scale`), no matrices. Hierarchy: `DinoRig → 7 children (body, head, tail, 4 legs)` with `Screw*` sub-groups and material-named meshes. `nature.glb` has 32 named prototype children under `Nature`; `stage.glb` 22 children; `tools.glb` 2 (screwdriver, wrench).
- A Node script can split each dino into per-part GLBs with pivots at the part origin (and separate screw GLBs if screws must visibly turn), and split `nature.glb` into prototype files — **no Clay CLI needed**.
- Clay models face the other way from ORC static models (ORC expects models front `-Z`) — a yaw flip.

### Gameplay mapping

| Clay feature | ORC equivalent |
|---|---|
| State machine, timers, rules | Plain Blood step code; fixed 1/60 s; deterministic |
| Habitat terrain `groundH(x,z)` | `kit.heightfield` (collision) + own mesh (`kit.Mesh`, `m.quad`, `m.painted`) or height drawing; analytic math ports directly |
| Circle colliders / tree trunks | `kit.cylinder` / `kit.capsule` solids; `kit.ray`, swept-sphere CCD |
| First-person camera, head-bob | `kit.first_person(hero, level)` (since 0.5) or `kit.camera` |
| Walker jump/run on slopes | `kit.walker` + `hero.step_on(..., heightfield)` |
| Lake | `p.sea = .Some(kit.Sea { level, clear, foam })` over a terrain bowl |
| Dinos: idle/notice/follow/happy/return/fetch | Plain game code; rigid part transforms each step via separate part Things |
| Rigid part animation | Separate part models with `kit.Thing { at, turn }` (or rebuild as ORC figures with `orc make`/`orc move`) |
| Confetti / sparkles / ripples / hearts | `p.burst / p.stream / p.trail / p.ring / p.motes / p.debris` (stateless, deterministic) |
| All-JS synthesized audio | Render the existing synth offline with Node into `.wav` files (ORC plays WAV/MP3), or re-author with ORC `.recipe`/tempo |
| Storage (`collection`, `habitat`) | `kit.about(...).saves("dino-builder", 1)` + `save`/`load` (one save, 200 KiB, validated, two copies, crash recovery). Existing Clay player progress is not portable (different storage, and APK storage isn't browser storage) |
| Tests / demo video | **Stronger than Clay:** `.play` scripts run twice for determinism, `orc check` gate, named scenes, `orc see --film --sound`, unit tests |

### Free wins from ORC

SSAO, soft sun shadows, wind-swayed foliage/grass (if using ORC leaves/tufts), cloud shadows, low mist, wet floors, dusty light beams, determinism-enforced replays, accessibility Controls panel (bigger text, high contrast, reduce motion, key rebinding), save sharing links, crash recovery, one-file `publish.html` (double-clickable offline on desktop), open-source MIT/Apache engine.

---

## 3. What does not transfer — real gaps

### A. Distribution and packaging
- ORC ships **only WebGPU browser games** (`publish/` folder or one `publish.html`). No APK, no Android/iOS native build, no native Windows executable.
- Replacing a sideloaded APK with a web link means: hosting required (HTTPS), Chrome install step, and WebGPU availability on the device (WebGPU-capable Chrome on Android; roughly Chrome 121+ on Android 12+ with a supported Vulkan GPU — device-dependent). WebView wrappers don't reliably expose WebGPU, so an APK shell is not a dependable workaround.
- What is gained: `orc publish` emits a plain static folder (runner JS incl. `worker.js`/`sound-worker.js`, `game.wasm`, `assets/`, `licences.html`), no special headers (no COOP/COEP/SharedArrayBuffer), `.wasm`/`.glb` already gzip-packed. It is a good fit for GitHub Pages/Cloudflare Pages/Netlify.

### B. Phone touch and gamepad
- ORC: `.touch()` says one finger is enough; `.thumbs([...])` puts an on-screen stick + up to 6 action keys; `.mouse(.Look)` captures the pointer. README states phone coverage is **thin**: `.thumbs` tried once on one real phone; touch-look, safe areas, silent-switch audio untested or browser-simulated.
- Clay: drag-anywhere look, DOM hold buttons (walk, turn, jump, dive, pet, photo, throw, feed), tap-to-pet, full custom gamepad mapping (left/right stick, RT run, RB throw, LB feed, X pet, Y photo, Start home, rumble).
- ORC gamepad map is fixed (stick/D-pad = arrows/WASD, South = Space, East = restart, RT = Mouse0, right stick look), **no rumble**. **Gamepad parity regresses.**
- For a 4-year-old on a phone this is the highest-risk product area.

### C. Rendering: no custom shaders, no DOM/CSS
- ORC games fill `kit.Picture` and never paint; there is no game shader hook. Custom GLSL must be re-imagined:
  - terrain shader (painted footpaths, moss/loam, caustics) → `Stuff` procedural materials + corner-painted own mesh, no custom caustics;
  - water shader (Snell window from underwater, caustics, double foam bands, shore-faded swell) → `kit.Sea` surface; **underwater swimming view is the biggest visual gap** (approximate with tint overlay + haze/mist + motes; no Snell window/caustics);
  - Fresnel blueprint ghost silhouettes → glow-tinted part copy / pulsing ring; stylistically different;
  - sunbeam overlay → `p.beams` volumetric light shafts (works where shadow-casting geometry exists, not in the playroom).
- **No clearcoat** plastic (Clay `MeshPhysicalMaterial`), no `RectAreaLight` softbox, no Sky environment map. ORC uses one sun + sky/horizon colours + lamps + bloom. Toy dino materials will look slightly different (compensate with `rough`/`metal`/`glow`).
- **No DOM/CSS**: 768 lines of CSS + 639 lines `ui.ts` + album/polaroid markup must become ORC HUD lines (`box`, `text`, `icon`, `image`, `bar`, `key`) anchored to corners in hundredths of the shorter side. Rounded boxes, text, custom TTF font, PNG/WebP images, simple SVG icons (path subset, ≤1,500 chars) exist; box shadows, CSS gradients/animations, hover styles don't. Inline SVG portraits must be pre-rasterized to PNG/WebP.
- **No 3D picking from GLBs**: the drag-the-part hit test and hidden-screw raycast (`ownerAt`) are Clay mesh raycasts. ORC ray tests only cover `kit.Solid` shapes and its own `kit.mesh_collider`. Approximate with screen-space distance + a few analytic solids per part, or rework the occlusion rule.

### D. Models and triangle budget
- 60k–116k-triangle dinos are **4–8× ORC's "hero ≤ 15,000 tris" guidance** and a habitat draws several at once against "≤ 150,000 tris per picture" (counted up to 4× with shadows). These are `LOOK` hints, not failures; because untextured materials merge into one draw they may still run fine on desktop — on a phone with shadows/SSAO they are the main performance risk.
- Reducing triangles means re-baking with Clay CLI (not available without licence/token), decimating GLBs (quality loss), or rebuilding models in ORC `carve` (second project).
- `models/*.ts` remain the only convenient way to tweak geometry; without Clay the committed GLBs are frozen.

### E. Engine maturity
- ORC 0.7.0 is four days old, 53 open issues, breaking changes in almost every release (0.1 → 0.7 in four days). `orc upgrade` helps but expect churn.
- Clay 0.5.10 is also young and proprietary; this is different risk, not strictly worse. ORC is free/open source, no Clay token or macOS-runner CI hacks.

---

## 4. Visual quality and fidelity

| Aspect | Clay today | ORC rewrite |
|---|---|---|
| Toy plastic shine / softbox studio look | clearcoat + RectAreaLight + Sky env + sunbeam shader | Different: matte PBR, SSAO helps contact shadows, bloom/glow; small **fidelity loss** in the playroom likely |
| Build-puzzle ghost/halo feedback | dedicated Fresnel shader + DOM pip animations | glow-tinted copy + `p.ring`/HUD; different, can stay readable |
| Habitat lighting & vegetation | custom terrain/water GLSL, cascaded shadows, 2 particle emitters, low-poly props | **Likely gain:** SSAO, wind-swayed leaves/grass, cloud shadows, mist, beams, procedural stuff, wet shore; water/underwater generic |
| Dino geometry | current GLBs | preserved if reused; budget pressure pushes toward simplification |
| UI polish | hand-tuned CSS | re-designed HUD, less flexible; album needs raster art |
| Determinism / VFX | frame-time animation, pools | deterministic 1/60, stateless effects |

"Improved visual quality" is plausible for the habitat and lighting, not guaranteed for the playroom/UI; exact look fidelity is not achievable in the gaps above.

---

## 5. Performance

**Likely better:** draw calls (material merging), WebGPU-native renderer with culling, instancing, model budgets, adaptive internal resolution on medium, SSAO/shadows scaled by level, deterministic WASM logic, no JS/Three.js overhead, `.later([...])` asset streaming (no 2 s startup watchdog like Clay), startup unconstrained by script budget.

**Likely worse / risky:** tri counts well above ORC budgets, especially with shadows; phone-browser WebGPU driver overhead; SSAO/bloom cost on mid-range phones; ORC has **no real-phone benchmarks**. Only `orc speed` on the target device answers this.

---

## 6. Effort estimate (one experienced dev, agent-assisted)

Codebase: ~8k TS + 0.8k CSS + 0.3k GLSL + 3.7k Clay model TS + 1.8k tests. Blood rewrite ≈ 5,000–8,000 lines Blood plus tooling.

| Phase | Work | Estimate |
|---|---|---|
| 0. Compatibility spike + PWA | Install ORC; `orc new`; load `trex.glb` (+ stripped `nature.glb`); publish as PWA; open on target Android phone, check touch/gamepad/WebGPU/perf | 2–5 days |
| 1. Asset pipeline | Split dinos into `Part*`/`Screw*`/tool GLBs, strip `KHR_materials_emissive_strength`, flip forward axis, split nature prototypes; rasterize SVG textures/portraits; render synth audio to WAV; `CREDITS.md` | 3–5 days |
| 2. Playroom slice | State machine, drag/snap with projection picking, hold-to-tighten, occlusion approximation, cameras, tools, effects, celebration, saves | 1.5–2 weeks |
| 3. HUD + Dino Book | HUD primitives, touch/keyboard hit-testing, album pages/badges/polaroids | 1–1.5 weeks |
| 4. Habitat | `groundH` port, heightfield + terrain mesh, props/colliders, sea, first-person + swim/dive, photos/flash | 1.5–2 weeks |
| 5. Creatures + Play pack | 9 species rigid-part animation + AI, fetch, stars, snacks, toasts, hearts | 1.5 weeks |
| 6. Verification, polish, device QA | Play scripts per flow, scenes, `orc check`, `orc speed`, phone regression, PWA update flow | 1–2 weeks |
| **Total** | | **~7–10 weeks**; 3–4 weeks for stripped browser MVP |

Plus risk of 0.x engine upgrades during development.

---

## 7. PWA addendum (how the browser build reaches a phone)

**Verdict: PWA is the right delivery wrapper for an ORC build.** It is a day or two of wrapper tooling, not engine work.

Findings from `cli/lib/publish.mjs` and `cli/web/index.html`:

- `orc publish` output is a plain static folder; ORC help: *"Upload what is in the folder to any web host that has https … no special settings are needed."* Works on GitHub Pages, Cloudflare Pages, Netlify.
- `pageOf()` injects at `<title>`, so a post-publish script can add `<link rel="manifest">`, theme-color, icons and a service-worker registration snippet.
- `bringOver()` keeps extra files put into `publish/` (`manifest.webmanifest`, `sw.js`, `icons/`); only `index.html` is rewritten each publish — so the injection script must run after every publish.
- `index.html` already has `viewport-fit=cover`, safe-area handling (`#safe`), `touch-action` rules — standalone mode gives more usable screen.
- Do **not** use `--one-file` for the PWA (manifest/service worker need an origin).

Wrapper components:

1. `manifest.webmanifest`: name, `display: "standalone"` (or `fullscreen`), `orientation: "landscape"`, `start_url: "./"`, `scope: "./"`, theme/background colours, 192/512 PNG icons + maskable icons generated from `assets/icon.png`.
2. `sw.js` generated at build time from the publish folder listing: precache app shell (or runtime-cache `assets/` stale-while-revalidate), build-hash cache name, `skipWaiting` + `clients.claim`, delete old caches; navigation requests network-first with cached `index.html` fallback (preserves ORC's "page names new files → reload once" update behaviour plus works offline).
3. Post-publish injection into `publish/index.html`: manifest link, theme-color, apple-touch-icon, registration snippet guarded to http(s).
4. CI: GitHub Actions on ubuntu-latest (Node 22) — install ORC toolchain, `orc check`, `orc publish`, run PWA script, deploy `publish/` to Pages (or commit to `gh-pages`).

Gains: home-screen icon, splash, fullscreen landscape locked (Android), offline play, automatic updates, ~5–20 MB cached download vs 60 MB APK, free hosting, link sharing.

Limits: still a URL (first install needs network + one-time Chrome "Install app"); still needs WebGPU-capable Chrome; doesn't mature `.thumbs` touch controls; doesn't change frame rate; Android WebView APK wrappers are not a reliable fallback.

---

## 8. Recommendation and go/no-go spike

**Do not do a big-bang rewrite before the spike.** Keep the Clay build shipping (APK) and validate the risky unknowns on the real device first.

### Phase-0 spike (3–5 days)

1. `node cli/orc.mjs doctor --install` (pinned tools + headless Chrome for `orc see`/`check`; download ~480 MB / ~1 GB installed on Windows; system clang 16+ only needed for `orc make`/`orc move`/unit tests — not this spike).
2. `orc new game --from arena`; load `trex.glb` as a `.model` (copy from `D:/Projects/dino-builder/assets/models/trex.glb`); also test `nature.glb` with `KHR_materials_emissive_strength` stripped. Run `orc check`, `orc see` (and look at the picture), note `LOOK` hints (tri budget), `orc play` kept plays.
3. Add the PWA wrapper (`tools/pwa.mjs`), `orc publish`, host on GitHub Pages, install on the actual Android phone via Chrome "Install app".
4. Test on the phone: WebGPU works at all; install/standalone/landscape; first-playable time; offline launch; `.thumbs` / touch look feel; frame rate on the trex test; gamepad (bonus).
5. Only if that passes: build a vertical slice (one dino's full build loop + a 2-minute habitat walk) before committing to the full rewrite.

### Go criteria

- Installs and runs on the target phone with acceptable controls and smoothness.
- Output of `orc see` for the real dino GLB is visually acceptable under ORC lighting.
- ORC's `orc check` LOOK hints on tri counts are tolerable or fixable without Clay.

### If it fails

Stay on Clay for the phone build; optionally keep the ORC version as a desktop/browser edition, or revisit when ORC gains more hardened mobile touch support / packaging.

### Alternative if the audience can move to browser-first

The rewrite is a reasonable bet: open-source toolchain, deterministic test harness, fewer draw calls, better habitat lighting/vegetation, no Clay token/CI friction, and a PWA deliverable. Budget for: underwater/water look loss, HUD redesign, loss of clearcoat softbox gloss, weaker gamepad support, tri-count reduction for phones, and 0.x engine churn.

---

## Sources

- `mansyar/dino-builder` @ `556eea1`: README.md, AGENTS.md, `src/game/game.ts`, `src/habitat/*`, `src/ui/*`, `models/*.ts`, `assets/models/*.glb` (GLB JSON chunks inspected directly), `.github/workflows/android.yml`.
- `TheOrcDev/orc-blood` @ `c400a94` (v0.7.0): README.md, AGENTS.md, kit/README.md, cli/CONTRACT.md, cli/README.md, `cli/lib/publish.mjs`, `cli/lib/project.mjs`, `cli/lib/onefile.mjs`, `cli/web/index.html`, `cli/web/main.js`, `packages/model/load.blood`, `CHANGELOG.md`, `docs/first-page.md`, `docs/blood.md`, `skills/orc-blood/`.
