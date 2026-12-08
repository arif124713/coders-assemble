# Premium Upgrade Report — Decodify: Coders Assemble

> **Status note (final documentation audit):** this report is a historical
> milestone record. Test counts and names inside it describe the passes at
> the time they ran. Current verified numbers (63 unit / 16 E2E / 5 levels)
> and the current three-level ROOT-0 campaign are authoritative in
> `README.md` and `docs/SUBMISSION.md`. Historical Marvel-name mentions
> below record the pre-rename LOW-baseline text, since removed from the game.

- **Starting commit:** `7932c064954ba649492c9b2b87f0c5e53cc85e5d`
- **Final commit:** this change (see `git log` on `main`)
- **Branch:** `main` · **Engine:** Phaser 3.90 + TypeScript + Vite (unchanged)
- **Plans:** `docs/PREMIUM_UPGRADE_PLAN.md`, `docs/ART_DIRECTION.md`,
  prompts + status in `docs/asset-prompts/premium-upgrade/`

## What was implemented

1. **Hero readability pass** — lightened jacket (`#2e4a73`), cyan rim
   light, teal hair streak, smaller eye whites. Same 12-frame contract,
   hitbox and physics untouched.
2. **Antagonist detail pass** — pauldrons, segmented chest plates, helmet
   ridge + jaw guard on the original Canvas hologram; reads as an armored
   figure at intro/ending size (verified in screenshots).
3. **NEURAL** — expression tone in `NeuralDialogue` (calm/warm portrait
   tint + nameplate color), `Npc.say()` force-show for event beats, and
   scene-shutdown self-cleanup. Replacement of a live panel is safe
   (previous panel destroyed first); gameplay never awaits the network.
4. **Environments** — theme-branched dressing in the existing parallax:
   L1 pulsing relay beacons, L2 rising packet streams. Hazards/platforms
   remain the brightest elements (screenshot-checked).
5. **Mid-game event — Corrupted Reality Surge** (`nexus-01`, at 3/3 keys):
   villain sting, glitch-bar overlay, camera shake/flash (reduced-motion
   guarded), toast + NEURAL warm-tone line. Non-blocking, no damage, no
   collider/input changes; can be “skipped” by simply playing through it.
   Covered by a new E2E test asserting the one-shot flag + continued play.
6. **UI/UX** — Pause gains a persisted **Reduced motion** toggle
   (localStorage `decodify.reduced-motion.v1`, default off) that guards
   shakes/flashes/background pulses and the HUD key pulse; HUD key
   counter pulses on collection. Pause-button depth bug found in
   screenshots (buttons under the new panel) fixed and re-verified.
7. **Audio** — `startMusic` now fades the old loop out (350 ms) before
   stopping/destroying it on a per-level switch; still guarded, still
   mute-persisted, silent fallback intact.
8. **Performance** — GameScene bursts now use one pooled particle emitter
   per attempt instead of allocating a new emitter per burst.

## Assets

- **Generated this pass:** none external. All improvements are Canvas/WAV
  code analogues (existing pipeline), integrated and tested.
- **Awaiting external generation:** hero sheet, NEURAL portrait,
  antagonist, both background layer sets, key icons, portal strip,
  corruption sheet, key art, produced music — copy-ready prompts with
  dimensions/paths in `docs/asset-prompts/premium-upgrade/`, status in
  its `ASSET_STATUS.md`. No prompt is claimed as an asset.

## Verification (actually run, 2026-12-08)

| Command | Result |
| --- | --- |
| `npm run validate` | PASS — 4 levels valid, 0 warnings |
| `npm run typecheck` | PASS — exit 0 (also at each milestone) |
| `npm run test` | PASS — 34/34 unit tests |
| `npm run build` | PASS — production bundle in `dist/` |
| `npm run check` | PASS — identity, secret scan, validate, typecheck, tests, build |
| `npm run test:e2e` | PASS — **9/9** (incl. new: surge state, missing-audio boot, small-viewport fit) |
| Headed live run vs dev server `:8000` | PASS — 8/8 checks after fixes: keyboard segment, live NEURAL `source:"llm"` typed in panel, surge at 3/3, both Patch Nodes, checkpoint pause/reduced-motion toggle on→off persisted, ending hologram (alpha 0.9) + zoom 1.12 |
| Offline NEURAL | Covered by static-preview E2E (endpoint 404 → authored) + prior blocked-route run |

Screenshots (actual game, local `test-results/premium-*.png`): title,
intro hologram, L1 keyboard segment, NEURAL panel, surge, L2/checkpoint,
patch, pause (buttons fixed), ending. The keyboard-only bot segment
advanced from spawn, collected a coin, and died at the first unpatched
pit — i.e. a **partial** real-input segment only.

## Manual playthrough status

**NOT VERIFIED** — a complete keyboard-only campaign playthrough (both
levels, no teleports) was not performed; objective traversal in tests
uses teleports as before. Recommended before demo recording. Physical
touch-device testing also NOT VERIFIED (layout/touch code unchanged;
small-viewport canvas fit is tested at 800×450).

## Performance observations

No new per-frame allocations in update paths; burst allocation removed;
background animation is tween-driven on a capped object count (14
fragments/streams). Full-suite runs show no console/page errors; chunk
size warning from Vite is the pre-existing Phaser bundle notice only.

## Remaining defects / limitations

- Demo video still to be recorded manually (plan in SUBMISSION §11).
- Production (Vercel) live NEURAL still needs the dashboard env var;
  local dev live mode is verified.
- External premium artwork not generated (prompts ready, Canvas in use).
- Full input-only playthrough and physical touch testing not verified.

## Deployment status

Code pushed to `main` on GitHub (`arif124713/coders-assemble`); a local
dev server continues to run at `http://localhost:8000` for immediate
play. No production deployment was changed by this pass.

---

## Corrective audit addendum (baseline `184242bcb04215a406367c8f6657175b6ed3a26b`)

Final commit: HEAD of `main` containing this addendum (see `git log`).

### 1. Music crossfade — fixed and tested

`startMusic` no longer starts the new track during the fade. New state
machine in `src/core/sfx.ts`: fade old (guarded manual `setVolume` ramp —
tweening a Phaser sound's `volume` property throws after destroy,
caught by the new E2E) → stop/destroy old → start latest pending track.
Rapid switches coalesce (latest wins, stale completions idle), a 500 ms
timer backup completes transitions whose scene/tweens died mid-fade, and
`musicDebugState()` exposes the state. Unit tests
(`tests/unit/musicTransition.test.ts`, 5 tests, fake sound scene):
A→B ordering, rapid A→B→C→D coalescing (C never created), same-track
no-op, missing-loop fallback, backup completion. All pass.

### 2. Reduced motion — completed

Audited every shake/flash/zoom/looping tween in `src/`. Now guarded:
locked-terminal shake, stomp shake, death shake, LevelSelect locked
shake, Intro flash + hologram jitter + constellation pulse, Ending
zooms, Title hero bob/run (static idle instead), Player invulnerability
blink (static alpha) and death pop (fade only), Checkpoint/PatchNode
activation tweens, Coin/Key/Goal/PatchNode pulses, background ambient
tweens. Toggling in Pause takes effect on resume: tracked ambient
tweens are stopped via the registry (`calmAmbientTweens`) and Patch
Node pulses via `setCalm`; trigger-time effects re-check the preference
every use. Essential feedback (color/text/state) is preserved. New E2E:
toggle ON in Pause → resume → all registered ambient tweens stopped.

### 3. Particle lifecycle — audited

Pooled emitter: one per attempt, field cleared on scene shutdown
(explicit `destroy()` in the shutdown handler, previously implicit via
display-list teardown). Fallback one-off emitter only exists if the pool
is inactive and self-destroys after 700 ms (scene-timer callbacks are
removed on shutdown; the emitter is display-list owned regardless).
No unbounded creation: bursts reuse the pool (asserted in the dialogue
E2E via `burstEmitter.active`).

### 4. NEURAL lifecycle — hardened

`NeuralDialogue.destroy()` now explicitly removes the portrait pulse
tween and kills container/portrait tweens before destroying objects;
`show()` replacement destroys the prior panel first (timers, tweens,
portrait). GameScene async NEURAL replies carry an attempt token
(`runToken`) — replies from destroyed/restarted attempts are dropped
in all three events. New E2E: repeated talk/away/talk leaves exactly
one dialogue container.

### 5. Keyboard-only playthrough — NOT VERIFIED

A real-input bot (keyboard events only, zero position writes) played
`nexus-01` from the title screen on the dev server: it walked the
tutorial, naturally activated the relay Patch Node with `E`, collected
coins, reached `x≈927`, died 3 times in later platforming (Data
Block/spring precision), and ended on the functional Game Over screen
(no softlock, no console errors). It did **not** complete either level,
so a full keyboard-only campaign playthrough is explicitly
**NOT VERIFIED**. Automated objective tests still teleport.

Manual checklist for a human verifier:

1. Title → click START → Level Select → `nexus-01` → skip Intro (Enter).
2. Walk/jump the tutorial ledges; bump NEURAL (panel + typed line).
3. At the red Patch Node press `E`; cross the repaired bridge.
4. Ride the moving Data Block; use the Turbo spring on the far platform.
5. Collect Access (ledge above 2nd NEURAL), Override (spring ledge),
   Root (final-section ledge; NEURAL hints if missed). At 3/3 expect
   the Corruption Surge toast/glitch — control must remain responsive.
6. Touch the Campus Relay → Result → Next.
7. `nexus-02`: patch the relay bridge (`E`), spring to the packet
   stream, take the upper one-way route, touch Safe Commit (fall once
   and confirm respawn there with bridges intact), ride the moving
   platform, patch the core bridge, reach the Doom Core terminal.
8. Ending: Enter through stages (or wait) → Result. Spot-check Pause →
   Reduced motion ON, resume, confirm a locked-terminal shake no longer
   moves the camera but the toast still shows; toggle OFF again.

### 6. Final regression (actually run)

| Command | Result |
| --- | --- |
| `npm run validate` | exit 0 — 4 levels valid, 0 warnings |
| `npm run typecheck` | exit 0 |
| `npm run test` | exit 0 — **39/39** (34 prior + 5 music-transition) |
| `npm run build` | exit 0 |
| `npm run check` | exit 0 — PASS (identity, secret scan, validate, typecheck, tests, build) |
| `npm run test:e2e` | exit 0 — **11/11** (incl. surge, missing-audio, small viewport, dialogue replacement, reduced-motion calm-on-resume) |
| Headed live run `:8000` (prior pass, still valid code paths) | live NEURAL lines `source:"llm"`, offline fallback verified earlier |

Physical touch-device testing: **NOT VERIFIED** (no device; touch layout
code unchanged, 800×450 fit tested). Missing-audio boot: covered by E2E
(all `.wav` requests aborted → game boots and plays). No browser console
errors in the final E2E run.

### Remaining defects

None known-critical. Open items unchanged: demo video (manual),
production Vercel env var, external premium art (prompts ready; Canvas
fallbacks integrated — `ASSET_STATUS.md` remains honest), full
keyboard-only playthrough (checklist above).

---

## Debug Protocol addendum (final commit: HEAD of `main` at push)

Baseline `184242bcb04215a406367c8f6657175b6ed3a26b`. Audit, plan and risk
register in `docs/REPOSITORY_AUDIT.md`, `docs/IMPLEMENTATION_PLAN.md`,
`docs/RISK_REGISTER.md`; architecture in `docs/ARCHITECTURE.md`.

**Implemented & tested**

- **CODE SHIFT (`Q`)** — pure controller + `platform.debug`/`hazard.debug`
  entities with atomic collision/visibility sync, embed-refusal, HUD mode
  label, touch button; taught via an optional L1 secret route.
- **Sequence Lock** — pure logic; A→B→C on L2's upper route, wrong order
  resets node visuals; completion opens the bridge.
- **Timed Bridge** — 8 s default, warning blink, occupancy grace,
  reactivation via completed sequence nodes; debug-platform return path.
- **Level 03 + ROOT-0 boss** — three phases (telegraphed blocks → shift
  escalation → shield-down), health pips, contact/block damage, goal
  gating; E2E caught and fixed a gate-deadlock bug before shipping.
- **Results/ranking/save** — time/deaths/keys/patches/secrets + rank
  S/A/B/C (deterministic pure function); best merge (min time, better
  rank); sanitized migration of old/corrupt saves.
- **NEURAL adaptive** — extended clamped context on both endpoints,
  threshold-based authored hints (`pendingHint` survives restart),
  real LIVE/OFFLINE HUD status from actual request outcomes.
- **Game feel** — centralized hit-stop, landing/jump dust, repair zoom
  pulse, per-phase music rate.
- **Narrative/IP** — all Marvel references removed from game text/data
  (ROOT-0 antagonist, Orin mentor, Access Lab); art was already original.

**Verification (actually run on final code)**

| Command | Result |
| --- | --- |
| `npm run validate` | exit 0 — **5 levels valid**, 0 warnings |
| `npm run typecheck` | exit 0 |
| `npm run test` | exit 0 — **63/63** (incl. CodeShift, SequenceLock, TimedBridge, ranking, save migration, NEURAL sanitize/hints, music transitions) |
| `npm run build` | exit 0 |
| `npm run check` | exit 0 — PASS |
| `npm run test:e2e` | exit 0 — **16/16** (shift sync, sequence+timed lifecycle, boss phases→Ending, results stats, NEURAL context/OFFLINE, reduced motion, missing audio, small viewport) |
| Headed live `:8000` | CODE SHIFT visual + NEURAL LIVE verified; boss arena/phase-3/ending screenshots reviewed (`test-results/debugproto-*.png`, local) |

**Manual playthrough status: NOT VERIFIED.** A keyboard-only bot on the
final build (real key events only, no position writes) naturally patched
the L1 relay bridge, reached x≈927, and died out in later platforming —
no softlock or console errors, but neither level was completed by input
alone. The 8-step human checklist in the corrective addendum above
remains the verification path. Physical touch testing: NOT VERIFIED.

**Deployment/demo:** code pushed to `main`; local dev server at
`:8000`. Production Vercel env vars (`DEEPSEEK_API_KEY` etc.) must be set
in the Vercel dashboard — no token is available in this environment, and
none is committed. The 2–3 minute demo video remains a manual recording
(plan in SUBMISSION §11, updated shots for CODE SHIFT/boss recommended).
