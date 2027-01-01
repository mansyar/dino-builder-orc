# Quality pass 4 — WP9 level of detail, WP10 painted button plates

Date: 2027-01-01. Scope: the last two work packages of `docs/polish-plan.md` (WP8, the ASUS phone test, is
still the user's to finish — only the menu reading exists so far: 74.9 fps, medium, 118.5 MB).

## WP9 — level of detail by quality level

The valley's own meshes and butterflies now follow the quality level ORC passes to `meshes(level)` (0 low,
1 medium, 2 high):

| What | low (0) | medium (1) | high (2) |
|---|---|---|---|
| Terrain grid (`build_terrain`) | 48 segs | 80 segs | 96 segs |
| Grass tufts (`soft_keep`) | ~34% | ~78% | 100% |
| Flowers | ~45% | ~82% | 100% |
| Ferns, mushrooms | ~55% | ~90% | 100% |
| Reeds, lily pads, seaweed, bushes | ~70% | ~95% | 100% |
| Trees farther than 46 m | ~55% | ~82% | 100% |
| Trees inside 46 m, small hard props, clouds | 100% | 100% | 100% |
| Butterflies (`draw_butterflies`) | none | 6 of 10 spots | 10 of 10 spots |

Every kept/skipped plant is chosen by `hash01(prop index, kind)` in `game/game/hab_world.blood` (`soft_keep`),
so the same valley keeps the same plants on every run and on every device. Gameplay (ground height, colliders,
place names, prop positions) is unchanged.

Measured with `orc see --scene ... --level ... --inspect --json` (software renderer):

| Scene | low | medium | high |
|---|---|---|---|
| `hab_spawn` | 63 draws / **382,153** tris | 119 / **943,262** | 142 / **1,500,116** |
| `hab_forest` | 44 / **219,755** | — | — |
| `hab_lake` | 46 / **234,571** | — | — |

Before pass 4: `hab_spawn` medium 954,774, `hab_forest` 524,210, `hab_lake` 646,594. Medium only lost about 1%
(grass and flowers are cheap; the bulk is the Clay dinos and shadow passes), while **low is 2.5x lighter**
(382k vs 943k), which is the level a phone should pick if the user chooses low or lets ORC drop to it.

Screens: `docs/q4-hab_spawn.png` (medium), `docs/q4-hab_spawn-low.png`, `docs/q4-hab_forest-low.png`,
`docs/q4-hab_lake-low.png`. The low valley still reads as the full place: signpost, lake, trees, clouds, dinos.

## WP10 — painted button plates

`tools/assets/render-ui-art.mjs` paints 8 glossy rounded plates with ORC's headless Chrome into
`game/assets/art/ui/` (`plate_white/pink/green/yellow/orange/rose/blue/grey.png`, 192x96, gradient face, gloss
highlight, darker lower lip; 8 files, ~20.8 KB total).

- `game/game/build.blood`: `plate_file(face)` maps button faces to plates, `wears_plate(face, w, h)` picks the
  image only for wide buttons (`w >= h * 1.9`: BUILD!, TAKE APART, ALL DONE, EXPLORE!, `< DINOS`, TURN); square
  arrow buttons keep their round boxes. `button()` draws the plate in its normal state; pressed buttons keep the
  darker flat face and sink so the press still reads clearly.
- `game/game/ui.blood`: `button_mid_g` uses the same plate rule for the settings buttons (MUSIC/SOUNDS/HOW TO
  PLAY/CLOSE/BACK).
- `tools/assets/clay-dinos.mjs` credits template gained the `assets/art/ui/` line; `game/CREDITS.md` regenerated.

Screens: `docs/q4-pick.png` (pink BUILD!, grey EXPLORE!), `docs/q4-built.png` (yellow TAKE APART, green ALL DONE,
green EXPLORE!), `docs/q4-settings.png`.

## Numbers

| Check | Result |
|---|---|
| `orc check --json` | PASS, exit 0, 0 problems, 0 hints (rules, engine, types, build, sounds, picture, scenes, 6 unit tests, 23 plays) |
| `orc publish --out ../publish --json` | PASS; total **10,999,409 B**, startup **3,523,667 B**, firstVisit **6,892,552 B** |
| PWA wrapper | build **8a50689eef4c**; shell 27 files / 2,447,577 B; assets 127 files / 9,485,196 B; index 25,124 B |
| `tools/pwa/smoke.mjs` | PASS, **21/21** checks (19 + the two portrait/landscape rotate-hint checks) |
| `guard.mjs --built publish` | 155 built files, nothing private found (private words list absent) |
| publish/ folder | 155 files, 11,936,392 B |

Publish grew ~30 KB over pass 3 (10,969,159 -> 10,999,409 B) because of the 8 plates and the credits line; only
~1 KB of that lands in startup (plates load when a screen first draws them).

## What is still open

- WP8 phone test in the valley (fps on medium and high with `?stats`, pad/ring/button feel, polaroid, offline
  launch) — checklist rows in `docs/phone-test.md`.
- Underwater murk (ORC's own sea treatment), playroom floor and far room still kit boxes.
- Dino resculpt (the Clay dino GLBs stay until then) — it remains the main triangle and fidelity lever.

## Reproduce

```sh
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --level low --inspect --json
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --out ../docs/q4-hab_spawn.png
node ../engine/orc-blood/cli/orc.mjs see --out ../docs/q4-pick.png
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/assets/render-ui-art.mjs --json
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

Evidence: `docs/evidence/q4-check.json`, `q4-publish.json`, `q4-pwa.json`, `q4-smoke.json`; screens `docs/q4-*.png`.
