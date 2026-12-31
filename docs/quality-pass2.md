# Quality pass 2 - playroom orc make stage, UI motion, onboarding + settings, lighting

Date: 2026-01-01. Plan: [polish-plan.md](polish-plan.md) (Pass 2 = WP1-WP4). Baseline shots before this pass: `docs/shots/baseline/`.
Applies the user's decisions: Clay dino GLBs stay for now (resculpt later), music made with ORC tools, phone target "smooth and playable".

## Status

| check | result |
|---|---|
| `orc check --json` | PASS, exit 0, 0 problems, 0 hints (rules, engine, types, build, sounds, picture, scenes, 6 unit tests, 22 plays) |
| `orc publish --out ../publish --json` | PASS, 9,427,789 B total, startup 3,512,803 B (38 files), firstVisit 5,759,095 B |
| `tools/pwa/pwa.mjs --json` | PASS, build `eb20cf6b4dd7`, shell 27 files 2,434,730 B, assets 114 files 7,925,334 B, index 22,852 B |
| `tools/pwa/smoke.mjs --json` | PASS 19/19 |
| `guard.mjs --built publish` | 142 built files, nothing private found (private words list absent) |
| publish folder after PWA | 142 files, 10,363,683 B |

Previous pass 1: 8,494,455 B publish / 2,894,972 B startup / 33 startup files / build `7b52590f1a16`. Startup grew by 0.62 MB: the Fredoka font (159 KB) + OFL text and six new eager playroom props (wall, table, two posters, bunting) plus the gear/HUD code; build-table-only props (blocks, low block, toolpad) are in `MAY_COME_LATER` and do not touch startup.

## WP1 - ORC `orc make` playroom stage set

Eight new `game/models/playroom_*.blood` formulas, built with `tools/assets/make-all.mjs` (budgets per model), are now drawn instead of the kit boxes. Only the floor and the room beyond the wall stay kit shapes.

| model | file | triangles | picture | bytes | drawn where |
|---|---|---|---|---|---|
| `playroom_table.blood` | `assets/playroom_table.glb` | 12,000 | 1024 | 413,372 | pick + build (eager) |
| `playroom_wall.blood` | `assets/playroom_wall.glb` | 10,000 | 1024 | 308,796 | pick + build (eager) |
| `playroom_poster_a.blood` | `assets/playroom_poster_a.glb` | 2,500 | 512 | 85,688 | pick + build (eager) |
| `playroom_poster_b.blood` | `assets/playroom_poster_b.glb` | 2,500 | 512 | 85,124 | pick + build (eager) |
| `playroom_bunting.blood` | `assets/playroom_bunting.glb` | 2,000 | 512 | 85,572 | pick + build (eager) |
| `playroom_blocks.blood` | `assets/playroom_blocks.glb` | 3,500 | 512 | 113,848 | build table only (later) |
| `playroom_block_low.blood` | `assets/playroom_block_low.glb` | 1,500 | 512 | 61,612 | build table only (later) |
| `playroom_toolpad.blood` | `assets/playroom_toolpad.glb` | 3,000 | 512 | 123,588 | build table only (later) |

Together with the pass 1 props (mat 6,000 @1024, topiary 4,000 @512, crayon cup 3,000 @512, pencil 2,500 @512) and `screw` / `screwdriver` / `wrench`, the game now has **15 orc make props** (2,544,524 B) beside the 63 Clay-derived dino part GLBs. `clay-dinos.mjs` emits `MODEL_WALL`, `MODEL_TABLE`, `MODEL_POSTER_A/B`, `MODEL_BUNTING`, `MODEL_BLOCKS`, `MODEL_BLOCK_LOW`, `MODEL_TOOLPAD`; eager models = 19 (trike 7 parts + 12 props), later = 59 (3 build-table props + the other 8 dinos). Tools rest on the made tool pad at y 0.03.

What the made pieces carry: oak table top with plank seams and apron, painted beadboard wainscot + starry wallpaper + baseboard, a framed sun-and-dino poster and a rainbow poster, a sagging cord with seven polka/striped pennants, alphabet-style toy blocks (ring, star, wavy stripe, tinted by `Thing.color`), and a canvas tool pad with a painted screwdriver and wrench and a stitched border.

## WP2 - UI tokens and motion

- New shared file `game/game/ui.blood`: colour tokens (`U_INK`, `U_PILL`, `U_EDGE`, `U_PINK`, `U_GREEN`, `U_YELLOW`, `U_ORANGE`, `U_ROSE`, `U_BLUE`, `U_GREY` + darker pairs), `btn_over` / `ptr_hover`, `draw_gear_button`, `button_mid_g`, `ui_overlay` (tap ripple + white fade).
- Pointer tracking on `Play`: `ptr_x`, `ptr_y`, `ptr_down_prev`, `ptr_move`. Releasing a press leaves a 0.24 s white ripple at the touch point on every screen.
- Button press already sank and darkened (pass 1); now **desktop hover**: when the pointer has moved in the last 2.5 s (mouse only) a button gets a soft white halo (+2 units); a resting touch never glows.
- Pips in the build HUD pop (1.55x, 0.28 s ease-out) on the screw that just tightened or loosened (`pip_pulse`, `pip_idx`).
- Picking a new dino slides it in from the side it came from (`pick_slide`, `pick_dir`, 0.28 s ease-out on an eased y offset), while the sprite still pops.
- Dino Book: opening and every page turn flash the paper with a soft white glow that clears in 0.22 s (`album_anim`).
- Entering and leaving Dino Valley fades from white (`white` 1 -> 0 over 0.5 s, eased, drawn last by `ui_overlay`).
- Celebrate: the camera leans 9% toward the toy while RAWR builds and eases back before ALL DONE, and the sticker stamp also drops a gold sparkle burst and a ring pulse on the mat.
- Valley toasts slide in from above (pass 1) and now sit on the new font.

## WP3 - onboarding, settings and empty state

- **One-time hints** saved in the game save (`learned_drag`, `learned_screw`, `learned_build`, `learned_take`): build-table hint switches from "Drag a part from the mat onto your dino." to "Hold a tool on a wiggly screw until it stops wiggling." to "Tighten every screw! TURN shows the other side." and finally the full sentence; the take-apart hint starts as "Hold a tool on a screw to take the part off." Hints are set the first time a drag snaps, a screw tightens, the celebration starts, or a screw loosens.
- **Empty state**: EXPLORE! is drawn grey on the pick screen while no dino is built; tapping it shakes nothing, it shows a 1.9 s toast-pill "Build a dino first! Then explore the valley." (`nudge_t`). To make room it now sits bottom-right at x 40, y 3, 38x11 (it used to overlap the ">" arrow when enabled - that overlap was hidden while the button was invisible). The built screen EXPLORE! stays at Bottom 0, 46 (top of the button row).
- **Settings gear** (round white menu disc, bottom-right of pick, built and settings screens): opens a cream sheet over a dimmed picture with **MUSIC ON/OFF**, **SOUNDS ON/OFF**, **HOW TO PLAY** (7 short lines, including "Phone: Chrome menu, then Add to Home screen."), **CLOSE**. Softer music stops cleanly; sounds mute Sfx and Ambient channels; both flags and all learned hints survive save/load (`album.blood` `save_progress` / `load_progress`). `BOOK`/`B` also closes the sheet.
- New mode `MODE_SETTINGS = 7`; new numbers: `settings`, `settings_page`, `music`, `sounds`, `learned_drag/screw/build/take`, `sliding`, `nudge`.

## WP4 - lighting and dino shading

- Playroom: exposure 1.14 (build/take-apart 1.10, celebrate 1.16 for the push-in), bloom 0.5 (build 0.42, celebrate 0.58), shade 0.58, plus a third cool rim lamp (4.2, 3.8, -2.4, 0xD2EBFF, reach 9, 0.20) beside the two pass-1 studio lamps. Three lamps of the 12-lamp medium cap.
- Contact shadows are now two soft ellipses: a wide pale pool (`0xE6D2B0`, 1.72x1.32) and a tighter core (`0xEBD9BA`, 1.30x0.98), both following hops and the pick slide.
- Valley: exposure 1.18, bloom 0.45, shade 0.48, vivid 0.25, `CloudShade { much: 0.30, dark: 0.5 }`, drifting pollen motes (42), underwater plankton motes (36); underwater keeps its own dimmer, hazier recipe with the blur the engine's sea gives. No `calm` flag was changed.
- Font: **Fredoka** variable font (`game/assets/fonts/Fredoka.ttf`, 159,184 B, weight 600 via `About.font("fonts/Fredoka.ttf")`) with `game/assets/fonts/OFL.txt`; credited in `CREDITS.md` as OFL-1.1 by Milena Brandao and Hafontia / Google Fonts. Every word in the game (playroom, build table, Dino Book, valley, toasts, settings) now draws in Fredoka instead of the engine's Barlow-like Letters. Word icons, badges and portraits remain PNGs.

## Screens after pass 2 (1280x720, `orc see`)

| shot | scene | draws | triangles | things seen / total |
|---|---|---|---|---|
| `docs/q2-pick.png` | pick (Triceratops) | 91 | 448,981 | 25 / 26 |
| `docs/q2-build.png` | `plays/build-basic.play --at 2.5s` | 108 | 488,065 | 26 / 29 |
| `docs/q2-built.png` | `--scene built_demo` | 91 | 438,973 | 25 / 26 |
| `docs/q2-album.png` | `--scene album_demo` | 91 | 438,973 | 25 / 26 |
| `docs/q2-settings.png` | `plays/settings.play --at 0.1s` | 92 | 440,125 | 25 / 26 |
| `docs/q2-howto.png` | `plays/settings.play --at 0.34s` | 92 | 440,125 | 25 / 26 |
| `docs/q2-hab_spawn.png` | `--scene hab_spawn` | 99 | 958,266 | 85 / 142 |
| `docs/q2-hab_lake.png` | `--scene hab_lake` | 69 | 668,566 | 30 / 148 |
| `docs/q2-hab_under.png` | `--scene hab_under` | 46 | 373,021 | 5 / 142 |
| `docs/q2-hab_mobs.png` | `--scene hab_mobs` | 246 | 2,645,944 | 126 / 240 |

Pass 1 for comparison: pick 73 draws / 336,045 tris. The pick room grew because the made wall, table, posters and bunting carry real relief geometry.

## New plays

- `plays/settings.play` - built_demo, gear tap, verify music toggled, sounds toggled, How to play page and back, close to built screen.
- `plays/onboard.play` - the EXPLORE! nudge on an empty collection, then a build-table head drag that retires the drag hint.
- `game/game/album_tests.blood`: new unit test "settings and learned hints survive a save and load".

## What still differs from Clay / what is next

- Pass 2 did not do the terrain palette, foliage silhouettes, hero valley props, creature contact shadows, LOD or phone test (Pass 3-4 in `polish-plan.md`).
- Valley scenes are still 0.37-2.65 M triangles (no level-based LOD yet): `meshes(_level)` still ignores the level; Pass 4 WP9.
- Underwater remains the engine's blurred sea approximation.
- The Dino Book/room word sizes were kept; Fredoka is slightly wider, checked on every shot and no text clips.
- Live Pages build updates when this commit is pushed; then the phone test (below).

## Phone test - ASUS ROG Phone 3 (Android 12, Adreno 650)

The moto g55 5G cannot run the game (Chrome's WebGPU blocklist needs Android 16+ on PowerVR). The ASUS returned a WebGPU adapter in `gpu-check.html`; this is the run-through for the ASUS:

1. Wait for GitHub Pages to deploy this commit (Actions green), then on the phone open **https://mansyar.github.io/dino-builder-orc/** in Chrome (fresh tab; if an old installed copy exists, uninstall it first).
2. Chrome menu (three dots) -> **Install app** / **Add to Home screen**. Launch from the home-screen icon.
3. Fill in `docs/phone-test.md` while you go (numbers from the stats overlay):

| # | check | how | what to write down |
|---|---|---|---|
| 1 | standalone + fullscreen + landscape | icon opens without browser bars; tap once if the bars remain | yes/no, landscape yes/no |
| 2 | first playable time | cold launch on Wi-Fi; stopwatch to first dino on screen | seconds |
| 3 | pick + BUILD + drag | drag 6 parts, hold a screw with the right tool, finish, sticker, TAKE APART | anything that fails to respond |
| 4 | valley walk | EXPLORE!, pad + drag to look, JUMP, hold DIVE, camera, PET/THROW!/FEED | pad feel, lag |
| 5 | fps | open `https://mansyar.github.io/dino-builder-orc/?stats` in Chrome and repeat: pick, build table, valley at spawn, valley with all 9 dinos (`hab_mobs` is not reachable by URL; judge valley after building several) | fps per scene, engine level shown |
| 6 | offline launch | turn on Airplane mode, close the installed app, open it again | does it open and play? |
| 7 | music/sounds + settings | gear -> toggle MUSIC and SOUNDS off/on | does each toggle work and stay |
| 8 | gamepad (optional) | pair a controller, left stick + A/B | recognised? |

Send back the filled table; anything red goes into Pass 4 WP8/WP9 (level LOD and caps).

## Reproduce

```sh
# from workspace root
node tools/assets/make-all.mjs --json            # 15 orc make props (playroom + tools + screw)
node tools/assets/clay-dinos.mjs --json          # rig_data.blood + CREDITS.md + Clay part GLBs
cd game
node ../engine/orc-blood/cli/orc.mjs check --json
node ../engine/orc-blood/cli/orc.mjs see --out ../docs/q2-pick.png
node ../engine/orc-blood/cli/orc.mjs see plays/build-basic.play --at 2.5s --out ../docs/q2-build.png
node ../engine/orc-blood/cli/orc.mjs see --scene built_demo --out ../docs/q2-built.png
node ../engine/orc-blood/cli/orc.mjs see --scene album_demo --out ../docs/q2-album.png
node ../engine/orc-blood/cli/orc.mjs see plays/settings.play --at 0.1s --out ../docs/q2-settings.png
node ../engine/orc-blood/cli/orc.mjs see plays/settings.play --at 0.34s --out ../docs/q2-howto.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_spawn --out ../docs/q2-hab_spawn.png
node ../engine/orc-blood/cli/orc.mjs see --scene hab_mobs --out ../docs/q2-hab_mobs.png
node ../engine/orc-blood/cli/orc.mjs publish --out ../publish --json
cd ..
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
node engine/orc-blood/tools/guard.mjs --built publish
```

Evidence: `docs/evidence/q2-check.json`, `q2-publish.json`, `q2-pwa.json`, `q2-smoke.json`, `q2-dinos.json`.
