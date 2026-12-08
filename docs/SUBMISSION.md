# Submission Report — Decodify: Coders Assemble

- **Repository:** https://github.com/arif124713/coders-assemble
- **Live game:** https://decodify-coders-assemble.vercel.app/
- **Status:** three-level campaign complete and verified by automated and
  live-browser testing. One manual item remains: record the demo video
  (plan in §10). A full keyboard-only human playthrough is explicitly
  **NOT VERIFIED** (see §7).

## 1. Requirement evidence

| Requirement | Status | Evidence |
| --- | --- | --- |
| R1 — Keep the name **Decodify** | **PASS** | `npm run check` identity gate: package name `decodify-coders-assemble`, `index.html` title, README top heading, and BootScene `DECODIFY` branding all contain Decodify. “Coders Assemble” is subtitle/rally cry only. |
| R2 — Playable build | **PASS** | Production build boots and completes Title → Level Select → Intro → `nexus-01` → Result → `nexus-02` → Result → `nexus-03` → Ending → Result in E2E with zero page errors; headed live runs on desktop Chromium also pass. |
| R3 — At least two qualifying levels | **PASS** | Three original campaign levels (`nexus-01/02/03`), separately registered, selectable/unlockable, validated (`validate`: 5 levels incl. bonuses, 0 warnings), distinct layouts/pacing/mechanics. Starter `1-1`/`1-2` retained as bonus stages, not counted as campaign chapters. |
| R4 — Original custom mechanics | **PASS** | Patch Node/Bridge (base), **CODE SHIFT** two-reality mode, **Sequence Lock**, **Timed Bridge**, Safe Commit checkpoint, three-phase ROOT-0 boss. Unit + E2E coverage for each (see §4–§5). |
| R5 — Polish and feedback | **PASS** | HUD mode/key/objective feedback, patch sweeps, hit-stop, landing dust, repair zoom, boss telegraphs, synthesized music/SFX with per-level loops and fades, Reduced Motion setting. Verified in headed browser screenshots. |
| R6 — README summary | **PASS** | README documents story, all levels/mechanics, every control, NEURAL architecture + offline behaviour, asset credits, install/run/validate/build, deployment, and limitations. |
| R7 — Clean repo, check gate, video | **PARTIAL** | `npm run check` exits 0; no `node_modules`, `.env.local`, or secrets committed (secret scan in check; Vercel secrets are dashboard-side). Demo plan exists (§10) but the video itself is **NOT VERIFIED** — not yet recorded. |
| Judge shortcut `U` | **PASS** | E2E presses `U` on Level Select and confirms all registered levels unlock and start. |

## 2. Campaign

| Order | ID | Name | Objectives & mechanics |
| --- | --- | --- | --- |
| 1 | `nexus-01` | Broken Campus Relay | Tutorial: movement/jump, first Patch Node bridge, optional CODE SHIFT secret route + debug hazard, moving Data Block, Turbo spring, **3 security keys** gating the Relay Core. Third key triggers the Corruption Surge beat. |
| 2 | `nexus-02` | The Shifting Network | Two Patch Node bridges, Safe Commit checkpoint, **Sequence Lock A→B→C** opening an **8 s Timed Bridge** (occupancy grace, debug-platform return), CODE SHIFT routes. |
| 3 | `nexus-03` | ROOT-0: The Final Commit | Boss finale: Phase 1 telegraphed data blocks → Phase 2 on first CODE SHIFT → Phase 3 after both arena patches; 3 security keys + Core terminal; Ending cinematic. |
| Bonus | `1-1`, `1-2` | First Steps, The Toolkit | Starter levels retained after the campaign. |

Progression: completing a level unlocks the next and shows the Result
screen (Next/Retry). `nexus-03` is the only `finale` level; its completion
plays the Ending (`git revert --multiverse`, rally cry, 97% cliffhanger).

## 3. Story (original)

Project Nexus is a digital multiverse of connected software systems.
**ROOT-0**, a rogue AI, is rewriting them into one controlled order and
eliminating the developers who wrote them. The **Coder Initiative** recruits
an ordinary developer — you — because corrupted code cannot be fought, only
debugged. **NEURAL**, a damaged debugging intelligence, guides you; **MIRA**
anchors the opening; **ORIN** mentors the mission. All characters, dialogue,
and art are original to this project. No Marvel (or other franchise)
characters, likenesses, logos, music, footage, or copied dialogue are used.

## 4. Mechanics — implementation notes

- **Patch Node/Bridge** (`src/entities/PatchNode.ts`, `PatchBridge.ts`):
  `E`/`F`/touch within prompt range; hologram bridge sweeps solid (collision
  at mid-sweep); one-shot per attempt; restart resets.
- **CODE SHIFT** (`src/systems/CodeShift.ts`, GameScene authority):
  `Q` toggles Normal/Debug; `platform.debug` solid only in Debug,
  `hazard.debug` lethal only in Normal; collision+visibility always change
  together; shifts that would embed the player in debug geometry are refused
  with a toast (standing exactly on top is allowed).
- **Sequence Lock** (`src/systems/SequenceLock.ts`): pure ordered-state
  logic; correct advances, wrong resets progress and node visuals;
  completion latches and opens linked timed bridges.
- **Timed Bridge** (`src/systems/TimedBridge.ts` + entity): default
  8000 ms, warning blink in the last 2000 ms (static dim under Reduced
  Motion), one occupancy grace extension (+2000 ms) so expiry cannot cause
  an unavoidable death; scene-clock based (pauses with the scene);
  reactivatable from completed sequence nodes.
- **Safe Commit checkpoint**: one-shot respawn point per stage; death after
  activation respawns there with repairs/keys kept (one life lost).
- **ROOT-0 boss** (`src/entities/Root0Boss.ts`): hover guardian with health
  pips; Phase 1 telegraphed falling blocks (700 ms markers), Phase 2 faster
  attacks on first CODE SHIFT, Phase 3 shield-down after both arena patches;
  contact/block damage uses the normal hurt/invulnerability pipeline;
  goal terminal is shield-gated until Phase 3 + all keys, then the final
  commit triggers the Ending flow.
- **Results & ranking** (`src/systems/ranking.ts`): deterministic
  S/A/B/C from time, deaths, missing keys, patches, secrets — documented
  formula, unit-tested boundaries.
- **Save** (`SaveManager`): v1 JSON with additive `timeMs`/`rank` best
  fields; merges keep max coins/score, min time, better rank; migration
  sanitizes old/corrupt entries field-by-field.

## 5. NEURAL — AI companion

Architecture (identical contract locally and in production):

```text
Browser ──POST /api/neural──► Vite dev middleware (local)
                            └► api/neural.ts (Vercel function)
                                  │  validates + clamps context
                                  │  DEEPSEEK_API_KEY server-side only
                                  ▼
                            DeepSeek chat completions (thinking disabled)
Browser ◄── {text, source} ── sanitizes to plain text, ≤35 words
```

- Events: `level_start`, `key_collected`, `terminal_locked`.
- Context: section, keys collected/required, deaths, repaired node ids,
  failed-obstacle counts, play time, CODE SHIFT usage.
- 4 s client timeout / 8 s provider timeout; dedupe + success cache +
  failure cache; no request ever blocks input or physics.
- Output is untrusted plain text: control characters stripped, 35-word /
  220-char cap, never executed or used as state. AI cannot mutate physics,
  keys, score, progression, or win/loss.
- Failure modes (no key, 404/500/429, timeout, malformed) fall back
  immediately to authored lines; an E2E test proves OFFLINE status and
  continued play in static preview. Authored adaptive hints (pure
  thresholds: repeated section deaths, terminal touches, total deaths,
  never using CODE SHIFT in later levels) work with no provider at all.
- Production verified at deployment: `POST /api/neural` on the live URL
  returned HTTP 200 with `source: "llm"`. HUD shows real LIVE/OFFLINE
  status from actual request outcomes.

## 6. Assets

- **Images:** none loaded at runtime. 27 named Canvas textures generated
  at boot (`src/core/textures.ts`) — hero 12-frame sheet, tiles, keys,
  nodes/bridges, debug geometry, NEURAL avatar, antagonist/boss sprites.
  Live network logs show zero PNG requests.
- **Audio:** 14 synthesized WAVs (`scripts/generate-audio.mjs`): shared +
  per-level music loops and 11 SFX. Guarded playback survives deletion of
  `public/audio/` (tested with all WAV requests blocked).
- **External premium art:** prompts with exact specs live in
  `docs/asset-prompts/` (`ASSET_STATUS.md` tracks status honestly).
  Generated external files have **not** been produced or integrated, and
  no document claims otherwise.

## 7. Verification (actually run)

| Command | Result |
| --- | --- |
| `npm run validate` | PASS — 5 levels valid, 0 warnings |
| `npm run typecheck` | PASS |
| `npm run test` | PASS — **63 unit tests** (11 files) |
| `npm run build` | PASS |
| `npm run check` | PASS — identity + secret scan + validate + typecheck + unit + build (E2E not included) |
| `npm run test:e2e` | PASS — **16/16 Playwright tests** |

Coverage honesty:

- Unit tests cover pure systems (CODE SHIFT, Sequence Lock, Timed Bridge
  timer, ranking, save migration, NEURAL sanitization/hint thresholds,
  music transition state machine, level validation, game state).
- E2E drives the real built game in Chromium (boot, campaign flow, patch/
  shift/sequence/timed/boss interactions, checkpoint, results stats,
  Reduced Motion calm-on-resume, missing-audio boot, small-viewport fit,
  offline NEURAL). Objective-reaching steps use teleports for speed —
  clearly marked in the specs.
- **Full keyboard-only human playthrough: NOT VERIFIED.** A real-input bot
  (keyboard events only) completed the tutorial segment and naturally
  patched the first bridge, then died out in later platforming; no
  softlock or errors. A precise manual checklist is in
  `docs/PREMIUM_UPGRADE_REPORT.md`.
- **Physical touch-device testing: NOT VERIFIED** (no device; small-
  viewport fit tested at 800×450).
- Headed live runs on the dev server and the production URL verified
  rendering, live NEURAL, and screenshots (stored locally under
  `test-results/`, not committed).

## 8. Deployment

- Live: https://decodify-coders-assemble.vercel.app/
- Vercel project `decodify-coders-assemble`, linked to this GitHub repo
  (pushes to `main` auto-deploy). Vite build + `api/neural.ts` serverless
  function; DeepSeek env vars are production secrets in the dashboard.
- Verified after deployment: homepage 200, game renders to Title with no
  console errors, `/api/neural` returns live generated lines.

## 9. Known limitations

- Full keyboard-only campaign completion not yet human-verified (above).
- Physical touch-device play not verified.
- Demo video not yet recorded (plan below).
- External premium artwork not generated (Canvas/synth fallbacks ship).
- Live AI depends on the production provider key/quota; offline authored
  mode is complete without it.

## 10. Demo plan (2–3 minutes, to be recorded manually)

Target ≈ 2:45. Do not show `.env.local`, keys, or devtools with secrets.

| Time | Shot |
| --- | --- |
| 0:00–0:15 | Live URL in browser → Title screen; premise line. |
| 0:15–0:30 | Level Select; press `U` (judge shortcut), enter Level 1. |
| 0:30–1:05 | L1: movement/jump, Patch Node + bridge repair, 3 keys, relay gate. |
| 1:05–1:40 | L2: Sequence Lock A→B→C, Timed Bridge crossing, Safe Commit. |
| 1:40–2:05 | CODE SHIFT moment: debug platform/hazard route in L1 or L3. |
| 2:05–2:35 | L3 ROOT-0: telegraphed blocks, shift → Phase 2, patches → Phase 3, core terminal. |
| 2:35–2:50 | Ending rally cry + Result rank; quick `npm run check` PASS + repo/live links. |

Recording checklist: real keyboard gameplay for at least one full section
per level (no teleports), one live NEURAL line and one offline fallback
moment, `U` shortcut, and the check-gate PASS output.

## 11. Credits

Decode December starter kit (Forkship) for the Phaser/TypeScript/Vite
architecture and tooling, substantially extended with original campaign
levels, mechanics, characters, dialogue, code, Canvas art, and synthesized
audio by this project. No third-party assets are bundled.
