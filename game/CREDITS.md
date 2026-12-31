# Credits of game

## Who made this game
The Dino Builder project. This is the ORC BLOOD Phase 0 compatibility spike: a model viewer for the real Dino Builder art, not yet the game.

## What is by others
The four models are the original Dino Builder art, authored with the Clay modelling scripts of the Dino Builder
repository (commit 556eea1). `trex.glb` was normalised to the ORC BLOOD standard (front to -Z) by
`tools/orc-normalize-glb.mjs`; `nature.glb` had `KHR_materials_emissive_strength` baked into its materials by
`tools/strip-emissive-strength.mjs`. `tools.glb` and `stage.glb` are byte-for-byte copies. `orc_trex.glb` is a
second T-rex built natively with ORC BLOOD's recommended method (`orc make`, formulas in `models/orc_trex.blood`),
shown beside the Clay T-rex for comparison; it is our own model, not a copy of the Clay file.

- assets/models/trex.glb: made for Dino Builder by its Clay scripts, Dino Builder repository, MIT (yaw +90 baked on root by tools/orc-normalize-glb.mjs)
- assets/models/tools.glb: made for Dino Builder by its Clay scripts, Dino Builder repository, MIT
- assets/models/stage.glb: made for Dino Builder by its Clay scripts, Dino Builder repository, MIT
- assets/models/nature.glb: made for Dino Builder by its Clay scripts, Dino Builder repository, MIT (KHR_materials_emissive_strength stripped by tools/strip-emissive-strength.mjs)
- assets/orc_trex.glb: made for Dino Builder with ORC BLOOD's own `orc make` from formulas in models/orc_trex.blood (original toy T-rex design after the Clay model), MIT

## What it began from
The starter `arena` of the ORC BLOOD engine, `orc new game --from arena`. Its starter assets, plays and game files
were removed; only the engine's own `package.blood` and `web.blood` remain. What the engine has from others is listed
in the engine's own notices. The game is under the MIT License or the Apache License 2.0, as you like.
