# Risk Register — Debug Protocol upgrade

| # | Risk | Likelihood | Impact | Mitigation / status |
| --- | --- | --- | --- | --- |
| R1 | CODE SHIFT traps player inside newly-solid geometry | Medium | Softlock | Embed AABB check refuses the shift both ways with a toast; debug platforms are placed only in open air in level data. Unit + E2E covered. |
| R2 | Collision/visibility desync on debug entities | Medium | Unfair deaths | Single GameScene authority toggles body.enable + alpha/tint together in one method; E2E asserts body state matches mode. |
| R3 | Timed Bridge expires under player → unavoidable death | Medium | Unfair death | Occupancy grace: expiry rechecks every 500 ms while occupied; debug-platform return path in L2; checkpoint before the sequence section. |
| R4 | Sequence Lock wrong-order frustration/softlock | Low | Confusion | Wrong node resets visuals only (retryable); nodes are one-shot-capable again after reset; NEURAL progress lines. |
| R5 | L3 boss arena softlocks (keys unreachable, goal gated wrong) | Medium | Campaign blocked | Keys on debug routes tested in E2E; goal gate fails closed to a clear toast, never to a silent dead end; arena has Safe Commit + ground-level key. |
| R6 | Save migration wipes progress | Low | Data loss | `migrate()` defaults new optional fields; version stays 1 with additive fields; corrupted JSON already falls back safely; unit tests for old/corrupt saves. |
| R7 | NEURAL context extension leaks or breaks endpoint contract | Low | AI broken / secret risk | Same validation/clamp pattern both endpoints; numbers capped; no new secrets; offline fallback unchanged; sanitization unit-tested. |
| R8 | Rename pass breaks E2E text expectations | Medium | Red tests | Grep-driven rename; E2E updated where it asserts labels (none assert DOOM/Tony text today); full suite re-run per phase. |
| R9 | Scope creep destabilizes a green build | Medium | Regressions | Phase-gated commits; each phase ends green (typecheck + targeted tests) before the next begins; no geometry edits to L1/L2 maps. |
| R10 | Full human playthrough claimed without evidence | High if rushed | Dishonest report | Explicit rule: robot/keyboard attempts + teleport tests are reported as such; playthrough status stays NOT VERIFIED unless actually completed. |
| R11 | Vercel production env cannot be set from here | Certain | Live AI off in prod | Document exact dashboard variables; local live verified; game is fully playable offline regardless. |
