# Credits of game

## Who made this game
The Dino Builder project. This is the ORC BLOOD rewrite of Dino Builder, a toy-dino build-and-explore game for a
four-year-old. Eight toy dinos are the Clay-authored Dino Builder models (Clay Engine 0.5.10), split into
moving parts and converted to ORC BLOOD standard (front to -Z, one file per part) by `tools/assets/clay-dinos.mjs`.
The T-Rex is resculpted ORC-natively with `orc make` from `models/trex_kit.blood` and the seven `models/trex_*.blood` formulas (body, head, tail, two arms, two legs), in its own toy style.
The screw, the two tools and the playroom's mat, topiary, crayon cup, pencil, wall, table, two posters, bunting, toy blocks and tool pad, and the valley's hero props (the mossy stone arch, the signpost, the dock, the fallen log and the big boulder) are made with ORC BLOOD's own `orc make` from `models/*.blood` (screw, screwdriver, wrench, the `playroom_*` and `nature_*` formulas). Only the floor and the far room behind the wall stay kit shapes in `game/game.blood`,
the sounds are kit recipes and the music is four kit tones played on `kit.tempo` in the same file. The Dino Book's 2D portraits, icons and badges are the Clay
Dino Builder's own SVG illustrations, rasterized to PNG by `tools/assets/render-album-art.mjs`. The interface letters are the Fredoka variable font (OFL-1.1).

## What is by others
- assets/dinos/: the eight Clay-authored toy dinos (Trike, Brachiosaurus, Stegosaurus, Pterodactyl, Sarcosuchus, Megalodon, Ankylosaurus, Parasaurolophus), converted from the Clay Dino Builder models by tools/assets/clay-dinos.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/trex_body.glb: made for Dino Builder with orc make from models/trex_body.blood, this project, MIT OR Apache-2.0
- assets/trex_head.glb: made for Dino Builder with orc make from models/trex_head.blood, this project, MIT OR Apache-2.0
- assets/trex_tail.glb: made for Dino Builder with orc make from models/trex_tail.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_fl.glb: made for Dino Builder with orc make from models/trex_leg_fl.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_fr.glb: made for Dino Builder with orc make from models/trex_leg_fr.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_bl.glb: made for Dino Builder with orc make from models/trex_leg_bl.blood, this project, MIT OR Apache-2.0
- assets/trex_leg_br.glb: made for Dino Builder with orc make from models/trex_leg_br.blood, this project, MIT OR Apache-2.0
- assets/art/: Dino Book portraits, icons and badges, from the Clay Dino Builder 2D art (src/ui/dinoArt.ts, src/ui/album.ts) rasterized by tools/assets/render-album-art.mjs, Dino Builder project, MIT OR Apache-2.0
- assets/art/ui/: painted button plates, drawn by tools/assets/render-ui-art.mjs, this project, MIT OR Apache-2.0
- assets/screw.glb: made for Dino Builder with orc make from models/screw.blood, this project, MIT OR Apache-2.0
- assets/screwdriver.glb: made for Dino Builder with orc make from models/screwdriver.blood, this project, MIT OR Apache-2.0
- assets/wrench.glb: made for Dino Builder with orc make from models/wrench.blood, this project, MIT OR Apache-2.0
- assets/playroom_mat.glb: made for Dino Builder with orc make from models/playroom_mat.blood, this project, MIT OR Apache-2.0
- assets/playroom_plant.glb: made for Dino Builder with orc make from models/playroom_plant.blood, this project, MIT OR Apache-2.0
- assets/playroom_cup.glb: made for Dino Builder with orc make from models/playroom_cup.blood, this project, MIT OR Apache-2.0
- assets/playroom_pencil.glb: made for Dino Builder with orc make from models/playroom_pencil.blood, this project, MIT OR Apache-2.0
- assets/playroom_wall.glb: made for Dino Builder with orc make from models/playroom_wall.blood, this project, MIT OR Apache-2.0
- assets/playroom_table.glb: made for Dino Builder with orc make from models/playroom_table.blood, this project, MIT OR Apache-2.0
- assets/playroom_poster_a.glb: made for Dino Builder with orc make from models/playroom_poster_a.blood, this project, MIT OR Apache-2.0
- assets/playroom_poster_b.glb: made for Dino Builder with orc make from models/playroom_poster_b.blood, this project, MIT OR Apache-2.0
- assets/playroom_bunting.glb: made for Dino Builder with orc make from models/playroom_bunting.blood, this project, MIT OR Apache-2.0
- assets/playroom_blocks.glb: made for Dino Builder with orc make from models/playroom_blocks.blood, this project, MIT OR Apache-2.0
- assets/playroom_block_low.glb: made for Dino Builder with orc make from models/playroom_block_low.blood, this project, MIT OR Apache-2.0
- assets/playroom_toolpad.glb: made for Dino Builder with orc make from models/playroom_toolpad.blood, this project, MIT OR Apache-2.0
- assets/nature_arch.glb: made for Dino Builder with orc make from models/nature_arch.blood, this project, MIT OR Apache-2.0
- assets/nature_signpost.glb: made for Dino Builder with orc make from models/nature_signpost.blood, this project, MIT OR Apache-2.0
- assets/nature_dock.glb: made for Dino Builder with orc make from models/nature_dock.blood, this project, MIT OR Apache-2.0
- assets/nature_log.glb: made for Dino Builder with orc make from models/nature_log.blood, this project, MIT OR Apache-2.0
- assets/nature_rock.glb: made for Dino Builder with orc make from models/nature_rock.blood, this project, MIT OR Apache-2.0
- assets/fonts/Fredoka.ttf: Fredoka variable font, Milena Brandão and Hafontia, Google Fonts, OFL-1.1
- assets/fonts/OFL.txt: SIL Open Font License 1.1 text for Fredoka, Google Fonts, OFL-1.1
What the game runs on is ORC BLOOD and Blood, under the engine's own licences in its notices.

## What it began from
The starter `arena` of the ORC BLOOD engine, `orc new game --from arena`. Its starter assets, plays and game files
were removed; only the engine's own `package.blood` and `web.blood` remain. What the engine has from others is listed
in the engine's own notices. The game is under the MIT License or the Apache License 2.0, as you like.
