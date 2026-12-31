# Credits of game

## Who made this game
The Dino Builder project. This is the ORC BLOOD rewrite of Dino Builder, a toy-dino build-and-explore game for a
four-year-old. The nine toy dinos are the Clay-authored Dino Builder models (Clay Engine 0.5.10), split into
moving parts and converted to ORC BLOOD standard (front to -Z, one file per part) by `tools/assets/clay-dinos.mjs`.
The screw, the two tools and the playroom's mat, topiary, crayon cup and pencil are made with ORC BLOOD's own `orc make` from `game/models/screw.blood`,
`screwdriver.blood`, `wrench.blood`, `playroom_mat.blood`, `playroom_plant.blood`, `playroom_cup.blood` and `playroom_pencil.blood`. The rest of the playroom is built from kit shapes in `game/game/game.blood`,
the sounds are kit recipes and the music is four kit tones played on `kit.tempo` in the same file. The Dino Book's 2D portraits, icons and badges are the Clay
Dino Builder's own SVG illustrations, rasterized to PNG by `tools/assets/render-album-art.mjs`.

## What is by others
- assets/dinos/: the nine toy dinos, converted from the Clay-authored Dino Builder models by tools/assets/clay-dinos.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/art/: Dino Book portraits, icons and badges, from the Clay Dino Builder 2D art (src/ui/dinoArt.ts, src/ui/album.ts) rasterized by tools/assets/render-album-art.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/screw.glb: made for Dino Builder with orc make from game/models/screw.blood, this project, MIT OR Apache-2.0
- assets/screwdriver.glb: made for Dino Builder with orc make from game/models/screwdriver.blood, this project, MIT OR Apache-2.0
- assets/wrench.glb: made for Dino Builder with orc make from game/models/wrench.blood, this project, MIT OR Apache-2.0
- assets/playroom_mat.glb: made for Dino Builder with orc make from game/models/playroom_mat.blood, this project, MIT OR Apache-2.0
- assets/playroom_plant.glb: made for Dino Builder with orc make from game/models/playroom_plant.blood, this project, MIT OR Apache-2.0
- assets/playroom_cup.glb: made for Dino Builder with orc make from game/models/playroom_cup.blood, this project, MIT OR Apache-2.0
- assets/playroom_pencil.glb: made for Dino Builder with orc make from game/models/playroom_pencil.blood, this project, MIT OR Apache-2.0
What the game runs on is ORC BLOOD and Blood, under the engine's own licences in its notices.

## What it began from
The starter `arena` of the ORC BLOOD engine, `orc new game --from arena`. Its starter assets, plays and game files
were removed; only the engine's own `package.blood` and `web.blood` remain. What the engine has from others is listed
in the engine's own notices. The game is under the MIT License or the Apache License 2.0, as you like.
