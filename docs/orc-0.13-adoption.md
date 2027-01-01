# ORC BLOOD 0.13.0: upgrade and feature adoption

Date: 2027-01-02. Engine clone at `D:\Projects\orc-blood` checked out at tag **v0.13.0** (`22025079cc7e`, 2027-01-01, Blood 0.0.29, 413 commits after 0.12.0). `doctor --install` fetched Blood 0.0.29, PASS. `orc upgrade --yes` in the project root: **pass, exit 0, 0 problems** (engine 53 files changed, plus `AGENTS.md`, `package.lock`, `workspace.blood`). The upgraded game passed `orc check` with 0 problems / 0 hints before any feature work.

Breaking changes checked against the game (CHANGELOG 0.13.0): Blood 0.0.29 syntax (`pub`/`priv` in `impl`, generic `Vec.filled`) - our code already follows the new rules or was unaffected; exhaustive `kit.Shape`/`kit.Stuff` matches - we do not match on those enums; two-legged figure hand change - no figures; picture changes (plain stone, weathered limestone, wood grain, low-level lighting) - our props are `orc make` models and own meshes, the playroom/valley pictures were re-inspected.

## Adopted features

| Feature | Where | What it does |
|---|---|---|
| `fn pools() -> bool { true }` | `game/game.blood` | unlocks the 0.13 sea effects below |
| `Sea.surf: 0.35` | `game/habitat.blood` `draw_habitat` | waves run up the sand and leave foam/lace along the lake shore |
| `Sea.caustics: 0.75` | same | moving nets of sunlight on the shallow lake bed and nearby walls |
| `fn soft_shadows() -> bool { true }` + `size: 0.22` casting lamp | `game/game.blood` gate and studio light | on **high** only, the warm key lamp (`casts: true`, `size: 0.22`, `clear: 0.35`) throws a soft shadow; medium and low keep the plain lamps so phones stay smooth |
| `fn depth_of_field() -> bool { true }` + `p.sharp_at = 3.55` | gates + playroom `draw` | pick / built / celebrate screens are macro shots: the toy stays sharp, the playroom behind it goes softly out of focus (HUD words stay crisp) |
| `Words.fit(size, max_wide, text)` | name pill in `pick_hud` / `show_hud`, Dino Book name | long dino names (`Parasaurolophus`) are trimmed to fit the 46-unit pill / 40-unit book column instead of overflowing |
| `Picture.arrow_to(kit.ArrowTo { .. })` | `star_arrow` in `habitat.blood` | a gold arrow at the picture edge points to the nearest star still missing whenever it is out of view (hidden when it is in view; works behind the camera) |
| `orc publish --max-bytes 14000000` | `.github/workflows/pages.yml` | CI fails if the published folder grows beyond 14 MB (today 12.13 MB) |
| Engine 0.13 rendering and runner | engine upgrade | 0.13 shadow map trimming, half-cost SSAO on medium/high, low-level lighting fixes, smaller `game.wasm` / runner, Android WebGPU compatibility mode for Chrome 146+ |

### Sea.below: tried, not kept

`Sea.below: true` (0.13's see-the-sea-from-below mode) was tried first. In our lake, with the `hab_under` scene camera 1 m under water, the 0.13 below-water surface shader covered the whole view with a flat teal sheet (no lake bed, no coral, no seaweed), both with the old underwater overrides and with haze 0. With `below: false` the underwater view stays as before: blurred blue lake with the lake bed, coral, seaweed and shoreline visible, plus the 0.13 surf and caustics on the surface. So `below` is left off and the underwater look keeps the teal sky/horizon + close haze overrides. The `pools()` gate stays on because `surf` and `caustics` need it.

### Wear, breaks, swim fluid, other 0.13 modules

- `wears()` / `p.wear` / `kit.worn`: only ages procedural `kit.Stuff` surfaces (plain boxes, stone, brick, wood, plaster). Dino Builder's playroom and valley are `orc make` models with baked pictures and painted own meshes, plus one plain floor box; there is nothing visible to age yet. Left off on purpose; it becomes interesting if a later pass adds stone/wood kit boxes or weathered walls.
- `breaks()` / `orc crack` / `kit.wreck`: no destructible props in the game yet.
- `kit.Swim`, `kit.Fluid`: our swim/dive is custom and already tested by `plays/swim.play`; the fluid module is a possible later refactor, not needed now.
- `kit.Slider` for a volume slider, `kit.Hint` boxes, `kit.States`/`Patrol`, `kit.Frames`, `kit.Damp`, `kit.Tween`, `kit.Menu`, `kit.Layout`, `soft shadows` on more lamps, `depth_of_field` in the valley, `Picture.label`: available in the engine docs; not needed for this pass.
- Not adopted because they do not fit the game: boats, mounts, drones, gliders, jetpacks, mirrors/refraction, thermal/highlights, wreck/crack, rope/cloth, checkpoints, tile nets/routes, talk/voice, key-repeat, phrases.
- Tooling hints worth remembering: `orc model --measure --max-triangles N`, `orc see --compare --tile-threshold N`, `orc see --unseen / --left-out / --whole`, `orc open --seed N`, `orc play --auto --seeds`, `window.orcStats({ slowFrames: true })` for the `?stats` phone test, `orc help <look name>`.

## Numbers (same game, before and after)

| | 0.12.0 (resculpted T-Rex) | 0.13.0 + adopted features |
|---|---|---|
| `orc check` | PASS, 0 hints, 30 checks | PASS, 0 hints, 30 checks (23 plays, 6 unit tests) |
| pick screen (medium, `plays/trex.play`) | 77 draws / 455,409 tris | 81 draws / 455,413 tris |
| pick screen high (soft lamp shadow) | - | 118 draws / 739,479 tris |
| pick screen low | - | 70 draws / 430,449 tris |
| `hab_spawn` medium | 100 draws / 839,431 tris (low: 87 / 671,588) | same (studio lamps are playroom only) |
| `hab_under` | 42 draws / 182,835 tris | 41 draws / 182,834 tris |
| publish total | 12,162,988 B | **12,132,475 B** |
| publish startup | 3,376,364 B | **3,344,076 B** |
| firstVisit | 7,333,618 B (varies 7.3-8.2 MB per run) | 6,740,093 B |
| PWA build hash | `0f3134ccf020` | `95951bded39f` |
| PWA shell | 32 files / 2,304,227 B | 32 files / 2,273,714 B |
| PWA assets | 127 files / 10,792,125 B | 127 files / 10,792,125 B |
| PWA index.html | 27,017 B | 27,082 B |
| smoke test | 21/21 | 21/21 |
| guard --built publish | 160 files clean | 160 files clean |

Medium stays at the 0.12 cost (the soft-shadow lamp only runs on high); low is slightly more triangles than 0.12 because 0.13's low level now lights all things it sends.

## Screenshots

- `docs/v13-pick.png` - medium pick screen: T-Rex sharp, playroom softly blurred by depth of field, HUD crisp.
- `docs/v13-pick-high.png` - high: the same with the soft cast shadow from the warm key lamp.
- `docs/v13-pick-low.png` - low.
- `docs/v13-lake.png` - the lake with 0.13 surf foam along the shore and the gold star-guide arrow at the left edge.
- `docs/v13-spawn.png`, `docs/v13-spawn-low.png` - valley spawn medium / low.
- `docs/v13-under5.png` - underwater view with `below: false` (blurred blue lake, lake bed and plants visible), and the earlier failed trial `docs/v13-under2.png` (flat teal with `below: true`).
- `docs/v13-album.png`, `docs/v13-build.png` - Dino Book (fitted name) and build table on 0.13.

## Reproduce

```powershell
cd D:\Projects\orc-blood; git checkout v0.13.0
cd D:\Projects\dino-builder-orc; node ..\orc-blood\cli\orc.mjs doctor --install
node ..\orc-blood\cli\orc.mjs upgrade --yes --json
node ..\orc-blood\cli\orc.mjs check --json
node ..\orc-blood\cli\orc.mjs see plays/trex.play --out docs\v13-pick.png
node ..\orc-blood\cli\orc.mjs see plays/trex.play --level high --out docs\v13-pick-high.png
node ..\orc-blood\cli\orc.mjs see --scene hab_lake --out docs\v13-lake.png
node ..\orc-blood\cli\orc.mjs see --scene hab_under --out docs\v13-under5.png
node ..\orc-blood\cli\orc.mjs publish --out publish --json
node tools\pwa\pwa.mjs --json
node tools\pwa\smoke.mjs --json
node ..\orc-blood\tools\guard.mjs --built publish
```

Evidence: `docs/evidence/v13-check.json`, `docs/evidence/v13-publish.json`, `docs/evidence/v13-pwa.json`, `docs/evidence/v13-smoke.json`.
