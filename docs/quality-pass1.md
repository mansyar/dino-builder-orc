# Quality pass 1 (user decisions: keep Clay dino GLBs for now, ORC-tool music, phone "smooth and playable")

What changed in this pass, with numbers.

## 1. Music (ORC `kit.tempo` tones, no files)
- `game/game/game.blood`: four own sounds `music_bass` (Pass), `music_pluck` (Hit), `music_bell` (Boost), `music_shaker` (Near) as tune tones; channels `.channel("music_bass", .Music)` etc. and `.preload(..)` for each.
- `music_step(mut g, mut s)` runs every step on `kit.tempo(92, 4)` (4 parts, `.beats(1.0)`): 8-bar toy-box loop C major – C, Am, F, G twice; bass on beats 1 and 3, pluck arpeggio on eighths, bell sparkle on the off bar, shaker on quarters. `Play.tempo: kit.Tempo = kit.tempo(MUSIC_BPM, 4)`.
- `orc check` runs the sounds check clean (0 hints).

## 2. UI / UX
- Pointer state on `Play` (`ptr_x`, `ptr_y` in Middle units, `ptr_down` = Mouse0 held) filled from `i.now` every step.
- `btn_hit` / `button_g` (build.blood): every HUD button sinks 0.8 units and darkens while held (BUILD, EXPLORE!, TAKE APART, ALL DONE, `<` `>`, TURN, `< DINOS`, book button, album close/prev/next, habitat discs). Habitat discs get the same press sink through `disc_bot` / `disc_dy`.
- Feedback motion: NEW STICKER! stamps in with a 0.16 s ease-out-back scale (1.35 → 1.0); RAWR! pops in over 0.16 s on pick and celebrate; habitat toasts slide down 0.16 s and fade out over the last 0.25 s.
- Top-right `n / 9 built` sits on a white pill so it stays readable over the poster frames.
- Shot `docs/q1-pick.png`, build table `docs/q1-build.png`.

## 3. Playroom assets (`orc make`)
Four new ORC-made models replace flat kit boxes in `room()`:
- `playroom_mat.glb` (6,000 tris, 1024 picture, 444,496 B): rounded woven slab 8.16 × 0.052 × 4.96 m, painted cream field, tan border, dashed stitching, rings, dots and corner stars.
- `playroom_plant.glb` (4,000 tris, 512, 210,324 B): terracotta pot with rim, soil, trunk and three stacked leafy balls with leaf-bump relief.
- `playroom_cup.glb` (3,000 tris, 512, 145,576 B): blue open cup with three crayons (yellow, pink, green).
- `playroom_pencil.glb` (2,500 tris, 512, 75,556 B): yellow pencil with pink eraser, metal ferrule, wood tip and graphite point.
- `tools/assets/clay-dinos.mjs` declares them as extra eager props (`MODEL_MAT` 10, `MODEL_PLANT` 11, `MODEL_CUP` 12, `MODEL_PENCIL` 13; eager = 14, later = 56); `tools/assets/make-all.mjs` has their budgets; `CREDITS.md` updated.
- Playroom lighting: exposure 1.08 → 1.12, bloom 0.45 → 0.52, shade 0.55 → 0.58 plus two soft `p.lamp` fills (warm key -3.5,3.2,2.6 reach 10 bright 0.45; cool 2.8,2.6,3.0 reach 9 bright 0.30). Contact shadow ellipses (`shaded: false`, 0xEBD9BA) under the pick/built dino and the build-table body.

## 4. Numbers
- `orc check --json` PASS exit 0, 0 problems, 0 hints — 27 checks (5 unit tests + 20 plays).
- `orc see` pick: 73 draws, 336,045 tris (was 61 draws, 290,317). Build table (build-basic at 2.5 s): 82 draws, 337,225 tris. Habitat `hab_spawn`: 98 draws, 958,182 tris (unchanged).
- `orc publish --out ../publish`: PASS, total 8,494,455 B, startup 2,894,972 B (33 files incl. 4 playroom props, trike, screw, tools), firstVisit 5.73–5.90 MB (enabled prefetch timing varies), `leftAlone` icons/manifest/sw/gpu-check.
- `tools/pwa/pwa.mjs`: PASS, build `7b52590f1a16`, shell 27 files 2,425,403 B, assets 104 files 7,001,327 B, index 21,295 B.
- `tools/pwa/smoke.mjs`: PASS 19/19. `guard.mjs --built publish`: 132 files, nothing private. `publish/` 132 files 9,430,349 B.

## 5. Still open for the next quality passes
- Playroom: table top, wall/wainscot/stripes, posters and bunting are still kit boxes; an `orc make` table (wood grain) and printed posters would lift the backdrop most.
- Dino GLBs stay Clay-converted (user decision: resculpt later with `orc make` using the new sculpt notes in `docs/quality-analysis.md`).
- Valley: terrain colour richness, foliage cards, hero props (`orc make` for signpost/arch/dock), phone LOD (64×64 terrain, fewer grass/flowers) for "smooth and playable".
- Fonts: only ORC's `letters.ttf` is available (no custom font file yet); bigger/rounder HUD text would need a licensed TTF via `.font(...)`.
- Music is a single 8-bar loop with no volume controls yet (s.mix is available); no settings screen.
- Phone test on the ASUS ROG Phone 3 still pending (frame rate and feel).
