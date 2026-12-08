# Premium Upgrade Plan — Decodify: Coders Assemble

Baseline: `7932c06` on `main` (2026-12-08), working tree clean at audit.
Baseline evidence: `npm run check` PASS, `test:e2e` 6/6, headed live run
14/14 at `:8000`. Baseline screenshots (E2E `_screens` + cinematic live
run) in `test-results/` (local, git-ignored) were visually inspected.

## Audit findings (what remains after the cinematic pass)

| Area | State at baseline | Premium opportunity (this pass) |
| --- | --- | --- |
| Hero | 12-frame Canvas sheet; dark jacket `#22314f` blends into navy backgrounds at gameplay scale (see `shot-game1-start.png`) | Lighten jacket with cyan rim light, brighter pants/boots contrast, clearer hair/face separation — same frames/anim contract |
| NEURAL | `NeuralDialogue` panel (portrait/typewriter); replacement destroys previous panel; no scene-shutdown self-cleanup | Expression state (avatar tint by context), queue-safe replacement documented, shutdown cleanup hook |
| Antagonist | Canvas silhouette (oval helmet, eye slit, chest core) — reads abstract/dark at small size | Chrome plates, pauldrons, helmet ridge/jaw detail, brighter energy cracks so it reads as a character |
| Environments | One parallax system for both Nexus themes (palette differs only) | Theme-branched dressing: L1 relay beacons + mid skyline; L2 rising packet streams; keep hazards readable |
| Mid-game story | None between L1 completion and L2 | **Corrupted Reality Surge** at the 3rd key in `nexus-01`: non-blocking glitch/audio/NEURAL beat inside existing geometry, no damage/softlock |
| Patch/keys/checkpoint | Sweep + bolt, bursts, toasts already exist | Pooled burst emitter (no per-event allocation); animated HUD key pop already via toast — add key-counter pulse on change |
| UI | Brackets on HUD/Pause; Title/LevelSelect functional | Focus ring on selected LevelSelect card (already framed — verify visually), reduced-motion setting in Pause (persisted), guarded shakes/flashes |
| Audio | Per-level loops + switch in `startMusic` (hard cut) | Short fade-out/fade-in on music switch; no overlap; mute unchanged |
| Tests | 34 unit + 6 E2E (teleport objectives) | Add E2E: surge state, missing-audio boot, small-viewport layout; typecheck per milestone |

Non-goals (unchanged): level geometry, physics/TUNING, save format,
NEURAL API contract, Registry/EventBus patterns, dependencies.

## Implementation sequence

0. This plan + `docs/ART_DIRECTION.md` + premium prompts/status.
1. Hero redraw contrast pass; antagonist detail pass; NEURAL expression
   tint + shutdown cleanup. Typecheck + screenshot.
2. Theme-branched background dressing; pooled particle emitter in
   GameScene. Typecheck + screenshot L1/L2.
3. Corruption Surge mid-game event (flag + visuals + NEURAL line + sting),
   skippable by nature (non-blocking overlay ≤3 s, player keeps control).
4. Reduced-motion setting (Pause button + persisted flag, guards shakes/
   flashes/pulse tweens) and music-switch fade. Unit/E2E additions.
5. Full regression (`validate/typecheck/test/build/check/test:e2e`),
   headed live run with fresh screenshots (title, intro, L1, NEURAL,
   patch, L2, antagonist, ending, result), honest manual-playthrough
   status, `docs/PREMIUM_UPGRADE_REPORT.md`, SUBMISSION/README updates,
   commit + push.

## Risks

- Hero contrast pass could look washed out → verify at gameplay scale in
  screenshots before committing to it.
- Surge overlay must never hide hazards or block input → flashes are
  brief/low-alpha, no freeze, no collider changes; E2E asserts flag +
  continued playability.
- Reduced-motion flag must default OFF (current behaviour) so existing
  tests/screenshots are unaffected.
- Music fade must not leave two loops playing → stop/destroy old instance
  in the tween completion, guarded by try/catch like all audio code.
