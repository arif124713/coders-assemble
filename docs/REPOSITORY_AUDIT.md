# Repository Audit — Decodify: The Debug Protocol upgrade

Baseline commit: `0fbfd50768541d9690bee58e4c790ee95fe95449` (`main`, clean tree).
Audit date: 2026-12-08 (local). No code was changed for this audit.

> Historical baseline document: Marvel-name mentions below describe the
> pre-rename text found at audit time. The rename to ROOT-0/Orin/Access Lab
> shipped in Debug Protocol Phase 1; current product docs are `README.md`
> and `docs/SUBMISSION.md`.

## Baseline results (actually run)

| Command | Result |
| --- | --- |
| `npm run check` | exit 0 — identity, secret scan, validate (4 levels), typecheck, 39 unit tests, build |
| `npm run test:e2e` | exit 0 — **11/11** Playwright tests |
| Live dev `:8000` (prior passes) | NEURAL `source:"llm"` verified; offline fallback verified; headed runs 14/14 + 8/8 |

## Current implementation, mapped to spec features

| Spec feature | Existing implementation | Gap / integration point |
| --- | --- | --- |
| Identity/narrative | Marvel names in Intro/Ending dialogue (`DOOM`, `Tony`, `Avengers Protocol`, `Stark`), `DOOM CORE` labels, `STARK LAB` section. Character art is original Canvas (no copied likenesses/assets). | **Rename pass required** (§3): ROOT-0 antagonist, ORIN mentor, `ROOT-0 CORE`, `ACCESS LAB`. Text/data only; art already original. |
| Patch Node/Bridge | `PatchNode` (E/F/touch, proximity prompt, one-shot), `PatchBridge` (hologram → scan sweep → collision at mid-sweep), restart resets. | Preserve. Sequence/Timed variants bolt on via node `linkId` conventions + new registries; do not touch existing repair timing. |
| CODE SHIFT | Does not exist. Closest: Surge overlay, `createBackground` theme variants, reduced-motion gating. | New `CodeShiftController` (pure logic) + `platform.debug`/`hazard.debug` entities + `Q` input intent + HUD mode label. GameScene owns sync (single authority). |
| Sequence Lock | Does not exist (L2's two nodes are geography-ordered). | Pure `SequenceLock` logic + PatchNode visual states (idle/correct/wrong/reset). Level JSON gains `sequence?: string[]`. Wrong-order activation must revert node visuals — needs a `PatchNode.resetPatch()` used only for sequence nodes. |
| Timed Bridge | Does not exist (`PatchBridge` is permanent). | New `TimedBridge` entity + pure countdown logic; occupancy guard via GameScene AABB check; warning blink in last 2 s. |
| Campaign levels | `nexus-01` (3 keys, 1 patch), `nexus-02` (2 patches, checkpoint, finale), starter `1-1/1-2` bonus. All validated, unlock-chained. | L1: add optional debug-platform secret + tutorial NEURAL line (objects only, no map edits). L2: add sequence trio + timed bridge over existing floors. L3: brand-new `nexus-03` JSON (new file; existing maps untouched). |
| Boss | None. `Goal` terminal completes levels; Ending is text-stage based. | New `Root0Boss` entity + phase logic orchestrated by GameScene (`boss: true` LevelDef). Goal touch gated while boss undefeated. |
| NEURAL adaptive | Client caches/dedupes/failure-caches; server (Vite plugin + `api/neural.ts`) clamps to 35 words, 4 s client timeout, authored fallback. Context = `{section, keysCollected, keysRequired}` only. | Extend context with deaths/nodes/failures/shift-usage/playtime (validated/clamped both ends). Adaptive authored hints from a pure threshold function. LIVE/OFFLINE HUD status via a new bus event from the client (real result only — never faked). |
| Results/save | `ResultScene` shows coins/score/lives/best. `SaveManager` v1 `{unlocked, best:{coins,score}}` with `migrate()` stub (version must be 1). | Extend `BestEntry` with optional `timeMs/rank`; `recordBest` merges min-time/better-rank; migration fills defaults for old entries; corrupted JSON already falls back to defaults (tested). |
| Game feel | Bursts pooled; landing/patch/victory anims exist; reduced-motion guarding extensive. | Add hit-stop (centralized in GameScene, timeScale restore on shutdown), landing/jump dust via GameScene ground-transition tracking, repair zoom pulse, music intensity rate on boss phases. |
| Audio | 14 synth WAVs, sequential music fades (fixed last pass), persisted mute. | Boss sting reuses `villain.wav`; intensity = playbackRate on the music instance (guarded). |
| Tests | 39 unit (incl. music state machine), 11 E2E (teleport objectives). | Add pure-logic unit suites (CodeShift, SequenceLock, TimedBridge, ranking, adaptive hints, neural sanitization/word-limit, save migration) + E2E for shift puzzle, sequence, timed expiry, boss phases, results stats. |

## Duplicate responsibilities / risks found

- **Objective-key handling is duplicated** between `GameState.collectKey`
  and GameScene HUD/goal sync — new key contexts (L3) must reuse both.
- **`RunResult` shape** is constructed in GameScene and consumed by
  Ending + Result; adding stats fields must be optional so starter-level
  and game-over paths keep compiling.
- **Registry list in localStorage saves** — old saves lack new fields;
  `migrate()` must default them, never reset progress.
- **E2E campaign test hard-codes flow** Intro→L1→Result→L2→Ending;
  adding L3 as finale changes `nextLevel` chain: L2's Result `Next:`
  must target L3, and L3 (finale) must not advertise starter levels.
  The existing campaign test must be extended, not weakened.
- `IntroScene.seen` is per-session static: L3 entry must not replay the
  intro (only `nexus-01` first entry does — already keyed by level id).

## Conflicts with the spec (reported before implementation)

1. **"Remove all Marvel references" vs existing dialogue** — resolved by
   rename pass (ROOT-0/ORIN); no art/likeness issues (all Canvas-original).
2. **Full human playthrough mandatory** — prior passes proved a scripted
   keyboard bot cannot reliably play precision platforming; full
   playthrough will be reported honestly (completed or NOT VERIFIED with
   checklist), never claimed from teleports.
3. **Vercel env configuration** — cannot be set from this environment
   (no Vercel dashboard access/token); documented as a manual step with
   exact variable names. Local live mode is verifiable end-to-end.
