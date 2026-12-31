# Phase 1 report — asset pipeline + playroom pick screen

Date: 2026-12-31. Workspace `D:\Projects\dino-builder-orc` (repo `mansyar/dino-builder-orc`, branch `main`).
Engine: ORC BLOOD 0.7.0 (`c400a9460791`, ready-built toolchain in `%LOCALAPPDATA%\orc-blood`, Blood 0.0.26,
LLVM 23.1.6 wasm, Playwright 1.66.1 + headless Chrome 161.0.8219.4). Source: `D:\Projects\dino-builder`
(commit `556eea1`, read-only, untouched).

Phase 1 in `docs/feasibility-analysis.md` §6 is the **asset pipeline**. On top of it this turn also built the first
real gameplay slice on the new assets: the **playroom pick screen** (phase 2 started). Nothing else of the old
game (build/tighten mode, Dino Book, habitat, creatures, saves) is ported yet.

## 1. Pipeline: `tools/assets/`

| script | what it does |
|---|---|
| `build-assets.mjs [--src DIR] [--out DIR] [--data FILE] [--textures DIR] [--json]` | Reads the 9 Clay dino GLBs, `tools.glb`, `stage.glb`, `nature.glb` and writes ORC-standard models plus `game/game/rig_data.blood` and `game/models.json`. Zero dependencies. |
| `rasterize-textures.mjs [--src DIR] [--out DIR] [--engine DIR] [--json]` | Draws the 6 Clay SVG textures into PNG in ORC's headless Chrome (`game/art/textures/`). |
| `render-audio.mjs [--out DIR] [--json]` | Ports the Clay sample functions of `src/game/audio.ts` and `src/habitat/habAudio.ts` verbatim into Node and writes 16-bit mono 44.1 kHz WAVs into `game/assets/audio/`. |

`build-assets.mjs` creates one GLB per moving part and per screw for all 9 dinos, each with a synthetic root
carrying the +90 deg yaw (`Q0`, Clay's front +X -> ORC's front -Z), only the accessors/bufferViews/materials it
uses, and `KHR_materials_emissive_strength` baked into `emissiveFactor` (the only other extension allowed is
`KHR_materials_specular`). Part-local frames are unchanged, so the rig data is in ORC space: per dino and part,
the slot position, and per screw the seat, axis, tilt axis, seat quaternion and tool (0 = screwdriver, 1 = wrench).
Megalodon's screws sit under `Part/ScrewBoss/Screw<Key>` and are found by path; the empty `ScrewBoss` stays.

Stage textures: the 6 PNGs are embedded in `rooms/playroom.glb` (UVs recomputed planarly in `bakeStageTextures`):
`MatTop <- playmat` (fit, far edge = picture top), `TableTop <- wood` (tile 3.6 m, xz), `WallUpper <- wallpaper`
(tile 2.8 m, xy), `PosterArtL <- poster`, `PosterArtR <- poster_rainbow` (fit, top up), `ToolPad <- toolpad`
(fit, xz). Textures are **not** in `game/assets/` (they are not published loose, only inside the GLB).

### Asset numbers

| group | files | bytes on disk | triangles |
|---|---|---|---|
| dinos (`assets/dinos/<id>/`: 7 parts + 7 screws x 9) | 126 | 19,347,688 | 635,678 |
| nature prototypes (`assets/nature/`, 32) | 32 | 1,038,488 | 24,936 |
| tools (`screwdriver`, `wrench`) + playroom stage (textured) | 3 | 1,721,060 | 4,220 + 4,220 + 15,390 |
| **models total** (`game/models.json`) | **161** | **22,107,236** (22.11 MB) | **684,440** |
| audio (`assets/audio/`: 9 sfx, 7 hab, 9 calls, 2 loops) | 27 | 2,266,168 | - |
| textures source PNGs (`game/art/textures/`, not published) | 6 | 827,648 | - |

Textures: playmat 1024x600 649,702 B; wood 512x512 84,316 B; wallpaper 512x512 10,241 B; poster 512x640
28,167 B; poster_rainbow 512x512 22,823 B; toolpad 512x192 32,298 B.

## 2. What ORC says about the models

`orc model --measure assets/dinos assets/nature assets/tools assets/rooms --json` (161 files, evidence
`docs/evidence/assets-measure.json`): **verdict pass, 0 problems**, 207 LOOK hints:

- 158 x "parts have origins of their own" (Clay meshes keep their own node origins inside each part);
- 35 x zero-area triangles (thin/single-sided details of the Clay art);
- 10 x "the origin lies outside" (e.g. `anky/body.glb`, parts whose pivot is at the dino, not the mesh centre);
- 3 x symmetric pieces whose front and back match (fine for legs/tails);
- 1 x "many triangles" (no WRONG at all, nothing refused).

`orc model --quick` sheets looked at: `docs/p1-dinos-trex-head.png` (front shows the face: -Z correct),
`docs/p1-dinos-trike-body.png`, `docs/p1-rooms-playroom-textured.png` (pictures load: `pictures` lists all 6,
`paintedCorners: false`, 15,390 tris, 57 materials), `docs/p1-nature-tree_round.png` etc.

## 3. Game slice: playroom pick screen

`game/game/game.blood` (new, ~270 lines) + generated `game/game/rig_data.blood` (161 `.model(...)` calls,
144 of them in `.later(MAY_COME_LATER)` so only the first dino, the tools and the stage load before the first
picture). Files: `game.blood`, `rig_data.blood`, `package.blood`, `web.blood`.

- Pick screen: the chosen dino fully assembled on the mat from its 7 part GLBs and 7 screw GLBs at the rig-data
  transforms (verified for Triceratops, T-Rex, Brachiosaurus, Megalodon, Parasaurolophus in `orc see`).
- A/D or arrows (one press = one dino, wraps around 9, with `sfx_whoosh`), drag (mouse look x) orbits the
  camera +-0.9 rad around the mat; Enter / Space / Begin (or a tap): the dino turns to the camera, hops and
  shouts "RAWR!" with `sfx_roar` / `sfx_thud`; R / restart resets to Triceratops. Touch: `.touch()`,
  `.mouse(.Look)`, `.thumbs([LEFT, RIGHT, BEGIN])`.
- HUD (kit.Words): title, dino name pill, habitat home, counter "n / 9", hint line.
- Sounds: all 9 `audio/sfx/*.wav` are declared as `.sound_file("sfx_*", ...)` (the `sfx_` prefix because the
  kit already has a `click` tone). Played now: whoosh, roar, thud. Rendered and credited but not yet played: the
  other 6 sfx, 7 hab clips, 9 dino calls and the wind/underwater loops.
- Lighting after Clay's `stage.ts`: sun (-0.42, 0.78, 0.55) 0xFFEFD0, sky 0xD9E8F5, horizon 0xE4F0F5, shade 0.62,
  vivid 0.05, exposure 1.06, bloom 0.35, camera PICK (1.5, 2.12, 4.35) -> (0, 0.72, 0), lens 38 (orbit drags
  around the target, clamped +-0.9 rad; no lamps). The old spike assets (`assets/models/*.glb`, `orc_trex.glb`, `models/orc_trex.blood`,
  `plays/spike.play`) are removed; the spike report keeps its pictures.

### `orc check` (evidence `docs/evidence/phase1-check.json`)

PASS exit 0: rules, engine, types, build, sounds, picture, all 5 plays. LOOK hints: 2 for `sfx_tick` ("95 % of it is
one tone of 2250 Hz: that is a beep", "100 % of it lies above 2000 Hz: that is thin and sharp") - that is what a
tick is meant to be. The earlier "first picture does not use 18.5 MB of models" hint is gone after `.later(...)`.

### `orc play` (evidence `docs/evidence/phase1-play.json`)

| play | steps | expects |
|---|---|---|
| `plays/pick.play` (choose, wrap, shout, hop, restart) | 220 | 16/16 |
| `plays/trex.play`, `brachio.play`, `mega.play`, `para.play` (one press each, tour dinos) | 47 / 64 / 127 / 47 | 1/1 each |

### `orc see` (evidence `docs/evidence/phase1-see*.json`)

| shot | file | draws | triangles | things seen | picture |
|---|---|---|---|---|---|
| pick screen, Triceratops | `docs/p1-shot-01-pick.png` | 109 | 329,749 | 16/18 | 1280x720 |
| T-Rex | `docs/p1-shot-trex.png` | 109 | 319,741 | 16/18 | 1280x720 |
| Brachiosaurus | `docs/p1-shot-brachio.png` | 109 | 308,077 | 16/18 | 1280x720 |
| Megalodon | `docs/p1-shot-mega.png` | 109 | 292,669 | 16/18 | 1280x720 |
| Parasaurolophus | `docs/p1-shot-para.png` | 109 | 355,029 | 16/18 | 1280x720 |

Things total 18 = playroom + floor box + 7 parts + 7 screws + 2 tools; the 2 unseen are the tools (placed on the
tool pad at x 1.7..2.4, z ~2.1, outside the pick camera's frame). Memory on the pick screen: textureBytes 9,742,756 (6 stage textures), bufferBytes
39,342,904 (includes the later models once loaded), wasmBytes 73,662,464. Each part dino is ~290k-355k triangles
in view (over ORC's 150k picture budget ~2x; the 7 separate parts, the 7 screws and the 82-part stage are each
separate draws -> 109 draws). These are LOOK-level costs to keep an eye on for the phone phase.

## 4. Publish + PWA (evidence `phase1-publish.json`, `pwa.json`, `smoke.json`)

- `orc publish --out ../publish --json`: PASS, **total 12,485,356 B**, **startup 3,057,908 B** (trike 14 parts +
  tools + playroom + sounds + runner JS + wasm), **firstVisit 4,968,183 B**, 210 published files. Size split:
  dinos 6,723,165 B, nature 419,632 B, rooms 923,415 B, tools 82,595 B, audio 2,266,168 B, other (runner,
  wasm, licences etc.) 2,070,381 B. CREDITS.md uses folder lines (`assets/dinos/`, `assets/nature/`,
  `assets/tools/`, `assets/rooms/`, `assets/audio/`).
- `node tools/pwa/pwa.mjs --json`: build `11b97db27c24`, cache `dino-builder-11b97db27c24`, shell 27 files
  2,335,436 B, assets 190 files 11,082,195 B; publish folder 218 files 13,421,250 B.
- `node tools/pwa/smoke.mjs --json`: 19/19 pass (manifest, SW, fullscreen hook, offline reload draws).
- `node engine/orc-blood/tools/guard.mjs --built publish`: 218 built files, nothing private found.
- GitHub Pages workflow unchanged (`.github/workflows/pages.yml`): it re-runs doctor, publish, pwa, smoke on
  every push to `main`.

## 5. Not done yet (next phases)

1. **Build mode** (phase 2): parts scattered in their tray homes (`config.ts` tray poses), drag parts to the
   glowing slots with mouse/touch, screw tighten/loosen with the correct tool (driver for Head/Tail/FrontLegs,
   wrench for Body/BackLegs), timings from `game.ts` (holdTighten 1.1 s, holdLoosen 0.95 s, snap 0.3, pop 0.62,
   spin 1.05 s), celebrate "RAWR!" + confetti, take apart. Rig data already carries the seats, axes, tilt axes
   and tool per screw for the screw tilt/spin/lift animation.
2. **HUD polish / Dino Book** (phase 3): album portraits and badges, save via `.saves("dino-builder", 1)`.
3. **Habitat** (phase 4): terrain, lake, 9 walking dinos (split bodies are ready), photos, Play pack, creature
   calls and loops (audio is already rendered: `audio/calls/*.wav`, `audio/loops/wind.wav`,
   `audio/loops/underwater.wav`, `audio/hab/*.wav`).
4. **Nature prototypes** (`assets/nature/*.glb`, 32 models) are generated and measured but not yet used in a
   scene - they are for the habitat.
5. **Phone test** of the fullscreen PWA build stays deferred by the user; the earlier Adreno 650 (ROG Phone 3)
   adapter result stands, the in-game checklist still has to be run.
6. Open LOOK items: 109 draw calls and ~300k+ triangles on the pick screen (vs ORC's 150k picture budget),
   HUD title sits directly on the poster art, the name pill slightly covers the dino's feet on the pick camera.
7. Decision to confirm before phase 2 art: the dinos are the **split Clay art** (as in feasibility §6 Phase 1);
   the native `orc make` rebuild (`orc_trex.blood` from the spike) is gone from the game and remains only as an
   option if the Clay look is rejected on the phone.

## 6. Reproduce

```sh
node tools/assets/rasterize-textures.mjs                 # game/art/textures/*.png
node tools/assets/build-assets.mjs                       # 161 GLBs + game/game/rig_data.blood + game/models.json
node tools/assets/render-audio.mjs                       # game/assets/audio/*.wav (27)
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs play plays/*.play --json
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json && node tools/pwa/smoke.mjs --json
```
