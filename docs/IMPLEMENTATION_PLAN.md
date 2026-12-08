# Implementation Plan — Decodify: The Debug Protocol

Baseline `0fbfd50`, clean tree, `check` + E2E 11/11 green. Phases are
committed separately; typecheck + relevant tests run after each phase.

## Phase 0 — Audit (done)
`docs/REPOSITORY_AUDIT.md`, this plan, `docs/RISK_REGISTER.md`.

## Phase 1 — CODE SHIFT + narrative rename
- `src/systems/CodeShift.ts` — pure controller (mode, usage count,
  embed-refusal rule), unit-tested.
- Entities: `platform.debug` (hologram ↔ solid), `hazard.debug`
  (active normal-only) in `src/entities/DebugPlatform.ts` /
  `DebugHazard.ts`; registered in `src/content/index.ts` +
  `src/data/entityTypes.ts`; new Canvas textures in `textures.ts`.
- Input: `Q` intent in `InputManager` (`consumeCodeShift`), touch `Q`
  button in `TouchControls`.
- GameScene: single `toggleCodeShift()` authority — syncs both groups'
  collision+visibility together, embed check (AABB inset) refuses with
  toast, emits `codeshift:changed`; HUD mode label (`DEBUG MODE`/`NORMAL`).
- Level 1: optional debug-platform secret route (objects + coins only)
  + NEURAL tutorial line mentioning `Q`.
- Rename pass: DOOM→ROOT-0, Tony→ORIN (mentor), Stark→Access Lab,
  `DOOM CORE`→`ROOT-0 CORE` across scenes/JSON/textures comments.
- Tests: unit controller; E2E shift reveals platform + hazard toggles.

## Phase 2 — Sequence Lock + Timed Bridge (in Level 2)
- `src/systems/SequenceLock.ts` pure logic (advance/reset/complete).
- `PatchNode.resetPatch()` + sequence tint states; GameScene routes
  `seq-*` linkIds through the lock; completion activates timed bridges.
- `src/entities/TimedBridge.ts` + pure countdown in
  `src/systems/TimedBridge.ts` (default 8000 ms, warning <2000 ms,
  occupancy-extended grace). `patch.bridge.timed` registry type with
  `durationMs` spec.
- L2 objects: three sequence nodes on existing floors (left→right route)
  + timed bridge to a coin cache with debug-platform return path.
  Level JSON gains `sequence: ["seq-a","seq-b","seq-c"]`.
- Tests: unit (lock, timer), E2E (wrong order resets, correct order
  activates, expiry + occupancy grace).

## Phase 3 — Level 03 + ROOT-0 boss
- `src/levels/world1/nexus-03.json`: arena on existing format; debug
  platforms/hazards, 3 keys, 2 patch nodes, Safe Commit, ROOT-0 Core
  goal. Registered in `worlds.ts` between `nexus-02` and starters.
- `src/entities/Root0Boss.ts` + new Canvas texture: hover boss, health
  pips, telegraphed falling blocks (P1), faster attacks after first
  Debug activation (P2), vulnerable after both patches (P3).
- GameScene: boss spawn/overlap damage, phase toasts/HUD bar, goal
  gating until defeated, defeat burst → existing Ending flow.
- Tests: validator (auto), E2E boss phase transitions + completion.

## Phase 4 — Results, ranking, save
- `src/systems/ranking.ts` pure deterministic rank (time/deaths/keys).
- GameState/GameScene track time, deaths, patches, secrets (debug
  platform first-touch). `RunResult` gains optional stats.
- `SaveManager`: `BestEntry {coins, score, timeMs?, rank?}`, merge
  rules (max coins/score, min time, better rank), migration defaults.
- `ResultScene`: time, deaths, keys, patches, secrets, rank, best
  comparison; Retry/Next unchanged.
- Tests: ranking units, save migration units, results E2E fields.

## Phase 5 — NEURAL adaptive companion
- Context extension end-to-end (client type, both server endpoints
  clamp/validate): deaths, repairedNodes, failedObstacles, playTime,
  codeShiftUsage.
- Pure `adaptiveHintFor()` thresholds → authored lines via `Npc.say()`
  after respawn (pending-hint survives scene restart).
- LIVE/OFFLINE HUD status from real client outcomes (`neural:status`
  bus event; never faked). Export sanitizer for word-limit unit tests.
- Tests: sanitization/word-limit/hint-threshold units; offline E2E
  (existing forced-fallback path) + live check on dev server.

## Phase 6 — Game feel
- Centralized hit-stop (~60 ms physics timeScale, restored on shutdown,
  reduced-motion guarded), landing/jump dust, repair zoom pulse,
  music intensity rate by boss phase. No scattered pause timers.

## Phase 7 — Verification, docs, release
- Full regression (validate/typecheck/test/build/check/e2e), headed
  live run with screenshots, keyboard-only playthrough attempt with
  honest status + manual checklist, README/architecture updates,
  SUBMISSION final report, commit + push per phase.
- Vercel env vars documented (dashboard step — no token here);
  demo video remains a manual recording (plan updated).
