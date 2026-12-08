# Premium Upgrade Report — Decodify: Coders Assemble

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
