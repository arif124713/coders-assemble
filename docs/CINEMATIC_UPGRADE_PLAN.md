# Cinematic Upgrade Plan — Decodify: Coders Assemble

Baseline: commit `a79670a` on `main` (2026-12-08). `npm run check` PASS and
`npm run test:e2e` 6/6 at baseline; live dev-server browser run 19/19 with
`source:"llm"` NEURAL lines; offline fallback verified with the endpoint
blocked. This plan upgrades **presentation only** — geometry, physics,
objectives, progression, save format and the NEURAL contract stay untouched.

## 1. Current implementation (audit findings)

| Area | Current state |
| --- | --- |
| Stack | Phaser 3 + TypeScript (strict) + Vite; Registry entity factories, typed EventBus, JSON levels (`nexus-01/02`, starter `1-1/1-2`), `TUNING` physics, parallel HUD scene. |
| Identity/art | Zero loaded image files. 31 Canvas textures generated at boot in `src/core/textures.ts` (hero 8-frame 32×32 strip, Nexus tiles, keys, terminal, Patch Node/bridge). `docs`-starter `demo-*.png` unreferenced. |
| Player | `src/entities/Player.ts` + `src/content/player.ts` spec. Anims: idle `[0]`, run `[1-4]`, jump `[5]`, fall `[6]`, hurt `[7]`. Facing via `setFlipX`. No land/patch/victory anims. Body hitbox (16×24 @ offset 8,5) independent of 32×32 art. |
| NEURAL | NPC speech-bubble (`src/entities/Npc.ts`) + toasts from `GameScene`. Server endpoint `/api/neural` (Vite dev plugin + `api/neural.ts`), 4 s client timeout, dedupe/cache/failure-cache, authored fallback. Speech bubble has no portrait/typing. |
| Antagonist | Text-only “DOOM” terminal lines in Intro/Ending; no visual. |
| World | `src/core/background.ts`: 3-layer parallax Graphics (Nexus: motes, grid, portal ring, server towers, glitch bars). Gameplay bursts create a new particle emitter per event in `GameScene.burst()`. |
| Patch | `PatchNode` (prompt + glow, one-shot) → all linked `PatchBridge` tiles `repair()` together: body enable + 260 ms fade-in. |
| Intro | Single terminal panel, 17 lines revealed every 620 ms, Enter/Space/click skips (≈12 s total). |
| Ending | 6 text stages auto-advanced/skippable (`next()`), victory SFX at stage 3. |
| UI | HUD top bar (`HudScene`), `Button` containers, Title has START button, LevelSelect grid + `U`, Pause/Result panels. |
| Audio | 9 synthesized WAVs (`scripts/generate-audio.mjs`): one music loop + 8 SFX. Guarded playback `src/core/sfx.ts` (`playSfx`, single `startMusic('music')`, persisted mute). |
| Tests | Vitest 34 unit; Playwright 6 (boot/move, pause/restart, campaign, checkpoint, unlock, screenshots). Campaign test teleports to objectives. |

## 2. Upgrade approach (per phase, fallback-first)

1. **Protagonist (Phase 1):** redraw the Canvas hero with a distinctive
   coder silhouette (dark jacket, cyan tech accents, glowing wrist device,
   backpack, hair/face); extend the strip layout by adding `land`, `patch`,
   `victory` poses as *additional frames* via a second strip texture
   (`hero-actions`) if frame-count growth is cleaner than widening the
   8-frame sheet — decision: keep the 8-frame sheet contract for
   `PLAYER_SPEC` and add dedicated action frames in the same canvas
   (12-frame sheet: 8 existing + land/patch/victory unused by spec indices
   except new anim keys). Animation registration gains
   `player-land/patch/victory`; priority: hurt > patch (600 ms) > airborne >
   run/idle; landing detected on `blocked.down` transition plays `land`
   briefly. Physics/hitbox unchanged.
2. **NEURAL (Phase 1):** new `src/ui/NeuralDialogue.ts` — portrait (new
   Canvas texture `neural-avatar`), name plate, typewriter reveal, panel
   tweens; `Npc` uses it for NEURAL, generic bubble otherwise. Contextual
   icon dot per event is passed by GameScene toasts (kept as text toasts —
   no API change). `neural.wav` blip on first line per talk.
3. **Antagonist (Phase 1):** new Canvas texture `antagonist` (original
   armored silhouette, violet/green energy) shown as a glitching hologram
   in Intro (DOOM lines) and Ending stage 1, with `villain.wav` sting.
4. **World (Phase 2):** background gains animated DriftingData fragments
   (pooled Graphics tweens), a rotating portal ring segment, relay-tower
   beacon pulses; Patch repair becomes a left→right energy sweep
   (per-tile staggered alpha/body-enable ≤ ~350 ms total, keeping E2E
   timing), plus an energy-bolt tween from node to bridge; ambient
   particles become one recycled emitter in GameScene (kill old
   per-burst allocations for coins/keys only — bursts stay, capped).
   Camera shake already used on keys/stomp/terminal; add on patch/victory.
5. **Intro (Phase 3):** staged visuals keyed to line groups — network
   constellation (Graphics nodes/links) on system lines, red glitch flash
   on integrity errors, antagonist hologram fade/glitch for DOOM lines,
   NEURAL avatar pulse for activation, closing DECODIFY title card.
   Same lines, same skip semantics, ~same duration.
6. **Ending (Phase 4):** camera zoom-in on stage 1, antagonist hologram
   image + glitch slices, screen shake on commit interruption, zoom-out +
   flash on restore, reconnecting-node graphic on stage 3. Same 6 stages
   and `next()` contract (E2E calls `next()` 8×).
7. **UI (Phase 5):** HUD sci-fi panel: corner brackets, thin accent line,
   key tracker with mini key icons; Title/LevelSelect/Pause/Result get a
   shared corner-bracket helper (`src/ui/panel.ts`) — visual only, all
   existing text/interactive fields preserved for tests.
8. **Audio (Phase 6):** extend `generate-audio.mjs` — `neural.wav` (soft
   comm blip), `patch.wav` (energy sweep), `villain.wav` (low sting),
   `music-n1.wav`/`music-n2.wav` (distinct loops; `startMusic(scene,key)`
   switches per level, falling back to `music`). Regenerate WAVs; delete
   → guarded silence.

## 3. Files to modify / create

**Modify:** `src/core/textures.ts` (hero redraw + `neutral`/`antagonist`/
avatar textures), `src/core/animations.ts`, `src/entities/Player.ts`,
`src/content/player.ts` (only if frame indices change — prefer not),
`src/entities/Npc.ts`, `src/entities/PatchBridge.ts`, `src/entities/PatchNode.ts`,
`src/scenes/GameScene.ts` (patch sweep trigger, music per level, ambient
particles), `src/scenes/IntroScene.ts`, `src/scenes/EndingScene.ts`,
`src/scenes/HudScene.ts`, `src/scenes/BootScene.ts` (preload new audio),
`src/core/sfx.ts` (music key param), `src/core/background.ts`,
`scripts/generate-audio.mjs`, `README.md`, `docs/SUBMISSION.md`.

**Create:** `src/ui/NeuralDialogue.ts`, `src/ui/panel.ts`,
`docs/CINEMATIC_UPGRADE_PLAN.md` (this file),
`docs/asset-prompts/cinematic-upgrade/*.md` (9 prompts + `ASSET_STATUS.md`).

**Not touched:** level JSON geometry/objectives, physics/TUNING, save
format, `api/neural.ts` contract, InputManager bindings, registry types.

## 4. Asset requirements

No external generation is assumed. Everything ships as Canvas/WAV code
analogues integrated and tested now; the prompt files describe the
optional future generated replacements with exact dimensions/paths.
See `docs/asset-prompts/cinematic-upgrade/ASSET_STATUS.md`.

## 5. Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Anim changes break movement (priority fights) | Patch anim is time-boxed with a timestamp guard; land only on grounded transition; hurt still wins. |
| Patch stagger breaks bridge-collision timing/tests | Whole sweep ≤350 ms; body enables per tile as sweep passes; E2E waits 450 ms+. |
| Intro/Ending changes break skip tests | Same stage count, same `next()`/`finish()` semantics; visuals are additive objects destroyed per stage. |
| HUD fields renamed break E2E | Keep `livesText/keysText/coinsText/scoreText/toast` names & semantics. |
| New audio files missing in some deploy | All playback guarded (`cache.audio.exists`); preload list only adds keys. |
| Performance regressions | Ambient particles pooled/capped; no per-frame allocations in update paths added. |

## 6. Implementation sequence

Audit → asset prompts/status → Phase 1 (hero/NEURAL/antagonist textures +
anims + dialogue component) → Phase 2 (background/patch sweep/particles) →
Phase 3–4 (intro/ending staging) → Phase 5 (UI panels/HUD) → Phase 6
(audio gen + wiring) → Phase 7–8 (typecheck per phase; validate/test/
build/check/e2e; live headed browser run) → docs + commit/push.

## 7. Tests required

`npm run validate`, `typecheck`, `test`, `build`, `check`, `test:e2e`
after the final phase (typecheck + targeted unit/e2e at milestones).
Live headed run: START click, keyboard move/jump/patch, NEURAL live +
offline fallback, checkpoint, ending skip. A *complete keyboard-only*
playthrough of both levels is attempted only if feasible in reasonable
time; otherwise it is reported as NOT VERIFIED (physical touch also
NOT VERIFIED — no device). Missing-asset resilience: guarded audio +
texture fallbacks (verified by code inspection + preview build E2E).
