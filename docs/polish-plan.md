# Detail polish plan (pass 2 onward)

Goal: close the remaining fidelity gap between the ORC BLOOD rewrite and the Clay original, and make
the game feel finished — without regressions. Decisions already taken by the user:

- Keep the nine Clay dino GLBs for now; resculpt later (not in this plan).
- Music with ORC tools (`kit.tempo` tonal loop) — done in quality pass 1.
- Phone target: "smooth and playable" (≥ 30 fps on the ASUS ROG Phone 3, Adreno 650).

Rules for every work package (WP):

1. `orc check --json` must be PASS with 0 problems and 0 new LOOK hints.
2. All existing plays stay green; new behaviour gets a new play or unit test.
3. Every visual change gets `docs/` shots (`q2-*`, `q3-*`, ...) and is viewed; nothing ships unseen.
4. Publish, `tools/pwa/pwa.mjs`, `tools/pwa/smoke.mjs` (19/19), `guard.mjs --built publish` pass;
   then commit, push, wait for the Pages run, check the live `sw.js` cache name.
5. Nothing Clay-derived is added (stage, textures, portraits are our own).

Baseline before starting (so improvements cannot silently regress):

```sh
cd game
node ../engine/orc-blood/cli/orc.mjs see --out ../docs/shots/baseline/pick.png
node ../engine/orc-blood/cli/orc.mjs see plays/build-basic.play --at 2.5s --out ../docs/shots/baseline/build.png
node ../engine/orc-blood/cli/orc.mjs see --scene built_demo --out ../docs/shots/baseline/built.png
node ../engine/orc-blood/cli/orc.mjs see --scene album_demo --out ../docs/shots/baseline/album.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --out ../docs/shots/baseline/hab_spawn.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_lake --out ../docs/shots/baseline/hab_lake.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_forest --out ../docs/shots/baseline/hab_forest.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_arch --out ../docs/shots/baseline/hab_arch.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_swim --out ../docs/shots/baseline/hab_swim.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_under --out ../docs/shots/baseline/hab_under.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_mobs --out ../docs/shots/baseline/hab_mobs.png
```

A single shot can then be checked with `orc see ... --compare ../docs/shots/baseline/X.png
--threshold 0.05` (fails when more than 5 % of pixels changed unexpectedly).

Current state to beat (quality pass 1): `orc check` PASS 0 hints (27 checks: 20 plays, 5 unit tests);
pick 73 draws / 336,045 tris; build table 82 / 337,225; valley `hab_spawn` 98 / 958,182; publish
8.49 MB total, startup 2.89 MB; PWA build `7b52590f1a16`.

---

## Pass 2 — playroom finish and UI system (priority 0, ~4–6 days)

### WP1 Playroom stage set with `orc make` (2 days) — biggest visible gap
`room()` in `game/game/game.blood` still draws 29 kit boxes: table top + apron, wall + wainscot +
rail + 4 stripes, 2 posters (3 boxes each), 7 bunting flags, 6 blocks, 2 tool-pad slabs (only
floor and the far wall should stay simple). Replace all of them with authored models:

| model | replaces | look | budget |
|---|---|---|---|
| `playroom_table.blood` | table top + apron | warm oak top with plank grooves, rounded routed edge, leg shadow; visible apron | 12,000 tris @1024 |
| `playroom_wall.blood` | wall, wainscot, rail, stripes | soft blue wallpaper with painted stars/dots/stripes, white wainscot panels, beaded rail, baseboard | 10,000 tris @1024 |
| `playroom_poster_a.blood` | 3 left boxes | white frame, painted sun + green hills + clouds | 2,500 tris @512 |
| `playroom_poster_b.blood` | 3 right boxes | white frame, painted rainbow + hearts + stars | 2,500 tris @512 |
| `playroom_bunting.blood` | 7 flag boxes | sagging cord with 7 triangular flags, painted dots/stripes | 2,000 tris @512 |
| `playroom_blocks.blood` | 6 block boxes | 3 beveled toy blocks with embossed shapes, painted neutral so `Thing.color` tints them | 3,500 tris @512 |
| `playroom_toolpad.blood` | 2 tool-pad boxes | stitched fabric pad with pictograms (driver, wrench), rounded rim | 3,000 tris @512 |

- Files: new `game/models/playroom_*.blood`; `tools/assets/make-all.mjs` budgets; `PROPS` and
  `MODEL_*` in `tools/assets/clay-dinos.mjs`; `room()` in `game/game/game.blood`; `CREDITS.md`.
- Watch the eager set: mat/plant/cup/pencil are already eager (startup 2.89 MB). Keep new props
  eager only if the pick camera can see them; others go to the later list so startup stays < 3.3 MB.
- Acceptance: `orc see` pick and build at 2.5 s show no cuboid stage boxes; same framing; startup
  growth < 0.6 MB; images viewed side by side with Clay `media/screenshot.png`.

### WP2 UI design system + motion (1.5–2 days)
- New `game/game/ui.blood`: colour/radius/shade/press tokens and one set of helpers replacing the
  repeated `p.words.box` / `button` / `button_g` calls: `ui_button` (face, shade, edge, press),
  `ui_pill`, `ui_card`, `ui_round`. `build.blood`, `album.blood`, `habitat.blood`, `game.blood` call
  these instead of hard-coded colours.
- Motion (all driven by existing step counters, deterministic):
  - buttons: press sink (exists) + 0.12 s release pop (overshoot 1.04 → 1.0); draw scale by growing
    the box and text size by a few percent.
  - build pips: newly filled pip pops 0.16 s (track `pip_t`).
  - pick: switching dino slides the old one out and the new one in (x offset ±0.6 m or scale 0.85 → 1
    over 0.2 s via existing `pick_pop`); the name pill cross-fades text.
  - album: open/close 0.18 s scale (book 0.92 → 1), page flip slides content 12 units sideways 0.2 s.
  - enter/leave valley: full-screen white box faded 0.12 s (mask the scene swap).
  - celebrate: camera pushes in 0.35 m closer and back; extra `.Spark` burst beside the confetti.
- Desktop hover: when the pointer moved in the last 2 s (`ptr_moved_t`), draw a subtle lighter edge
  on the button under the pointer.
- Acceptance: plays unchanged; new plays for album flip slide and mode transitions; a `--strip`
  of celebrate and valley entry shows the motion.

### WP3 Onboarding, settings and empty states (1–1.5 days)
- First-time cues saved in the save file (`hint_drag`, `hint_screw`, `hint_build` flags):
  - pick: pulsing cone/arrow over BUILD! for the first visit.
  - build: pulsing green ring on one tray part and a small "Drag me!" bubble until the first drag
    completes; then a pulsing yellow halo on the loose Body screw with "Hold here with the
    screwdriver / wrench" until the first screw is tightened.
  - built: pulse on ALL DONE / EXPLORE! once.
- Settings gear (top-right in pick and built, and in the habitat top bar): sheet with Music on/off,
  Sounds on/off (gates `music_step`, `s.hold` ambience and optional sfx via a `sound_on` flag),
  "How to play" (one card per mode), and when not installed, an "Install app" line (Android Chrome:
  menu → Add to Home screen). Saved with `Save.flag`. Buttons: Close.
- Empty state: when nothing is built, show EXPLORE! dimmed with a small toast "Build a dino first!"
  if tapped instead of hiding it (or keep hidden but document); pick shows dimmed arrow hints.
- Acceptance: plays `settings.play` (open, toggle music, numbers `music_on` false, close) and
  `onboard.play` (hint flags flip false after first drag/tighten; reload keeps them off).

### WP4 Lighting, dino shading and look tune (0.5–1 day)
- Playroom: side-by-side against Clay `media/screenshot.png`; tune sun direction/intensity, the two
  lamps (add a cool rim lamp behind the dino), bloom/exposure per mode (pick softer, build brighter);
  consider a converter step in `clay-dinos.mjs` scaling roughness ×0.85 so the plastic reads glossier
  under the new lamps (verify it does not make the dinos look wet).
- Contact shadow: second, larger, fainter ellipse for softness; colour per mode.
- Valley: tune to a warm late-morning recipe from `docs/looks.md` (sun 0.5,0.65,0.5; shade 0.45;
  haze 160; clouds 0.4), enable `p.cloud_shade = .Some(kit.CloudShade { much: 0.35 })`, add
  `p.motes` pollen near the ground; underwater keeps its murk but gets `.p.calm` + more bubbles.
- Acceptance: `docs/q2-pick.png`, `q2-build.png`, `q2-valley.png` viewed against the Clay screenshot
  and the pass 1 shots; no darker/muddier result.

---

## Pass 3 — valley detail (priority 1, ~4–5 days)

### WP5 Terrain and water (1 day)
- `hab_world.blood` terrain paint: add the Clay palette bands — dry/wet sand ring around the lake,
  warm path with soft edges (use `path_dist`), 3 grass greens mixed by noise, darker forest loam
  near the forest centre, rock on steep slopes, lakebed gradient (shallow sand → deep teal) so the
  water seen through `p.sea.clear` reads as a lake floor.
- Lake: tune `kit.Sea` (colour, waves 0.3, clear 3.2, foam 1.0); ensure foam only at the shoreline.
- Underwater: cliff/seabed colours, seaweeds with sway, bubbles/motes, lower `p.calm`.
- Terrain mesh resolution by level in `meshes(level)`: 48 segments on low, 80 on medium, 96 on high
  (level is passed to `meshes`; Orbit `orc see --level low` verifies). Same height function, so
  gameplay and colliders do not change.
- Acceptance: `hab_spawn`, `hab_lake`, `hab_arch`, `hab_swim`, `hab_under` shots; `--level low`
  shot passes `orc model`-style visual check; no change to `ground_h` / plays.

### WP6 Foliage and hero props (2 days)
- Trees (own mesh): better silhouettes — round tree with 4–5 clumped canopy lobes and light/dark
  gradient, pine in 3–4 tiers, birch with white trunk and dark flecks, blossom pink canopy with
  lighter tips; trunks with root flare. Use per-corner painted colours for volume; sway via
  `m.blown` / `Thing.sway`.
- Ground cover: denser grass tufts near the camera path, ferns and flowers with petals (painted
  petals, yellow centre), berry dots on berry bushes, reeds with cattail heads, lily pads with a
  notch and a flower or two.
- Five `orc make` hero props for the landmarks the player walks up to (the rest stay own-mesh):
  `nature_arch.glb` (mossy stone arch with carved blocks), `nature_signpost.glb` (wooden sign with
  painted arrow), `nature_dock.glb` (planks, posts, rope), `nature_log.glb` (bark grooves, cut end
  rings), `nature_rock.glb` (faceted boulder). Budgets 3,000–5,000 tris @512. They are `later`
  models, loaded when the valley opens, listed in `CREDITS.md`.
- Acceptance: `hab_forest`, `hab_arch`, `hab_lake` shots show the new look; valley triangles ≤
  current 958k (goal ≤ 850k on medium); `orc check` 0 hints.

### WP7 Valley life and photo polish (1 day)
- Soft contact shadows under each dino (ellipse on the ground, or a small ripple on water).
- Footstep dust puffs (`.Dust` burst) when land dinos walk, splash rings when water dinos surface;
  pet heart colours varied (pink/red/gold already); star pickup `.Spark` burst + sound.
- Photo: polaroid frame flourish (white border box that slides in and shrinks 0.35 s), flash already
  there; after the photo, show "In your Dino Book" as the toast for 1.2 s; shutter button bounces.
- Acceptance: `hab_mobs` shot and a `plays/life.play` strip show shadows/hearts/polaroid; plays
  unchanged.

---

## Pass 4 — phone smoothness and last UI lift (priority 1–2, ~2–3 days)

### WP8 Phone test on the ASUS ROG Phone 3 (0.5 day, needs the user's phone once)
- Open https://mansyar.github.io/dino-builder-orc/?stats (ORC's stats panel shows level and fps),
  install from Chrome, accept fullscreen, run the checklist in `docs/spike-report.md` §7: draw,
  standalone + landscape, first-playable time, touch look, pad + JUMP/DIVE, PET/THROW!/FEED, fps in
  the playroom and the valley, offline launch, gamepad.
- Record fps by scene and the level ORC chose, in `docs/phone-test.md`.

### WP9 LOD and performance (1–1.5 days, after WP8 data)
- `meshes(level)` for the valley: low = 48-segment terrain, ~60 grass tufts, ~30 flowers, fewer rim
  trees; medium = 80 segments and ~75 % of current density; high = full. Playroom keeps all props.
- `draw_life`: skip butterflies on low; cap dist‑based grass details if the phone is still slow.
- Valley hero props load only when the valley opens (already `later`).
- Acceptance: `orc see --level low --scene hab_spawn` looks complete; phone records ≥ 30 fps.

### WP10 Custom display font + button plates (1 day)
- **Decision needed**: vendor an OFL-licensed rounded display font (Fredoka or Baloo 2 SemiBold) in
  `game/assets/fonts/` with its `OFL.txt` and a `CREDITS.md` line; `about().font("fonts/Fredoka.ttf")`;
  check text widths at 20:9 (the kit does not know custom widths exactly). Adds ~100–200 KB to
  startup. If the user prefers no third-party font, keep `letters.ttf` and only enlarge titles.
- Button plates: `tools/assets/render-ui-art.mjs` (like `render-album-art.mjs`, ORC headless Chrome
  → PNG) renders glossy rounded plates and circular button rims (pink, green, gold, white, blue)
  ~20 KB each; `ui_button` draws plate via `Words.image` then text. Keep kit boxes for secondary
  chips.
- Acceptance: pick / build / built / album / habitat shots show the new typography and plates;
  `orc check` 0 hints incl. icons/images rules; startup growth < 0.4 MB.

---

## Later (not in this plan)
- Dino resculpt with `orc make` (species by species) — own art, low tris, phone-safe.
- Extra content: more dinos, second habitat area, daily sticker, garden mode, photo album pages.
- Visual regression CI job running `orc see --compare` against `docs/shots/baseline`.

## Order and effort

| order | WP | what | effort |
|---|---|---|---|
| 1 | WP1 | playroom `orc make` stage set (table, wall, posters, bunting, blocks, tool pad) | 2 d |
| 2 | WP2 | UI tokens + motion (release pop, pip pop, slides, fades, hover) | 1.5–2 d |
| 3 | WP3 | onboarding hints, settings sheet, music/sound toggles, empty states | 1–1.5 d |
| 4 | WP4 | playroom/valley lighting + dino gloss + contact shadows, compared to Clay shot | 0.5–1 d |
| 5 | WP5 | valley terrain palette bands, water/underwater, level-based grid | 1 d |
| 6 | WP6 | foliage silhouettes, flowers/reeds/lilies, five `orc make` hero props | 2 d |
| 7 | WP7 | creature contact shadows, step dust/splash, star sparkle, polaroid flourish | 1 d |
| 8 | WP8 | phone test on ASUS (needs user, `?stats` fps) | 0.5 d |
| 9 | WP9 | low/medium/high valley LOD per phone data | 1–1.5 d |
| 10 | WP10 | OFL display font (if approved) + rendered button plates | 1 d |

Total ≈ 11–13 working days in four passes; after each pass: plays, shots, report
(`docs/polish-pass2.md`, ...), commit, push, live check.

## What is needed from the user before starting
1. Go-ahead for pass 2 (WP1–WP4).
2. Font decision for WP10: approve an OFL font (Fredoka / Baloo 2) or stay with the built-in font.
3. A few minutes with the ASUS ROG Phone 3 when WP8 comes up (open `?stats`, read fps).
