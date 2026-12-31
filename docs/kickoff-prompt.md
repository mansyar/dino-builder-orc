You are starting the **Dino Builder → ORC BLOOD** rewrite project in `D:\Projects\dino-builder-orc`.

First, read `docs/feasibility-analysis.md` in this workspace (especially §7 PWA addendum and §8 go/no-go spike). Also read `README.md`.

## Context in one paragraph

Dino Builder is a toy-dino build-and-explore game for a 4-year-old, currently written in TypeScript on Clay Engine 0.5.10. Its source checkout is at `D:\Projects\dino-builder` (commit `556eea1`; **read-only — never modify it, never run Clay builds in it, never overwrite it**). We are evaluating a rewrite on ORC BLOOD 0.7.0 (`https://github.com/TheOrcDev/orc-blood`), distributed as a browser game wrapped in a PWA. Feasibility says: feasible as a rewrite, GLBs are close to ORC-compatible, but WebGPU-on-Android-phone, touch controls (`.thumbs`), performance with 60k–116k-tri dinos, and visual fidelity are unproven. **This thread is phase 0: the compatibility spike + PWA wrapper. Do not start the full game rewrite yet.**

## Your job in this thread

1. **Set up ORC BLOOD** in this workspace: clone `https://github.com/TheOrcDev/orc-blood` (use the latest `main` or tag v0.7.0; note the version/commit in a short log) and run its `doctor --install` (downloads pinned toolchain + headless Chrome, roughly 0.5–1.5 GB). System clang is NOT needed for this spike. Put any engine clone outside or under a clearly marked folder (e.g. `engine/orc-blood/`) and do not vendor or edit engine source unless you report it.
2. **Create the game skeleton** with `orc new game --from arena` inside this workspace (`D:\Projects\dino-builder-orc\game\`). Read the game's own `AGENTS.md` and `engine/kit/README.md` before editing; work only inside `game/` for game code.
3. **Prove GLB compatibility with the real art:**
   - Copy `trex.glb`, `tools.glb`, and `stage.glb` from `D:\Projects\dino-builder\assets\models\` into `game/assets/models/`.
   - For `nature.glb`, first strip `KHR_materials_emissive_strength` from its JSON chunk (write a small Node script under `tools/` so it is repeatable) and verify ORC loads it; note what breaks or passes.
   - Also check orientation/scale of `trex.glb` under ORC (Clay models may face the wrong way; report the exact yaw/transform needed).
   - Load the dino(s) as `.model(...)` in `about`, draw with `p.add(kit.Thing{ shape: .Model(i), ... })`, add a simple ground and light, run `orc check --json`, `orc see` (produce pictures and actually inspect them), and `orc play` if a play exists.
   - Record: errors, `LOOK` hints (tri counts vs ORC's hero 15,000 / picture 150,000 budget), `orc see --inspect` / stats (draw calls, triangles), and how the untextured PBR plastic looks under ORC lighting (compare with `D:/Projects/dino-builder/media/screenshot.png`).
4. **Build the PWA wrapper** under `tools/pwa/`:
   - A post-publish script (`tools/pwa/apply.mjs` or similar, Node, zero external deps if possible) that runs after `orc publish` and:
     - writes `manifest.webmanifest` (name "Dino Builder", display standalone, orientation landscape, start_url/scope `./`, theme/background colours, 192/512 PNG icons + maskable icons generated from `D:/Projects/dino-builder/assets/icon.png` using whatever image tool is already available — e.g. Playwright/Chrome from the ORC toolchain or PowerShell/System.Drawing);
     - generates `sw.js` with a build-hash cache name, app-shell precache (index.html, runner JS incl. worker.js/sound-worker.js, game.wasm, manifest, icons), runtime caching for `assets/` (stale-while-revalidate), `skipWaiting` + `clients.claim`, old-cache cleanup, and a network-first navigation handler falling back to cached `index.html`;
     - injects into `publish/index.html`: `<link rel="manifest">`, theme-color, apple-touch-icon, and a service-worker registration script guarded to http(s).
   - Respect ORC's publish constraints: extra files placed in `publish/` are preserved by `bringOver`, but `index.html` is regenerated on every publish, so the script must be idempotent and run after each publish. Do NOT use `orc publish --one-file` for the PWA.
   - Run `orc publish`, apply the wrapper, serve `publish/` locally over http to smoke-test, and inspect that manifest + SW register (headless Chrome is fine).
5. **Prepare phone testing (for the human):**
   - Add a GitHub Actions workflow (or explicit step-by-step instructions) to build + publish + apply PWA on ubuntu-latest and deploy to GitHub Pages. Do not push or create remote repos without asking the user for the repo/remote first.
   - Write `docs/spike-report.md` with: environment/versions, what worked, what failed, exact numbers (tris, LOOK hints, inspect stats, publish size split startup vs full), the phone test checklist (install via Chrome "Install app", standalone/landscape, first-playable time, offline launch, touch look, `.thumbs` feel, fps, gamepad), and a clear **GO / NO-GO / NEEDS-WORK** recommendation with reasons.
6. **Do not** commit unless asked; do not modify `D:\Projects\dino-builder`; do not start porting gameplay, UI, habitat, audio, or models in this thread. If something obviously blocks later phases, note it in the report instead of fixing it now.

## Useful references

- ORC BLOOD: `README.md`, `AGENTS.md`, `kit/README.md`, `cli/CONTRACT.md`, `docs/blood.md`, `docs/first-page.md`, `skills/orc-blood/SKILL.md` in the engine clone. Key commands: `orc doctor`, `orc new`, `orc check`, `orc see --json`, `orc play`, `orc publish`, `orc blood guide|show|map`. Every command takes `--json`; exit codes 0 = pass, 1 = fail, 2 = nothing judged.
- Blood 0.0.26 traps: no `use`/`import`, no `::` (use dots), `let` is mutable (no `let mut`), explicit types on `const`, no `as`/`usize` (use `.to_u64()` etc.), methods are free functions `Type.name(x: Type)`, `@derive(Copy, Eq)` never `Clone`, no custom shaders/DOM, fixed 1/60 s step, `draw` must be pure, HUD is lines in hundredths of min(width,height). Read `docs/blood.md` before writing Blood.
- Game source facts and compatibility notes: `docs/feasibility-analysis.md` here.

## Definition of done for this thread

- `game/` exists, builds, and `orc check` passes (or its failures are documented with exact messages).
- `trex.glb` (and ideally stripped `nature.glb`) draws in `orc see`; screenshots/strips saved in the workspace.
- `publish/` contains a PWA-wrapped build; manifest + service worker verified; local http smoke test done.
- `docs/spike-report.md` written, including phone-test instructions and a GO / NO-GO recommendation.
- Reply to the user with: what was done, the numbers that matter, the phone test steps, and what you need them to confirm before phase 1 (full rewrite) begins.
