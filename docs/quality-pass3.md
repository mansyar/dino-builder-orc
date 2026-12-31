# Quality pass 3 - valley terrain, foliage, hero props, valley life and the photo moment

Status: **done**. `orc check --json` PASS, exit 0, 0 problems, 0 hints (rules, engine, types, build, sounds,
picture, scenes, 6 unit tests, 23 plays). Publish 10,969,159 B (startup 3,522,546 B), PWA build `24b4cd7e85f6`,
smoke 19/19, guard 147 built files clean. Plan: [polish-plan.md](polish-plan.md) (Pass 3 = WP5-WP7).

## WP5 - terrain, lake and sea

- `game/game/hab_world.blood`: `terrain_colour` rewritten as painted bands with soft, noise-broken edges:
  - meadow: three greens (rich `0x5EA255`, warm `0x85BC61`, sunlit `0xA6C86C`) broken up by three noise fields plus
    darker clover patches (`0x6FAE5C`), then a faint overall tone shift (`0.97..1.02`);
  - forest floor: moss `0x518D51` to loam `0x7B8559` nearer the middle, stronger where the canopy is;
  - footpaths: a worn warm core (`0xBEB385` to `0xDCC79C`) with soft edges fading out across 3.6 m of grass (dry land only);
  - rim hills: `0x68A661` to `0x93BF75` on the raised ground round the valley;
  - rock on steep slopes with horizontal strata (`0x9E9C93` to `0xC1BCB1`);
  - beach: dry sand `0xE6D6A9` fading into darker wet sand `0xB7A882` at the waterline, with drift-tone streaks;
  - lake bed: pale sand `0xC9C39E` in the shallows, teal `0x5FA0A6` to deep `0x2E6F8E` in the deep water, a hint of algae.
- `build_terrain(segs)` is now parameterised and `build_valley_meshes(level)` picks the grid from the quality level:
  **low 48 / medium 80 / high 96** segments (was always 96). At medium the terrain is 12,800 triangles instead of
  18,432. `ground_h`, the layout and the colliders are untouched, so play is identical on every level.
- Sea tuned: colour `0x0F7AA8`, `waves: 0.30`, `clear: 3.2`, `foam: 1.0`. Underwater recipe unchanged.

## WP6 - foliage and the five `orc make` valley hero props

Foliage (still cheap painted own-mesh geometry in `hab_world.blood`):

- trees get a flared root foot (`add_cyl` skirt) below the trunk; pines keep 4 tiers (the extra spire was removed to
  save triangles); birches carry dark bark flecks up the white trunk; round, birch and blossom canopies get a sunlit
  crown blob (blossom crown `0xFBD7E2`, birch `0xB6DA84`, round `0x84C066`) on top of the existing lobes;
- flowers now have a darker under-ring, four rounded petals (each mixed toward white a little differently) and a
  golden eye; lily pads gained a side leaf and blossom on every second pad (pink/white petals + yellow centre);
  cattail reeds continue on every other stalk; grass tufts use 5 blades (was 6) for the triangle budget.

Hero props, authored with `orc make` (`game/models/nature_*.blood`, `namespace models`, 4,500-tri budget style,
single material, 512 pictures, 0 problems / 0 hints from `orc model --measure`):

| model | struct | triangles | bytes | what it is |
|---|---|---|---|---|
| `nature_arch.glb` | `NatureArch` | 2,600 | 470,948 | two pillars of stacked block stones + 7 wedge stones and a proud keystone, mossy tops, strata |
| `nature_signpost.glb` | `NatureSignpost` | 2,000 | 324,524 | wooden post with flared foot, two arrow boards pointing opposite ways, white chevron, painted berry mark, nails |
| `nature_dock.glb` | `NatureDock` | 1,800 | 300,280 | 8 planks of varying length on 2 stringers, 4 posts (two long lake-end), rope rings and slung rope rail, wet mossy feet |
| `nature_log.glb` | `NatureLog` | 1,800 | 242,040 | fallen log with furrowed bark, sawn growth-ring ends, a broken stub branch and a moss patch on top |
| `nature_rock.glb` | `NatureRock` | 1,000 | 282,856 | faceted boulder: main block, cap block, two shoulder stones, fissures, sunlit faces and moss |

- `build_hard` no longer builds big rocks, logs, dock, signpost or arch; `add_rock` is the small stone only.
- `habitat.blood` gains `draw_hero_props(mut p, g)`: loops `g.props`, maps `P_STONE_ARCH/P_SIGNPOST/P_DOCK/P_LOG/P_ROCK_BIG`
  to `MODEL_N_ARCH/SIGN/DOCK/LOG/ROCK` from `rig_data.blood`, draws `.Model` things with `turn: along_y(pr.ry)`,
  `size: s`, arch sunk 0.12, log 0.02. Props farther than 120 m are culled; only those within 30 m cast shadows.
- `tools/assets/clay-dinos.mjs`: `PROPS` gained the 5 `nature_*` files at the end (so they are **later** models, loaded
  when the valley opens: 83 models, eager 19, later 64), emits `MODEL_N_*` constants and credits the five formulas.
  `tools/assets/make-all.mjs`: budgets `nature_arch` 2,600, `nature_signpost` 2,000, `nature_dock` 1,800,
  `nature_log` 1,800, `nature_rock` 1,000 (all @512).

Triangle budget pass (first pass-3 build was heavier than pass 2; trimmed until under it):

- clouds went from 3 kit `.Ball` shapes each (760 tris per ball) to one painted own cloud mesh (`M_CLOUD`, ~170 tris)
  drawn as `.Own(M_CLOUD)`, drifting as before;
- hero prop budgets were tuned down (started at 4,500 each) and shadows are only cast within 30 m;
- terrain medium 80 segments, pine spire dropped, grass 5 blades, flower centre 4 sides/2 rings, petals 3 sides/1 ring.

| scene (1280x720, `orc see`) | pass 2 draws / tris | pass 3 final draws / tris | vs pass 2 |
|---|---|---|---|
| `hab_spawn` | 99 / 958,266 | 119 / 954,774 | -0.4 % |
| `hab_lake` | 69 / 668,566 | 84 / 646,594 | -3.3 % |
| `hab_under` | 46 / 373,021 | 54 / 346,729 | -7.0 % |
| `hab_mobs` | 246 / 2,645,944 | 264 / 2,624,672 | -0.8 % |
| `hab_arch` | (first pass-3 build 679,750) | 76 / 522,066 | -23 % vs first build |
| `hab_forest` | (first pass-3 build 698,334) | 73 / 524,210 | -25 % vs first build |
| `hab_swim` | (first pass-3 build 663,500) | 63 / 435,456 | -34 % vs first build |

The pass-3 goal of <= 850,000 triangles at `hab_spawn` was **not** reached: the valley scenery itself is now lighter
than in pass 2, but the biggest remaining cost is the Clay dino models (7 parts + 7 screws per creature, drawn again
for shadow passes) and the two mobs already at spawn. Further cuts will come from LOD (Pass 4) and the later dino
resculpt, not from more scenery trimming.

## WP7 - valley life and the photo moment

- **Contact shadows**: a painted own disc `M_SHADOW` (10 triangles, dark centre `0x2C4527` fading to `0x4F7C44`)
  under every non-water dino, scaled from `C_BODY`/`C_SCALE` (air dinos get a smaller ellipse on the ground under
  them). Drawn in `draw_life` before the creatures.
- **Dust puffs**: `Hab` gained `puffs: [Puff; 12]` + `puff_next` and `add_puff(mut g, x, y, z, kind)`; land walkers with
  `speed > 0.30` drop a `PUFF_DUST` every 0.42 s half a body behind them; `draw_life` renders each as
  `p.burst(..., Burst { look: .Dust, count: 5, speed: 0.55, life: 0.95, size: 0.14, colour 0xEADDBF, bright: 0.5,
  falls: -0.25, spread: 0.65 })`.
- **Star spark**: collecting a star also spawns a `PUFF_SPARK` rendered as `Burst { look: .Spark, count: 14,
  speed: 2.8, life: 0.55, size: 0.06, colour 0xFFE46B, bright: 5.0, falls: 2.2, spread: 1.0 }`.
- **Photo flourish**: `capture_photo` now sets `polaroid = 0`, `polaroid_who`, `shutter = 1`, `book_t = 1.25` and says
  the dino's name for 1.25 s (`TOAST_PHOTO`); when `book_t` runs out, toast `TOAST_BOOK` (11) "In your Dino Book!"
  shows for 1.5 s. `hab_hud` draws a white polaroid card (31x37 units x scale) that springs in with `ease_out_back`
  (scale 1.30 -> 1.00, rises 3 units), holding the dino's Dino Book portrait (`art/album_<id>.png`) in a pale-blue
  frame with a caption bar, then fades over the last 0.28 of its 0.95 s; the pink shutter button swells by up to 2.2
  units and relaxes at 3.4/s. Flash overlay unchanged.
- **New play** `game/plays/photo.play` (scene `hab_fresh`): drag the view a hair right onto the Triceratops, tap
  PHOTO -> `photos = 1`, `toast = 3`, `h_yaw < -0.5`; after 80 steps `toast = 11`, `photos = 1`. Passes (6 expects).

## Screens after pass 3 (`orc see`, 1280x720)

| shot | how | draws | triangles | things seen / total |
|---|---|---|---|---|
| `docs/q3-hab_spawn.png` | `--scene hab_spawn` | 119 | 954,774 | 97 / 149 |
| `docs/q3-hab_lake.png` | `--scene hab_lake` | 84 | 646,594 | 33 / 155 |
| `docs/q3-hab_arch.png` | `--scene hab_arch` | 76 | 522,066 | 25 / 155 |
| `docs/q3-hab_forest.png` | `--scene hab_forest` | 73 | 524,210 | 25 / 155 |
| `docs/q3-hab_swim.png` | `--scene hab_swim` | 63 | 435,456 | 20 / 149 |
| `docs/q3-hab_under.png` | `--scene hab_under` | 54 | 346,729 | 10 / 149 |
| `docs/q3-hab_mobs.png` | `--scene hab_mobs` | 264 | 2,624,672 | 135 / 253 |
| `docs/q3-photo-polaroid.png` | `plays/photo.play --at 0.36s` | 119 | 947,958 | - |
| `docs/q3-photo-book.png` | `plays/photo.play --at 1.62s` | 119 | 947,958 | - |
| `docs/q3-life-fetch.png` | `plays/life.play --at 6.2s` | 243 | 2,372,610 | - |
| `docs/q3-life-star.png` | `plays/pack.play --at 3.5s` | 172 | 1,667,022 | - |
| `docs/q3-hero-props.png` | model sheets of the 5 `nature_*` GLBs (contact sheet) | - | - | - |

Looked at: spawn (signpost with painted chevron and berry mark, birch with flecks, new flowers, puffy clouds, new
terrain), arch (mossy stacked stone arch, mushroom, flowers), lake (brighter water with foam edge, reeds, lily pads
with flowers, sand shore, rim pines), mobs (all 9 dinos, contact shadows, new clouds), polaroid (Triceratops portrait
in the card with the "Triceratops photo!" toast), life-star (props in the forest, shadows, PET/THROW!/FEED buttons),
the five hero prop sheets (stone arch, signpost, dock, log with rings, faceted boulder).

## Publish and PWA numbers

| item | value |
|---|---|
| `orc check --json` | PASS, exit 0, 0 problems, 0 hints; 23 plays (22 + `photo.play`), 6 unit tests |
| `orc publish --out ../publish --json` | PASS, exit 0; total **10,969,159 B**; startup **3,522,546 B**; firstVisit **6,883,918 B**; 139 files |
| `node tools/pwa/pwa.mjs --json` | PASS; build **`24b4cd7e85f6`**, cache `dino-builder-24b4cd7e85f6`; shell 27 files 2,445,253 B; assets 119 files 9,456,181 B; index.html 23,741 B |
| `node tools/pwa/smoke.mjs --json` | PASS, 19/19 checks |
| `guard.mjs --built publish` | 147 built files, nothing private found |
| publish folder after PWA | 147 files, **11,905,053 B** |

Startup grew by only ~9.7 kB (same eager set; the 5 `nature_*` GLBs, ~1.62 MB on disk, are later models fetched when
the valley opens).

## What still differs / what is next

- Pass 4: **WP8** phone test on the ASUS ROG Phone 3 with `?stats` (record in `docs/phone-test.md`); **WP9** LOD by
  level (fewer grass/flowers/rim trees on low, no butterflies on low; terrain grid already 48/80/96); **WP10**
  painted button plates (optional).
- Dino resculpt stays deferred (Clay GLBs for now).
- Underwater is still ORC's blurred sea approximation.
- `docs/polish-plan.md` mentions valley triangles target 850k medium; see the note above.

## Reproduce

```sh
node tools/assets/make-all.mjs --only nature_ --json      # 5 hero props, ~60 s
node tools/assets/clay-dinos.mjs --json                   # rig_data.blood + CREDITS.md (83 models)
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --out ../docs/q3-hab_spawn.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_mobs --out ../docs/q3-hab_mobs.png
node ../engine/orc-blood/cli/orc.mjs see plays/photo.play --at 0.36s --out ../docs/q3-photo-polaroid.png
node ../engine/orc-blood/cli/orc.mjs see plays/photo.play --at 1.62s --out ../docs/q3-photo-book.png
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd .. && node tools/pwa/pwa.mjs --json && node tools/pwa/smoke.mjs --json
node tools/assets/contact-sheet.mjs --names nature_arch,nature_signpost,nature_dock,nature_log,nature_rock --out docs/q3-hero-props.png
```

Evidence: `docs/evidence/q3-check.json`, `q3-publish.json`, `q3-pwa.json`, `q3-smoke.json`, `q3-see.json`,
`q3-dinos.json`, `q3-make-nature.json`, `q3-measure-nature.json`.
