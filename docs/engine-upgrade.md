# ORC BLOOD engine upgrade: 0.7.0 -> 0.12.0

Date: 2027-01-01.

- Before: ORC BLOOD 0.7.0 (commit `c400a9460791`, one commit after the tag), Blood 0.0.26.
- After: ORC BLOOD **0.12.0** (commit `2d86ae292deafc0991ae6732c1bdc34f3b495525`, 528 commits later), Blood 0.0.26.
- Toolchain: unchanged (Blood 0.0.26, LLVM 23.1.6 / clang 23, Playwright 1.66.1, Chrome headless shell 161.0.8219.4); `node cli/orc.mjs doctor --install` PASS after the checkout. The CLI clone was moved beside the project at `D:\Projects\orc-blood`.
- Game upgrade: `node ../orc-blood/cli/orc.mjs upgrade --yes --json` -> verdict **pass**, exit 0, 0 problems. It replaced `game/engine/` with the 0.12.0 packages (46 changed files), refreshed `AGENTS.md`, updated `game/web.blood` to the new host contract, added `CLAUDE.md`, `GEMINI.md`, `.gitattributes` and wrote `engine/sums.json` (`version 0.12.0`, commit `2d86ae29`, blood `0.0.26`).

## Breaking changes checked against the game (CHANGELOG 0.8.0 .. 0.12.0)

| Change | Affects Dino Builder? |
|---|---|
| 0.9.0: `TEXCOORD_1` + sway on models with pictures | No model uses sway or a second UV set. |
| 0.12.0: `orc make` figure walk/run arm/chest rework (re-run `orc make`/`move`) | No figures; no rebuild needed. The 20 props were rebuilt once anyway through `tools/assets/make-all.mjs` (paths verified). |
| 0.12.0: `kit.Day`, `kit.Weather` cloudy never lighten the ground | Not used (habitat uses manual sun/cloud shade). |
| 0.12.0: `orc sense` exit codes / `--find` / duplicate-name refusal | Not used. |
| 0.11.0: `game/web.blood` exports `orc_senses` | Handled automatically by `orc upgrade`. |

Game code needed **no changes**: full `orc check` PASS, 0 problems, 0 hints, 30 checks (rules, engine, types, build, sounds, picture, scenes, 6 unit tests, 23 plays).

## Notable engine gains now available

- **Android WebGPU compatibility mode (Chrome 146+)** when no core adapter is found (0.12.0): relevant to the moto g55 5G (PowerVR, Android 15) which returned no core adapter in Phase 0 — see the Phase 0 report; not tested on that phone again here.
- No-card retry page, shadow passes trimmed (software pictures dropped from 91 draws / 448,981 tris to 77 / 361,713 on the pick screen), `orc see --unseen / --left-out / --whole`, `orc open --window`.
- New kit areas (0.9–0.11): `kit.Tree` / seasons, `p.Focus`/senses, `kit.Weather`/`p.Day`, `kit.Screw`, `kit.Health`, `kit.Panel3d`, `kit.HingeDoor`, `kit.Heightfield` edits, `kit.PackGrid`, `kit.Impulse`, decals, filters, live-word fields, voice/talk. Not adopted now; the skill and vendored docs describe them.

## Numbers before and after (same game)

| | 0.7.0 | 0.12.0 |
|---|---|---|
| `orc check` | PASS, 0 hints | PASS, 0 hints (30 checks) |
| pick screen (`orc see`) | 91 draws / 448,981 tris | 77 draws / 361,713 tris |
| publish total | 10,999,409 B | **10,854,803 B** |
| publish startup | 3,523,667 B | **3,376,267 B** |
| firstVisit | 6,892,552 B | 7,373,763 B |
| PWA shell (after wrapper) | 27 files / 2,447,577 B | 32 files / 2,302,971 B |
| PWA assets | 127 files / 9,485,196 B | 127 files / 9,485,196 B |
| PWA build hash | 8a50689eef4c | `9f0da9a7ae38` |
| smoke test | 21/21 | 21/21 |

(Runner JS files changed set in 0.12, hence 32 shell files; `game.wasm` and runner JS are smaller.)

## Skill installation

The engine's official skill `skills/orc-blood/` (v0.12.0: `SKILL.md` 17 KB, `references/` 4 files, `examples/` 9 files) was copied to:

- `C:\Users\Ansyar\.config\opencode\skills\orc-blood` (OpenCode global skills - loaded as the `orc-blood` skill),
- `C:\Users\Ansyar\.claude\skills\orc-blood` (Claude Code location named in the engine README),
- `C:\Users\Ansyar\.agents\skills\orc-blood` (Codex / Cursor / Gemini CLI location named in the engine README).

Inside a game the game's own `AGENTS.md`, `engine/kit/README.md` and `engine/docs/*` remain the first reference; the skill matches the vendored 0.12.0 engine.

## Evidence

- `docs/engine-upgrade-0.12.log` - doctor output after checkout.
- `docs/evidence/q5-publish.json`, `q5-pwa.json`, `q5-smoke.json` - publish, wrapper and smoke runs after the upgrade and reorganization.
- `docs/q5-pick-012.png`, `docs/q5-pick.png` - pick screen on 0.12.0 (before and after the move; identical picture).
