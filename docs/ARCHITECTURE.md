# Architecture — Decodify: The Debug Protocol

Phaser 3.90 + TypeScript + Vite. Presentation-first upgrades on a stable
starter contract: Registry entity factories, typed EventBus, JSON levels,
`TUNING` physics, parallel HUD scene, guarded synth audio, server-side
NEURAL endpoint. No engine/framework additions; no Rust/WASM.

## Systems map

| Concern | Owner | Notes |
| --- | --- | --- |
| Reality state (CODE SHIFT) | `src/systems/CodeShift.ts` (pure) + `GameScene.toggleCodeShift/syncReality` | Single authority; embed-refusal; both debug groups sync together. |
| Sequence Lock | `src/systems/SequenceLock.ts` (pure) + `GameScene.trySequencePatch` | Level JSON `sequence: string[]`; wrong order resets node visuals. |
| Timed Bridge | `src/systems/TimedBridge.ts` (pure countdown) + `src/entities/TimedBridge.ts` | 8 s default, 2 s warning, occupancy grace; scene-clock based (pauses with the scene). |
| Boss | `src/entities/Root0Boss.ts`, orchestrated by GameScene | P1 blocks → P2 on first shift → P3 after 2 arena patches; goal gated in `handleGoal`. |
| Patch Nodes/Bridges | `PatchNode`/`PatchBridge` (unchanged timing) | Sequence nodes reuse them with reset/visual states. |
| NEURAL | `src/ai/neural.ts` client + Vite plugin / `api/neural.ts` | Context clamped both ends; sanitized ≤35 words; `adaptiveHintFor` authored fallbacks; `neural:status` bus → HUD (real outcome only). |
| Results/save | `src/systems/ranking.ts` (pure), `SaveManager` v1 additive fields | Best merge: max coins/score, min time, better rank; migration sanitizes. |
| Game feel | GameScene central controllers | Hit-stop single timer + shutdown restore; pooled burst emitter; reduced-motion checks at trigger time plus tracked ambient tweens calmed on Pause resume. |
| Audio | `src/core/sfx.ts` | Sequential music fades (latest wins), guarded playback, persisted mute/reduced-motion settings. |
| Progression | `worlds.ts` order: nexus-01 → nexus-02 → nexus-03 → 1-1 → 1-2 | `finale` only on nexus-03, so its Ending plays once at campaign end. |

## Invariants

- AI output is plain text and can never mutate state, collision or score.
- Optional assets (WAVs) may be deleted without breaking boot/play.
- Debug-mode geometry changes collision+visibility atomically per entity.
- Scene shutdown restores physics timeScale and destroys pooled FX,
  dialogue panels and boss-owned objects.
