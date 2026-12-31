# Credits of game

## Who made this game
The Dino Builder project. This is the ORC BLOOD rewrite of Dino Builder, a toy-dino build-and-explore game for a
four-year-old. Phase 1: the playroom pick screen, built from the Clay game's own art and sounds through the
`tools/assets/` pipeline.

## What is by others
All models and sounds are the original Dino Builder art and synthesized sounds of the Dino Builder repository
(commit 556eea1, Clay Engine 0.5.10), made for Dino Builder by its own scripts. `tools/assets/build-assets.mjs`
split the Clay GLBs into ORC models (front to -Z, emissive strength baked in, one file per moving part), rasterized
the Clay SVG textures into the stage GLB (`tools/assets/rasterize-textures.mjs`), and `tools/assets/render-audio.mjs`
rendered the Clay synthesized sounds into WAV files. The game design is Dino Builder's.

- assets/dinos/: made for Dino Builder by its Clay scripts and split by tools/assets/build-assets.mjs, Dino Builder repository, MIT
- assets/nature/: made for Dino Builder by its Clay scripts and split by tools/assets/build-assets.mjs, Dino Builder repository, MIT
- assets/tools/: made for Dino Builder by its Clay scripts and split by tools/assets/build-assets.mjs, Dino Builder repository, MIT
- assets/rooms/: made for Dino Builder by its Clay scripts, textures baked by tools/assets/build-assets.mjs, Dino Builder repository, MIT
- assets/audio/: rendered from Dino Builder's own synthesizers by tools/assets/render-audio.mjs, Dino Builder repository, MIT

## What it began from
The starter `arena` of the ORC BLOOD engine, `orc new game --from arena`. Its starter assets, plays and game files
were removed; only the engine's own `package.blood` and `web.blood` remain. What the engine has from others is listed
in the engine's own notices. The game is under the MIT License or the Apache License 2.0, as you like.
