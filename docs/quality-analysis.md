# Quality and fidelity analysis — Dino Builder on ORC BLOOD 0.7.0

What stands between the current build (Phases 0–5 done, 20 plays, 28 checks) and a game that feels
"made by a studio" — the bar the user set with *Sandfall Interactive*. That bar, translated to a
pre-school toy-dino game, means five things:

1. **One art direction, everywhere** — playroom, valley, dinos, UI all read as one toy world.
2. **Crafted surfaces** — real props and materials, not primitive boxes; light that makes plastic look like plastic.
3. **UI as a designed product** — typography, icon set, motion, states, feedback on every touch.
4. **Life and feel** — animation weight, secondary motion, particles, sound that reacts.
5. **It holds up on the target device** — phone fps, memory, install, offline.

This document maps each area: what we have, what the source Clay game had, what ORC 0.7.0 allows,
and what it takes to close the gap.

---

## 1. Scorecard

| Area | Now | Clay original | Target | Gap |
|---|---|---|---|---|
| Dino models | Clay GLBs converted to ORC (50–100k tris each) | same art, clearcoat studio lighting | same silhouette fidelity, glossy toy shading, phone-safe tris | Medium (lighting, LOD) |
| Dino animation | rigid parts posed by code (legs, head, tail, wings) | same (rigid parts) | weight, secondary motion, sync | Low–Medium |
| Playroom stage | **~45 kit boxes** in `room()` | `stage.glb` 15,390 tris, textured posters/wallpaper/wood/mat | authored `orc make` prop set, baked pictures | **Large** |
| Props (screw, tools) | `orc make` (3000/6000 tris, pictures) | Clay meshes | same + polish | Small |
| Valley environment | own meshes: painted terrain 96×96, blob trees, grass/flowers | terrain shader + instanced GLB nature catalogue | richer foliage, heroic props, water/sky | Medium |
| Valley dinos | 9 Clay GLBs, full detail, code-animated | instanced Clay GLBs | + LOD for phone | Medium |
| Lighting | 1 lighting rig in playroom, 1 in valley (2 underwater) | sky env, RectAreaLight softbox, clearcoat, bloom | per-scene tuned rigs, contact shadows, air | Medium |
| HUD / UI | kit.Words flat rounded boxes + system font + 32 PNG icons | DOM/CSS with gradients, shadows, animations | design system, custom font, PNG panels, motion, states | **Large** |
| Album (Dino Book) | boxes + PNG portraits/icons/badges — layout matches Clay | DOM/CSS | transitions, paper/cover feel | Low–Medium |
| Audio | 27 kit recipes (SFX, calls, 2 ambiences), no music | 27 WebAudio synth clips | richer layers, music, mix settings | Medium |
| Feedback / polish | toasts, pips, confetti (`.Dust` bursts), rings, hearts | particle pools, confetti ribbons | motion everywhere, hover/press, transitions | Medium |
| Phone | install + fullscreen done, never tested in game | — | ≥30 fps, cold start < 5 s | **Unknown / risk** |

Biggest visual gaps in order: **playroom stage → UI/UX polish → dino shading → valley environment → audio/music**.

---

## 2. Assets

### 2.1 Playroom stage (largest gap)

The pick/build screen still draws the room from kit primitives: every poster, block, plant, crayon cup
and pencil is a stretched `.Box`/`.Ball`. It reads as a prototype next to the Clay dinos.

**What it takes**
- An `orc make` prop set under `game/models/playroom_*.blood`, one model per hero prop
  (~12–18 files, 1–6k tris each, 512–1024 pictures max where the prop is on screen):
  `table_top` (wood grain + bevelled edge + apron), `wall_main` (wainscot, rail, wallpaper stripes),
  `playmat` (dashed border, circles, ovals — painted in `paint`), `poster_dino` + `poster_rainbow`
  (picture-like via `paint` zones, or the existing PNGs inlaid through `p`), `bunting`, `blocks` (rounded,
  debossed letters), `plant_pot` + leaves, `crayon_cup` + crayons, `pencil`, `poster frame`,
  `tool_pad` (ruled cutting mat), `shelf`/`window` as backdrop depth.
- The old `stage.glb` layout is the reference: table 38×1.4×9.4 at y −0.9, wall at z −4.4 with
  wainscot + rail + two poster frames (x −5.6 and x +2.0), playmat x ±3.8 z −1.8..2.6, 6 blocks at
  x ±4.4..5.0, tool pad x 1.55..2.75 z 1.9..2.3, props near the wall (~22 props total).
- Textures already rasterised in `game/art/textures/`? No — that folder was deleted with the Clay pass.
  For ORC-native work the posters/mat are better painted into `orc make` pictures (paint + `dist`),
  keeping one consistent hand.
- Draw calls: 60–70 props are fine (each `.Model` is one draw; ~15 draw calls if merged into a few
  multi-material models, more if split). Keep the whole room ≤ 40k tris (it is background).
- Lighting is where "Clay look" is lost: Clay used a RectAreaLight softbox + sky environment +
  clearcoat 0.46 on plastic. ORC has sun/sky/horizon/exposure/bloom/vivid/haze + `p.lamp` (16 lamps,
  12 on medium). To recover the glossy studio feel:
  - warm key sun from front-left, lower intensity, higher `exposure`, bloom ~0.5;
  - 2–3 bright `p.lamps` (ceiling + softbox stand-in) `casts: true` for soft fill;
  - `p.shade` 0.55–0.65 so shadowed sides keep colour;
  - a pale warm `sky`/`horizon` (wall colour) instead of blue sky, `haze` 0;
  - contact shading: a soft dark `.Ball`/ring decal under each dinos' feet and tray parts
    (cheap fake AO), and slightly darker mat under props.

### 2.2 Dino models — keep Clay or rebuild?

Current: the 63 Clay dino parts, normalised to ORC (yaw +90° baked, emissive strength folded). They are
the best-looking thing in the game and the user likes them. Two paths, can be combined:

**Path A — keep Clay GLBs, buy fidelity in shading and presentation (low risk, fast)**
- Rewrite the converter to lift materials into ORC's budget: set `roughness` per material name
  (eyes/glints ≈ 0.08, glossy beads ≈ 0.12, plastic body ≈ 0.32, mats) and `metallic` 0 on body —
  ORC has no clearcoat, but a glossy low-roughness plastic + bloom highlights reads close.
- Add a "toon studio" lighting rig per screen (see 2.1) so broad highlights sweep the blue plastic.
- Slight specular read: ORC merges materials with same settings — keep 25–35 materials, no cost.
- This alone closes ~half the visible gap vs `media/screenshot.png`.

**Path B — ORC-native rebuild with `orc make` (own art, engine-original, the "recommended pipeline")**
- Earlier attempt failed on *craft*, not on the tool: single 9–15k sculpts with simple ellipsoid anatomy
  read as blobs next to Clay's 60–100k detailed parts. A studio-grade `orc make` dino needs:
  - multi-part per dino already exists (7 parts); budget each part higher (15k) and paint detailed
    `paint` (multi-tone, eyes with iris/pupil/glint, zigzag teeth, frill dots, scute rows, claws);
  - `dist` relief for plastic seams/panel grooves, belly ridges, scale hints;
  - silhouettes first: proportions measured from the Clay part bounds (already recorded in
    `docs/evidence` and `tools/assets/dino-spec.mjs` history), crest/plate/frill/horn shapes authored
    as dedicated SDF functions per species, not generic ellipses;
  - an iteration loop: `orc make --draft` → contact sheet (`orc make` sheet) → compare to Clay render
    side by side (`tools/compare-sheets.mjs`) → refine. Expect 3–6 passes per species.
- Cost: high craft time (est. 2–4 weeks for 9 species at Clay parity) and the result still has no
  clearcoat. Benefit: own art (no Clay dependency), lower tris (15k vs 60–100k) → **phone fps**,
  consistent with `orc make` props.
- Pragmatic plan: do Path A now; run Path B species-by-species only where Clay is weak (e.g. anky/para
  backs) or where a phone LOD is needed (see 2.6). Decide with a side-by-side at the end of Path A.

### 2.3 Props and tools
`screw`, `screwdriver`, `wrench` are `orc make` and hold up. Polish: check they sit correctly in the
dino's sockets (tool pose verified in Phase 2), add subtle roughness variation (already in `dist`).
Medium priority: fine.

### 2.4 Valley environment

Current look (p7 screenshots) is bright low-poly storybook: works, but is coarser than the Clay valley
(which used terrain shader + nature GLB catalogue: 32 prototypes, 25k tris, wind-swayed instanced).

**What it takes**
- **Foliage**: replace blob canopies with leaf-aware meshes. ORC kit has `kit.leaves_on`,
  `kit.ivy_along`, `kit.tuft` (cards of leaves/grass), and `Thing.sway` / `m.blown` for wind. Target:
  trees built from trunk + 3–5 canopy clusters covered in leaf cards (or `orc make` trees, one per
  species: `tree_round`, `tree_pine`, `tree_birch`, `tree_blossom` — 3–6k tris each + pictures), with
  `sway` 0.15–0.6. This is the single biggest valley upgrade.
- **Hero props as `orc make`**: dock, signpost, stone arch, hero blossom tree, rock set, log — these
  are the things the player walks up to; give them pictures/relief. Reuse the exact placements from
  `hab_ground.blood`.
- **Ground**: terrain mesh is already painted per corner; improve palette and blend (path warm sand,
  wet sand ring at lake, dry sand, deeper grass in forest, rock on slope, shore pebbles) — all in
  `hab_world.blood` `terrain_colour`, cheap.
- **Water**: `p.sea` already gives shore foam and waves; add `p.wet` on the shore band, `p.beams`
  for sunny shafts through trees, floating lily pads/reflections, reeds sway.
- **Sky/air**: `p.clouds` (engine clouds) in addition to the 11 `.Ball` clouds (or replace them),
  `p.mist` low morning mist over the lake, `p.haze` tuned, butterflies already there; add birds.
- **Motes**: `p.motes` pollen over the meadow (seed by place, not time).

### 2.5 Performance / LOD (also a quality issue on phone)

`hab_mobs` = 2.65M tris with all 9 dinos; spawn with 2 built = 0.96M. Clay dinos are 50–100k tris each.
For a phone at 30–60 fps: target ≤ 150–300k tris per frame valley view.
- Options: (a) ORC-native valley LOD (Path B gives 15k per part → ~100k/dino, still heavy for 9);
  (b) decimate Clay parts for valley only (a converter that collapses to ~20–30% tris — acceptable in
  a distant valley, full mesh on the build table); (c) limit visible dinos (only built ones already
  appear; cap at 3–4 in view, fade by distance); (d) use `--level low` path (ORC reduces pictures).
- Measure first on the ASUS phone (`orc speed` needs a real GPU; or run the live PWA and read fps).

### 2.6 Audio

- Working: 9 SFX + 9 dino calls + wind + underwater recipes; calls are distinctive.
- Missing: **music** (Clay had none either, but "studio standard" implies a gentle loop on playroom /
  habitat). ORC: `.loop_of(N)` recipes layered from slides/air/strikes (cheap, no files) or small
  WAV/MP3 files (credited). A soft 8–16 s lullaby-ish loop per screen; fade via `s.mix(channel, …)`.
- Ambience layers: birds by day, water lapping near the lake (already distance-cued? sounds use
  `How.at` reach), crickets/evening optional.
- Mix settings: expose volume (on/off) in a small settings sheet; currently no settings UI at all.
- Footsteps should vary pitch by ground (grass sand/wood) — currently fixed pitch.

### 2.7 Textures / art assets pipeline
- Album art: portraits/icons/badges rasterised from Clay SVGs into `game/assets/art/*.png` — crisp.
  New UI art (panel plates, logo, button frames, joystick, HUD strips) should follow the same route:
  vector source → headless-Chrome rasterise at 2× → PNG in `assets/art/` (ORC `.image` supports
  dim, fit-box; PNG with alpha is fine).
- Keep every generated file reproducible by a script in `tools/assets/` and credited in `CREDITS.md`.

---

## 3. UI / UX

Current HUD is functional and clean but flat: white pills + kit's default font (letters.ttf) + system
rounded boxes. Clay had a full CSS design system (gradient buttons, drop shadows, sticker pop
animation, chips, polaroids).

**What it takes**
1. **Design tokens** (`ui.blood` / constants): palette (sky blue 0x41B6D9, pink 0xFF7AA8, sunny gold
   0xFFC23A, leaf green 0x7CC98A, ink 0x2A2F3A), radii (pill = h/2, cards r 4–6), shadow offset
   (0, −1.2) shade colour, press offset (0, −0.4), disabled dim 0.45. Apply in one `ui_button()`,
   `ui_pill()`, `ui_card()` helper set instead of repeated kit calls.
2. **Typography**: `.font("DINO.ttf")` in `about` allows a custom TTF. A chunky rounded display font
   for titles + the existing letters.ttf for body gives instant "designed" feel. Needs an OFL-licensed
   font (e.g. Fredoka / Baloo / Nunito — check licence, add to `assets/fonts/` + CREDITS) and
   re-measure word widths on phone.
3. **Button art**: pre-rendered PNG plates (gloss top highlight, soft inner shadow, bottom rim) used
   as `.image` behind text for primary buttons (BUILD!, EXPLORE!, TAKE APART, ALL DONE) and circular
   buttons (home, camera, book, prev/next). Keeps ORC's flat boxes for secondary chips.
4. **Motion**: every interactive element gets press/feedback:
   - buttons: scale-down on press, bounce on release, disabled fade;
   - pips: pop when filled (scale via box size, 6-frame easing);
   - toasts: slide-in + fade (currently instant box);
   - stickers: stamp animation (scale 1.4 → 1.0 with shake) — Clay had `sticker-pop`;
   - album: open/close zoom + page slide between dinos (lerp book x over 0.25 s);
   - dino pick: slide-out/slide-in on prev/next (offset x by ±0.6 during 0.2 s).
5. **HUD layout for phones**: test at 20:9 landscape (2400×1080): HUD unit = min(w,h)=1080 →
   pills at 5–7 units are ~54–76 px high — fine; check bottom buttons don't sit under gesture bar
   (ORC `.touch()` clears safe areas for the picture, words are drawn inside safe picture).
   Keep bottom-right free for desktop Controls panel (build table currently puts buttons Bottom
   centre; Controls panel is hidden on touch).
6. **Onboarding**: instead of a one-line hint, 3-step visual cues the first time: (1) "Drag a part
   to your dino" (pulsing arrow to a tray part), (2) "Hold the screw with the right tool" (pulse
   around a loose halo), (3) "Tap BUILD!". Show only until each step is done once (saved flag).
7. **Settings / pause**: small gear in pick/built: sound on/off, music on/off, look level, "install
   app" hint on Android when not standalone, "fullscreen" restart hint. Clay had none; this is
   expected polish for a PWA.
8. **Photo mode**: shutter button has flash + toast; add a polaroid frame flourish (white border
   expanding from camera) and album jump ("See it in your Dino Book?") only if simple.
9. **Cursor/hover on desktop**: pointer is `.mouse(.Point)`; add hover state (dim 0.9 + underline)
   for buttons when pointer is a mouse (can't detect device; approximate: show hover when pointer
   moved in last 2 s).
10. **Error/empty states**: album "Take a photo!" already there; add "Build a dino first!" when
    EXPLORE! is tapped with none built (currently button hidden — Clay showed it disabled).

---

## 4. Lighting, look and "game feel"

- **Three lighting recipes** in one place: `light_playroom(g)`, `light_valley(g)`, `light_under(g)`.
  Use `docs/looks.md` tables as the base; tune with `orc see --compare` against the Clay
  `media/screenshot.png` for playroom and Clay valley screenshots for habitat.
- **Contact shadows**: soft translucent ellipse under each dino/tray part/ball (a flat `.Ball`
  scaled (r, 0.01, r) with `kit.rgb(0x101418).faded(0.25)`, `casts: false`) — big realism win for a
  sun-lit mat, cheap. Kit `.Ball` with color alpha works? Color carries a; box uses faded; check
  `.Ball` supports alpha in words only — alt: use `p.ring`/dark box. (Verify before building.)
- **Bloom/exposure** tuned per screen; playroom 0.45, valley 0.5 with `vivid` 0.3 (already), underwater
  keep murk (engine water), consider `p.calm` 0.3 underwater to reduce waves.
- **Celebration**: add `.Spark` burst (kit burst) alongside `.Dust` confetti so sparkles have tails;
  ring pulses already exist.
- **Screen transitions**: camera moves already lerp (T_CAM 0.38 s); add a short white fade
  (0.12 s) on entering/leaving the valley to mask the scene swap.

---

## 5. Pipeline & verification (quality that stays)

- **Visual regression**: `orc see --compare DIR` exists; check a fixed set of scenes (`pick`,
  `built_demo`, `album_demo`, `hab_mobs`, `hab_spawn`, `hab_lake`, `hab_under`, build table
  screenshots) into `docs/shots/` and diff on every change with a threshold so improvements don't
  regress.
- **Phone measurement**: run the live PWA on the ASUS (Adreno 650) — fps in valley (2.65M tris risk),
  cold start, install/fullscreen, touch pad + buttons reachability, add-to-home-screen orientation.
- **Plays for every new UI path** (already 20; add onboarding, settings, music, hover).
- **Sizes**: watch `startup.bytes` (now 2.21 MB); keep pictures per model ≤ 3×512 for props,
  1024 only for hero dinos; new UI PNGs should be small (< 50 KB each, total art now 224 KB).
- **Licences**: every new font/sound/image needs a `CREDITS.md` line and `tools/guard.mjs` pass.

---

## 6. Suggested order of work

| Priority | Work | Est. | Why |
|---|---|---|---|
| P0 | Playroom `orc make` prop set + lighting rig + contact shadows | 3–5 d | biggest visible gap; playroom is the first screen |
| P0 | UI polish pass 1: press/hover states, toast slide, pip pop, sticker stamp, album transitions, title fade | 2–3 d | makes every screen feel finished |
| P0 | Phone check on ASUS: fps in valley and playroom | 0.5 d | tells us whether LOD work is required before more art |
| P1 | Valley foliage upgrade (leaf cards + sway, `orc make` hero trees/dock/arch/rocks) + terrain palette + `p.motes`/`p.beams` | 4–6 d | habitat is half the game |
| P1 | Dino shading pass (roughness per material in converter, per-screen light), compare to Clay screenshot | 1–2 d | closes the matte-plastic gap cheaply |
| P1 | Custom display font + button plate PNGs + settings sheet (sound/music/look/install hint) | 2–3 d | typography + product feel |
| P1 | Music loop + richer ambience + footstep/ground variation + volume channel | 1–2 d | presence |
| P2 | Phone LOD: decimated Clay parts or ORC-native low-poly dinos, or distance/visibility cap | 2–4 d | only if phone fps fails |
| P2 | ORC-native `orc make` dino rebuild species by species (only if own-art policy is strict or LOD path chosen) | 2–4 wk | own art + low tris; craft-heavy |
| P2 | Onboarding cues, photo flourish, extra props, birds, more plays, visual regression set | 2–3 d | delight/polish |

**Decisions needed from the user**
1. **Dino art**: keep Clay GLBs as the shipped dino art (with shading pass + optional LOD) or
   commit to a full `orc make` re-sculpt to studio parity (own art, weeks of craft)?
2. **Font/music licences**: OK to add one OFL display font and an original or licensed music loop?
3. **Phone priority**: is 60 fps on the ASUS phone a hard requirement (→ LOD work now) or "playable"?
