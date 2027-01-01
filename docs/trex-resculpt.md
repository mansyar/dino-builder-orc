# Experimental T-Rex resculpt (`orc make`, ORC BLOOD 0.12.0)

Status: **done and wired into the game** (experimental, no Clay parity). The T-Rex is now built the ORC-recommended way (`orc make`, formulas in `models/*.blood`), in its own "designer vinyl toy" style. The other eight dinos are still the Clay-authored GLBs converted by `tools/assets/clay-dinos.mjs`.

## What was built

- `models/trex_kit.blood` - shared SDF + paint library (`namespace models`, no shape of its own): palette helpers, SDF tools (`ts_ell`, `ts_sphere`, `ts_cap`, `ts_rbox`, `ts_ring_at`, `ts_grain`), and per-part functions `ts_body_raw/dist/paint`, `ts_head_raw/dist/paint`, `ts_tail_raw/dist/paint`, `ts_leg_raw/dist/paint`, `ts_arm_raw/dist/paint`.
- Seven wrappers, one per rigid part (each `@derive(Copy) pub struct Trex… {}` + `impl carve.Shape`):
  `models/trex_body.blood`, `trex_head.blood`, `trex_tail.blood`, `trex_leg_fl.blood`, `trex_leg_fr.blood` (tiny arms), `trex_leg_bl.blood`, `trex_leg_br.blood` (back legs).
- Outputs: `assets/trex_body.glb`, `trex_head.glb`, `trex_tail.glb`, `trex_leg_fl.glb`, `trex_leg_fr.glb`, `trex_leg_bl.glb`, `trex_leg_br.glb` (2,496,516 B in all).
- `tools/assets/clay-dinos.mjs` gained an `ORC_TREX` override: for the T-Rex it references the seven `assets/trex_*.glb` models instead of extracting Clay's `trex/*.glb` (which were deleted), while pivots and `ScrewDef` seats/axes/tilts/quats/tools are still read from Clay's `trex.glb` node transforms. Result: `game/rig_data.blood` keeps the same part slots and screw seats, so **no gameplay code changed** and all plays pass. `CREDITS.md` is regenerated with the seven ORC-made T-Rex lines (the `assets/dinos/` line now says eight Clay-authored dinos).
- `tools/assets/make-all.mjs`: `SHARED` is now `['trex_kit']`; budgets add the T-Rex (`_leg_` 9,000 @512, default body/head/tail 15,000 @1024).

## Design idea ("designer vinyl toy")

- **Head (15,000 tris, 1024 pictures, finer 1.5x ahead of z -0.24):** rounded skull + snout + cheek puffs + lower jaw; coral leaf crest plates; nostril bumps with carved dimples; **T. rex eyes rebuilt from the literature** (see below): heavy brow ridge with a lacrimal boss in front of the eye and a postorbital boss behind it, a subocular (jugal) ridge with a carved cheek groove under the eye, and the eyeball framed by a **12-plate bony sclerotic ring** (scleral ossicles). The eye looks along an optical axis 27 degrees off straight ahead (about 55 degrees of binocular overlap, after Stevens 2006), with an amber-gold iris with radial fibres and a dark limbal ring, a round black pupil, two white glints and only a thin pale sclera rim; mouth cut as a curved groove with dark mouth interior/tongue and six chunky pearl teeth per folded side; cheek blush. The head screw seat gets a raised washer ring on +x.
- **Body (15,000 tris, 1024 pictures):** chubby torso (slimmed from the first draft), chest, hips, belly and back hump blended with `smin`; neck and tail stubs reaching into the neighbouring parts; soft shoulder/hip sockets; five coral leaf dorsal plates; two coral leaf side fins on the hips; cream countershaded belly with soft horizontal bands; mottled vinyl blue; washer ring on the +x flank seat.
- **Tail (15,000 tris, 1024 pictures):** seven-node tapered curved chain sweeping up; four coral leaf ridge plates; coral tail tip; cream underside; washer ring on +x near the root.
- **Back legs (9,000 tris, 512 pictures each):** thigh, knee, shin, ankle, round foot, **three distinct toes** (centre and two splayed side toes) each tipped with a lime claw, flat sole cut at local y -0.42 (ground), knee highlight and crease behind the knee painted, washer ring on top of the pivot (screw axis leaning outward; the `-x` leg is the `+x` sculpt mirrored in x).
- **Arms (9,000 tris, 512 pictures each):** shoulder ball, upper arm, elbow, forearm, hand, **three lime claws/fingers** (one middle, two splayed side claws), washer ring on top.
- **Surface:** `dist` adds vinyl grain (perlin ~170-205 Hz, amplitude ~0.2-0.3 mm), belly/tail bands, plate ridge and sole tread; `paint` adds mottling, countershading, blush, glossy eyes (rough 0.10-0.14), matte-sixty plastic body (rough 0.34-0.36), lime claws (0.26), darker hollows via `at.open`, lighter raised edges via `at.edge`.

## The eyes: what the reference says, and what was built

Researched before the rework (January 2027):

- **Binocular vision.** Stevens (2006, *Journal of Vertebrate Paleontology* 26(2):321-330) reconstructed the visual fields of theropods and found *Tyrannosaurus* had a binocular field of about 55 degrees, wider than a modern hawk, with orbits and lacrimals turned forward enough for overlap and cheek grooves plus a narrow snout clearing the sight lines. Witmer & Ridgely (2009) found the alert head posture was dipped 5-10 degrees, which maximises that binocular field.
- **Keyhole orbit, eye in the upper part.** Adult T. rex orbits are keyhole-shaped: the postorbital and a subocular process of the lacrimal/jugal constrict the orbit, and the eyeball sits in the smaller dorsal (upper) part, below the brow (Molnar 1991; Carr et al. 2025, "Observations on the skull of the type specimen of Tyrannosaurus rex"; *Communications Biology* 2022 on orbit-shape evolution: adult T. rex had non-circular keyhole orbits and a smaller eye than the whole opening would allow). Adult orbits face more rostrally (forward) than laterally.
- **Sclerotic ring.** Birds and many reptiles (and archosaurs such as dinosaurs) carry a ring of small overlapping bony plates, the scleral ossicles, inside the eye; the scleral ring is what palaeontologists use to estimate eye size and activity pattern in dinosaurs (e.g. *Science* 2021, "Evolution of vision and hearing modalities in theropod dinosaurs"). In life it frames the iris like a bony collar.
- **Soft colour is unknown.** Iris and pupil colour are not preserved in fossils; amber/gold with a round pupil is an artistic choice for a toy (round pupils are typical of active, visually hunting archosaurs such as birds; living crocodilians have vertical pupils).

Built into `models/trex_kit.blood`:

- `ts_look()` = unit vector (0.46, 0.06, -0.886): the optical axis is 27.4 degrees off straight ahead, so the two eye axes overlap by about 55 degrees, matching Stevens' binocular estimate for T. rex.
- **Orbit frame:** the brow ridge moved up and forward (0.130, 0.232, -0.264, half 0.086 x 0.040 x 0.104); a lacrimal boss sits in front of and above the eye (0.164, 0.180, -0.372); a postorbital boss sits behind and above it (0.118, 0.186, -0.192); a **subocular (jugal) ridge** runs under the eye at (0.158, 0.040, -0.282) with a carved **cheek groove** just below it, from in front of the eye to the cheek. Together they give the upper-orbital / keyhole-orbit read of an adult T. rex while staying friendly.
- **Sclerotic ring:** `ts_eye_ring` places 12 bony plates (ellipsoid half 0.015 radial x 0.0215 axial x 0.023 tangential) in a circle of radius 0.081 around the optical axis, 0.022 proud of the eye centre, folded with `carve.ring(..., 12.0)`. They are painted warm bone (242, 233, 205) with darker creases where plates meet (from `at.open`) and edge lightening.
- **Eye paint:** the iris fills almost the whole socket opening (radii sin 0.82 x 0.88) so only a thin pale sclera rim shows; amber-gold base with dark limbal ring and bright inner ring, radial fibre striations from `atan2(b, a)`, round black pupil (sin radius 0.29), two white glints inside the pupil, high gloss (`rough 0.04-0.08`).

## Iteration log (what changed after looking at the pictures)

1. **Draft (x1):** all 7 parts passed `--draft` after widening the body and tail rooms. First assembled pick/build shots were charming but showed: thin white peg-like teeth ("picket fence"), crest plates as round balls, nostril bumps like extra eyes, grey lower jaw, socket blobs like a Teletubby in the build table, a big hunched bean body, tail at 45 degrees.
2. **x2:** chunky pearl teeth (ellipsoids instead of tall capsules); leaf-shaped crest plates (two ellipsoids blended, `ts_leaf`); softened shoulder/hip sockets; brow/eye/nostril moved; belly mask widened; flag leaves replaced by elongated leaf ellipsoids.
3. **x3 (first full build):** 15,000 tris body/head/tail @1024, 9,000 legs/arms @512, ~14-19 s each. Looked at pick, face and back shots.
4. **x4:** flank lime blobs replaced by coral leaf side fins on the hips; snout extended slightly, brows raised, nostril dimples moved to the new nose; longer muzzle overbite.
5. **x5:** eyes look slightly more forward with a bigger iris/pupil; cream belly raised and wider (shows under the chest); knee highlight/crease painted on the legs. Looked at pick, face, back, build-body, build-drag and valley shots.
6. **Feedback pass:** removed all pink beads (leg bead cuffs and neck bead ruff); arms now end in **three lime claws** and the back feet show three clearly splayed toes/claws. A first attempt used a carved spherical cavity that stayed closed inside the housing (the eyeball was hidden); replaced by the ring approach, which keeps the eyeball visible with a crisp socket rim.
7. **Eye rework from T. rex references:** the eyelid ring was replaced by a 12-plate bony **sclerotic ring**, the iris changed from blue-and-white cartoon eyes to an **amber-gold predator iris** that nearly fills the socket (thin sclera rim only, round pupil, two glints), the optical axis was turned slightly more forward (27 degrees off straight ahead, ~55 degree binocular overlap), and the orbit gained a lacrimal boss, postorbital boss, subocular ridge and carved cheek groove for the keyhole-orbit look. First build had a unit bug (a/b are sines, so iris/pupil radii were 10x too small and the socket showed as a blank pale disc); fixed by using sin radii (pupil 0.29, iris 0.82 x 0.88) and re-rendering the macro before the full build.

## Final numbers

| Check | Result |
|---|---|
| `orc model --measure assets/trex_*.glb --json` | PASS, 0 problems, **1 hint** (body origin is 0.2747 m outside the mesh - the body origin is the stage floor by construction of the rig, the same as Clay's body pivot; moving it would break slots and screw seats) |
| Tris per model | body 15,000; head 15,000; tail 15,000; each arm 9,000; each back leg 9,000 -> **81,000** total (Clay T-Rex: 60,354 in one file) |
| Sizes (mm) | body 0.784 x 0.846 x 1.235; head 0.461 x 0.588 x 0.685; tail 0.330 x 0.529 x 1.065; back leg 0.359 x 0.557 x 0.565 (lowest -0.4197); arm 0.191 x 0.420 x 0.317 |
| GLB bytes | body 502,552; head 566,436; tail 426,552; legs 259,872 / 260,636; arms 240,796 / 239,672 -> 2,496,516 B |
| Build time (one full pass) | 17.5 / 19.2 / 15.8 s (body/head/tail), 14.7 / 14.8 / 14.3 / 14.7 s (legs/arms) |
| `orc check --json` | PASS exit 0, 0 problems, 0 hints, 30 checks (6 unit tests + all 23 plays incl. build-trex, turntable, takeapart, life, pack) |
| `orc see plays/trex.play --json` | PASS, 77 draws, 97 instances, **455,409 tris** (was 361,713 on 0.12.0 with the Clay T-Rex), 26 things / 25 seen; textureBytes 185,597,872; bufferBytes 37,817,996; wasmBytes 73,334,784; heaviest models now trex_head 17,566,492 B, trex_body 17,539,996 B, trex_tail 17,500,316 B (each 1024-picture model ~16.8 MB of pictures on the GPU) |
| `orc see --scene hab_mobs` | PASS, 181 draws, 1,623,490 tris (T-Rex visible near the hero tree among the other 8 dinos) |
| `orc publish --out publish --json` | PASS exit 0: total **12,162,988 B** (was 10,854,803 before the resculpt), startup **3,376,364 B** (unchanged: the T-Rex parts are `later` models), firstVisit **7,333,618 B** (varies per run; 8,188,612 B on the pre-eye build) |
| `tools/pwa/pwa.mjs` after the eye rework | PASS: build `0f3134ccf020`, shell 32 files 2,304,227 B, assets 127 files 10,792,125 B |
| `tools/pwa/smoke.mjs` | PASS 21/21 |
| `engine guard --built publish` | 160 files, nothing private |
| `node tools/pwa/pwa.mjs --json` | PASS: build **3fdc9d82477d**, shell 32 files 2,304,230 B, assets 127 files 10,852,701 B (was 9,485,196), index 27,117 B |
| `node tools/pwa/smoke.mjs --json` | PASS 21/21 |
| `guard.mjs --built publish` | 160 built files, nothing private found (private words list absent) |

## Honest quality read

What works well: silhouette (chunky toy T-Rex with coral leaf plates, up-swept tail, big head), face (glossy eyes with iris and glint, pearl teeth, dark mouth, blush, leaf crest), surface finish (soft vinyl shading, countershading, hollow/edge shading), build-table readability (the washer rings read as sockets when a screw is missing, the tray parts read as parts), and it sits next to the Clay dinos in the valley without clashing.

What is still stylised rather than "AAA": it is a formula-sculpted vinyl toy, not a hand-sculpted film asset - the body is built from blended primitives (hips and shoulders still read as soft bulges), the brows are simple lumps, and there are no sculpted eyelid folds, nostrils are simple dimples, teeth are uniform. The pictures are 1024/512 baked atlases, crisp at game size but not close-up hero resolution. The three 1024-picture parts add ~50 MB of GPU picture memory when the T-Rex is loaded (medium); the `low` quality level uses 512 pictures. A next pass would refine brow/eyelid shapes, add plate veins and toe-joint folds, and may lower the T-Rex arms to 6,000 tris (budget table currently builds every `_leg_` at 9,000).

## Pictures (`docs/trex-resculpt/`)

- `pick.png` - pick screen, T-Rex selected (full quality, 455,409 tris).
- `face.png` - 3/4 close-up of the face from the pick camera side (eyelid-ring sockets).
- `eye-closeup.png` - macro of the right eye (amber iris, round pupil, glints, 12-plate sclerotic ring, brow overhang, cheek groove); `hands-closeup.png` - three-quarter close-up of the three-toed feet and three-clawed hands.
- `back.png` - rear 3/4 view (tail tip, tail plates, side fins).
- `build-body.png` - build table at the start: body only, socket rings and the flank screw halo.
- `build-drag.png` - build table mid-drag: body + head on the mat, tail/legs/arms in the tray.
- `valley.png` - `hab_mobs` scene with the T-Rex in Dino Valley.
- `parts-sheet.png` - contact sheet of the six `orc model` sheets (head, body, tail, back leg, arm, mirrored back leg).
- `head-sheet.png` - the full `orc model` sheet of `trex_head.glb`.

## Reproduce

From the repo root (`D:\Projects\dino-builder-orc`), with the CLI clone at `..\orc-blood`:

```sh
node tools/assets/make-all.mjs --only trex_ --json     # rebuild the 7 T-Rex parts (~2 min)
node tools/assets/clay-dinos.mjs --json                # rig_data.blood, CREDITS.md, remove old Clay trex parts
node ../orc-blood/cli/orc.mjs check --json
node ../orc-blood/cli/orc.mjs see plays/trex.play --out docs/trex-resculpt/pick.png
node ../orc-blood/cli/orc.mjs see plays/trex.play --from 2.4,1.25,0.7 --to 0,0.64,0.02 --lens 36 --out docs/trex-resculpt/face.png
node ../orc-blood/cli/orc.mjs see --scene hab_mobs --out docs/trex-resculpt/valley.png
node ../orc-blood/cli/orc.mjs publish --out publish --json
node tools/pwa/pwa.mjs --json
node tools/pwa/smoke.mjs --json
```

Evidence JSON: `docs/evidence/x-check.json`, `x-see.json`, `x-publish.json`, `x-pwa.json`, `x-smoke.json`, `x-make-3.json`.
