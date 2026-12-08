# Submission report — Decodify: Coders Assemble

- **Repository:** <https://github.com/arif124713/coders-assemble>
- **Branch:** `main`
- **Report date:** 2026-12-08
- **Status:** playable build complete and validated. One manual submission item
  remains: record the 2–5 minute demo video using the plan below.

## 1. Competition compliance

| Item | Status | Evidence |
| --- | --- | --- |
| R1 — Keep the name Decodify | **PASS** | `npm run check` identity check passed. Title scene, `index.html` tab title, `README.md` and `package.json` all retain **Decodify**; **Coders Assemble** is only the subtitle/rally cry. |
| R2 — Playable build | **PASS** | Playwright boots the production build and completes Title → Level Select → Intro → `nexus-01` → Result → `nexus-02` → Ending → Result with zero collected console/page errors. A separate live-browser run against the Vite dev server (real keyboard/mouse, `START` button click) also passed 19/19 checks including live NEURAL lines. |
| R3 — Two qualifying levels | **PASS** | `nexus-01` “Broken Campus Relay” and `nexus-02` “The Shifting Network” are separately registered, selectable/unlockable, validated levels with distinct maps, themes, pacing, goals and exit behavior. `npm run validate` reports 4 levels valid, 0 warnings. |
| R4 — Original custom mechanic | **PASS** | Patch Node + Patch Bridge implemented. The campaign test repairs both nodes in `nexus-02` and verifies their linked bridge bodies become solid. |
| R5 — Polish and feedback | **PASS** | Section HUD labels, `KEYS n/3`, locked-terminal feedback, Patch Node prompt, repair flash/particles/sound, bridge activation, Safe Commit checkpoint toast/flash, coins/score, pause and restart feedback. Screenshots and Playwright checks confirm the states. |
| R6 — README summary | **PASS** | README documents both levels, the Patch Node mechanic, every control, generated asset credits, optional NEURAL behavior and offline fallback, install/run/validate/build commands. |
| R7 — Clean repo, check gate, video | **NOT VERIFIED** | Repository is clean and contains no `node_modules`, `.env.local` or secrets. `npm run check` exits 0. The timestamped demo plan exists below, but the actual 2–5 minute video has not been recorded yet. |
| Judge shortcut — `U` | **PASS** | Playwright presses `U` on Level Select and confirms every registered level unlocks; the test then starts a starter level. |

## 2. Levels

| Level | Name | What changed | How to reach it |
| --- | --- | --- | --- |
| `nexus-01` | **Broken Campus Relay** | New 64×20 Nexus map in three HUD sections (Stark Lab → Broken Relay → Relay Core). Moving Data Block, Turbo Boost spring, spikes, two Walkers, one teaching Patch Node and three mandatory security keys (Access / Override / Root). Goal terminal is locked until 3/3 keys. | First Level Select card; unlocked by default. |
| `nexus-02` | **The Shifting Network** | New 64×20 violet `network` map with a vertical packet-stream route, two mandatory Patch Nodes, a wide broken span, spring launch, moving platform, upper one-way route, Walkers, spikes, a Safe Commit checkpoint before the hardest climb, and the finale Doom Core terminal. No keys: the challenge is bridge repair + platforming. | Completing `nexus-01` unlocks it; the Result screen offers Next. |

The starter levels `1-1` / `1-2` remain as bonus stages after the campaign.
Press `U` on Level Select to unlock every registered level immediately.

## 3. Custom mechanic — Patch Node / Patch Bridge

- **Behavior:** a red console sits on the route. Its linked bridge is visible as
  a faint hologram but has no collision. Stand close, see the `E PATCH` prompt,
  press `E` (or `F` / the touch `E` button). The node turns cyan, the bridge
  fades in and becomes solid for the rest of the level. Nodes are one-shot and
  reset on level restart. A missed interaction cannot softlock progress.
- **Teaching:** `nexus-01` uses one bridge to cross the widened first gap.
  `nexus-02` requires two repairs: the lower relay span and the upper core span.
- **Source files:** `src/entities/PatchNode.ts`,
  `src/entities/PatchBridge.ts`, `src/content/index.ts`,
  `src/scenes/GameScene.ts`, `src/systems/InputManager.ts`,
  `src/ui/TouchControls.ts`, `src/core/textures.ts`, `src/types.ts`.

## 4. Characters and story

**Original characters**

- **NEURAL** — the surviving Nexus AI. Mentor and comic relief; the teammate who
  explains the corrupted codebase without taking control away from the player.
- **The Coder** — the player. An ordinary developer recruited because
  superheroes cannot punch self-modifying code. The relatable arc is
  imposter syndrome → “I can fix this” → assembly.

**Marvel references retained by team choice**

- **Doctor Doom** — the antagonist who seized root access. Appears through
  original terminal/hologram text only.
- **Tony Stark / the Avengers** — frame the mission and the “Coders Assemble”
  rally cry. They appear through original text only.

No film footage, official artwork, actor likenesses, copied film dialogue,
soundtrack or voice imitations are used. This is an unofficial, non-commercial
hackathon prototype, not an official Marvel/Disney product.

## 5. AI — NEURAL (optional)

- **Architecture:** browser → same-origin `POST /api/neural` → provider. Local
  dev uses the Vite middleware in `vite.config.ts`; production uses
  `api/neural.ts` (Vercel serverless). The browser never receives a provider
  key.
- **Server-only configuration:** `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`
  (default `https://api.deepseek.com`), `DEEPSEEK_MODEL` (default
  `deepseek-flash`). Copy `.env.example` → `.env.local`; never commit it.
- **Fallback:** missing key, 404/500/429, timeout (8 s), malformed JSON or an
  invalid event returns `{ text: null, source: 'fallback' }`; the game always
  uses authored NEURAL lines and remains playable. Requests are asynchronous,
  deduplicated, failure-cached and never block input or physics.
- **Safety:** responses are clamped to plain text, length-limited and cannot
  mutate keys, geometry or win/loss state.
- **Current live status (verified 2026-12-08):** live-tested end-to-end with
  the team's own key in a local, git-ignored `.env.local` (nothing secret is
  committed). Direct provider checks passed (`GET /models` 200; chat
  completions 200). One real bug was found and fixed this way: the
  reasoning-class model spent an 80-token budget entirely on hidden
  reasoning and returned empty content — both endpoints now send
  `thinking: { type: 'disabled' }` with `max_tokens: 160`. In a live
  Chromium run against `npm run dev`, all three events (`level_start`,
  `key_collected`, `terminal_locked`) returned HTTP 200 with fresh generated
  text (`source: 'llm'`), the `level_start` line appeared verbatim in
  NEURAL's speech bubble ahead of the authored fallback, and gameplay never
  blocked. Re-running the same flow with `/api/neural` requests aborted
  restored the authored first line ("Hello, developer…") with movement
  unaffected. Production still needs the same server-side env var set in
  the Vercel dashboard; without it the deployed build uses fallback mode.
- **Offline test:** run `npm run build && npm run preview` (static preview has
  no `/api/neural`) or remove `.env.local`; the game boots and completes with
  authored dialogue.
- **Live test:** add a key to `_starter_audit/.env.local`, run `npm run dev` and
  trigger a NEURAL event. Do not show `.env.local` or the key in the demo.

## 6. Assets and credits

- All game art is original Canvas drawing code in `src/core/textures.ts` and
  `src/core/background.ts` (33 generated textures: 12-frame hero sheet with
  land/patch/victory poses, tiles, keys, Patch Nodes, NEURAL avatar,
  antagonist hologram…). No image files are loaded at runtime — a live
  browser session made zero `.png` requests. The starter's `demo-*.png`
  examples in `public/assets/` are present but unreferenced (loaders
  commented out in `PreloadScene`). External generated replacements are
  specified in `docs/asset-prompts/cinematic-upgrade/` with status in its
  `ASSET_STATUS.md` (Canvas analogues are the integrated assets today).
- All audio is synthesized by `scripts/generate-audio.mjs` into
  `public/audio/*.wav` (14 files: shared + per-level music loops and
  jump/coin/key/stomp/spring/hurt/terminal/victory/neural/patch/villain
  SFX), loaded by `PreloadScene` and played through the guarded
  `src/core/sfx.ts`. No third-party music or sound is bundled.
- The starter code/Canvas art comes from the Decode December starter
  (Forkship), modified for Coders Assemble. README credits it.
- Marvel names are used as original fan-inspired text only; see the IP warning
  above. No official assets are included.

## 7. Validation

Run on 2026-12-08 from `_starter_audit`:

| Command | Result |
| --- | --- |
| `npm run validate` | **PASS** — 4 levels valid, 0 warnings |
| `npm run typecheck` | **PASS** — exit 0 |
| `npm run test` | **PASS** — 63/63 unit tests across 11 files (incl. CodeShift, SequenceLock, TimedBridge, ranking, save migration, NEURAL sanitize/hints, music transitions) |
| `npm run build` | **PASS** — production bundle written to `dist/` |
| `npm run check` | **PASS** — identity, secret scan, validate, typecheck, tests and build all passed |
| `npm run test:e2e` | **PASS** — 16/16 Playwright tests (incl. CODE SHIFT sync, sequence+timed lifecycle, boss phases to Ending, results stats, NEURAL context/OFFLINE) |
| Live browser vs `npm run dev` (manual script, port 4318) | **PASS** — 19/19 checks: START-button click path, `U`, Mira intro text, keyboard move/jump, live `source:'llm'` NEURAL for all 3 events incl. the speech bubble, both Patch Nodes, checkpoint activation, Ending, 9 WAV files loaded, 0 PNG requests, no page errors |
| Live offline fallback (same browser, `/api/neural` aborted) | **PASS** — NEURAL kept its authored first line and the player kept moving with zero page errors |
| Cinematic live run vs dev server on `:8000` (headed Chromium) | **PASS** — 14/14 checks after fixing one bug it caught: Ending `zoomTo` argument order (zoom became 1000×/black screen) corrected to this Phaser version's `zoomTo(zoom, duration)` signature and re-verified (hologram alpha 0.9, zoom 1.12 → 1). Intro hologram, NEURAL typewriter panel, patch sweep, checkpoint, pause brackets and all 14 WAVs verified; screenshots in `test-results/cine-*.png` (local only) |

The E2E suite runs the production build through `vite preview`. That static
preview intentionally has no `/api/neural` endpoint; the expected 404 is
filtered and demonstrates the offline fallback.

## 8. Browser test

Automated browser playthrough covers:

- clean boot → Title → Level Select → Intro → `nexus-01`;
- touching the campus relay with 0/3 keys does **not** finish the level;
- collecting all three keys updates the HUD to `3/3`;
- completing `nexus-01` unlocks `nexus-02` and shows Result (not Ending);
- `nexus-02` repairs both Patch Nodes and enables both bridge bodies;
- the Safe Commit checkpoint in `nexus-02` activates on touch and a
  subsequent fall respawns the player there (one life lost) with the
  repaired bridge still solid, instead of restarting the level;
- the Doom Core terminal plays the Ending, which reaches Result;
- pause overlay, resume and `R` restart reset the player to the authored spawn;
- `U` unlocks all levels on Level Select;
- no unexpected console errors or page errors.

**Not performed:** a full human input-only run of both levels from start to
finish. The campaign test teleports to objectives for speed. The level data is
validated and the routes were inspected via screenshots, but a final manual
playthrough is recommended before recording.

## 9. Changed files (grouped)

- **Levels/progression:** `src/levels/world1/nexus-01.json`,
  `src/levels/world1/nexus-02.json`, `src/levels/worlds.ts`,
  `src/systems/LevelManager.ts`, `src/systems/GameState.ts`,
  `src/systems/SaveManager.ts`, `src/types.ts`.
- **Patch mechanic:** `src/entities/PatchNode.ts`,
  `src/entities/PatchBridge.ts`, `src/entities/Checkpoint.ts`,
  `src/content/index.ts`, `src/scenes/GameScene.ts`,
  `src/systems/InputManager.ts`, `src/ui/TouchControls.ts`,
  `src/core/textures.ts`, `src/data/entityTypes.ts`.
- **Campaign scenes/HUD:** `src/scenes/IntroScene.ts`,
  `src/scenes/EndingScene.ts`, `src/scenes/HudScene.ts`,
  `src/scenes/ResultScene.ts`, `src/scenes/LevelSelectScene.ts`,
  `src/scenes/PauseScene.ts`, `src/scenes/BootScene.ts`,
  `src/config/theme.ts`, `src/core/background.ts`, `src/data/legend.ts`.
- **Objective keys:** `src/entities/ObjectiveKey.ts`,
  `src/entities/Goal.ts`, `src/content/index.ts`.
- **AI/API:** `api/neural.ts`, `src/ai/neural.ts`, `vite.config.ts`,
  `.env.example`, `docs/AI.md`.
- **Audio:** `public/audio/*.wav`, `src/core/sfx.ts`,
  `scripts/generate-audio.mjs`, `docs/asset-prompts/ASSET_PROMPTS.md`.
- **Tests/docs:** `tests/e2e/*.spec.ts`, `tests/unit/*.test.ts`,
  `README.md`, `docs/SUBMISSION.md`.

## 10. Remaining risks

1. **Demo video not recorded** — the plan below is ready; the team must capture
   and upload the final 2–5 minute video.
2. **No full human playthrough** — automated tests use teleports for objective
   checks. Do one clean keyboard run before recording.
3. **Live AI in production** — local live mode is verified (see §5), but the
   Vercel deployment still needs `DEEPSEEK_API_KEY` set as a server-side env
   var, and live lines depend on key quota and the provider's current model
   alias. The repo default remains authored/offline mode.
4. **Touch controls** — the touch `E`/pause targets are implemented but were not
   tested on a physical touch device.
5. **Marvel IP** — retained by team choice; keep the project non-commercial,
   unofficial and free of official assets/likenesses.
6. **Repository history** — this repo is a standalone copy with a fresh single
   commit, not a GitHub “forked from” repository. The starter is credited in
   README.

## 11. Demo plan (2–5 minutes)

Target length: **3:30–4:00**. Record at 1280×720 or 1920×1080, 60 fps. Do not
show `.env`, `.env.local`, API keys or browser devtools with secrets.

| Time | Shot | What to show |
| --- | --- | --- |
| 0:00–0:20 | Title + browser tab | **Decodify: Coders Assemble** identity. Mention the one-line premise. |
| 0:20–0:40 | Level Select | `nexus-01` and `nexus-02` cards; press `U` to show the judge shortcut unlocks every level. |
| 0:40–1:30 | `nexus-01` gameplay | Move/jump, moving Data Block, spring, spikes/Walker. Stand at the red Patch Node, show the `E PATCH` prompt, press `E`, show the bridge become solid. |
| 1:30–2:10 | `nexus-01` objectives | Collect all 3 keys, show `KEYS 3/3`, touch the locked relay first (feedback), then complete it and show Result. |
| 2:10–3:00 | `nexus-02` gameplay | Violet network theme, first Patch Node/bridge, packet-stream route, second Patch Node, Doom Core terminal. |
| 3:00–3:20 | Ending/Result | Master Commit → `git revert --multiverse` → “CODERS… ASSEMBLE!” → Result. |
| 3:20–3:45 | Code/offline proof | Briefly show `PatchNode.ts` / `PatchBridge.ts` / level JSON, then trigger NEURAL with the endpoint offline and show authored fallback + continued play. |
| 3:45–4:00 | Close | `npm run check` PASS output, repo URL, credits/IP note. |

**Manual recording checklist**

- [ ] Record actual keyboard gameplay for at least one full section; do not use
      test teleports in the video.
- [ ] Show the Patch Node prompt and the bridge collision before/after.
- [ ] Show the locked terminal at 0/3 keys and the unlocked completion.
- [ ] Show the `U` shortcut on Level Select.
- [ ] Show one NEURAL line and the offline fallback (static preview or no key).
- [ ] Show `npm run check` ending in “All submission checks passed.”
- [ ] Keep the video between 2 and 5 minutes; no copyrighted music/footage.
- [ ] Upload the video and add the link to the submission form/README.

## 12. Cinematic upgrade report

Plan: `docs/CINEMATIC_UPGRADE_PLAN.md`. Asset prompts + status:
`docs/asset-prompts/cinematic-upgrade/` (9 prompts + `ASSET_STATUS.md`).

**A. Implemented and tested**

- Protagonist: redrawn Canvas hero (dark jacket, cyan tech trim, glowing
  wrist-comp, backpack, swept hair/face) on a 12-frame sheet; `player-land`,
  `player-patch`, `player-victory` animations registered and wired
  (landing/patch/victory poses; physics and hitbox unchanged).
- NEURAL: reusable `NeuralDialogue` panel (Canvas portrait, name plate,
  typewriter) for NEURAL NPCs; live `level_start` line typed verbatim in
  the headed run at `:8000`.
- Antagonist: original Canvas armored hologram with glitch jitter +
  synthesized sting in Intro and Ending; Ending camera zoom
  (`zoomTo(1.12 → 1)`, bug found by the live run and fixed).
- World: animated parallax (rotating portal arc, floating data fragments),
  Patch Node energy bolt + left→right bridge reconstruction sweep with
  mid-sweep collision; per-level music switching.
- Intro: constellation backdrop, integrity-error flash, hologram entrance,
  closing DECODIFY title card (same lines/skip semantics).
- UI: shared corner-bracket panels on HUD and Pause (fields tested by E2E
  unchanged).
- Audio: `neural.wav`, `patch.wav`, `villain.wav`, `music-n1.wav`,
  `music-n2.wav` generated by `scripts/generate-audio.mjs` and loaded
  (14 WAVs in the live network log); guarded fallback retained.
- Regression: `npm run check` PASS and `npm run test:e2e` 6/6 on the
  upgraded build (re-run after the zoom fix).

**B. Implemented but not fully tested**

- Full keyboard-only playthrough of both levels: movement/jump/patch/
  pause/ending-skip exercised with real keys in a headed browser, but
  objective traversal still used test teleports for speed.
- Land/victory poses trigger from gameplay code paths; not individually
  screenshot-verified frame-by-frame.
- Touch controls: implemented as before; no physical touch device.

**C. Waiting for generated assets**

- External generated images (hero sheet, NEURAL portrait, antagonist
  hologram, both backgrounds, portal strip, key icons) — prompts ready in
  `docs/asset-prompts/cinematic-upgrade/`; Canvas analogues above are the
  integrated assets today. Nothing is marked integrated unless loaded.

**D. Not implemented**

- Compile Pulse secondary mechanic (optional in the addendum; Patch Node
  sweep is this upgrade's focus), produced (non-synth) music/SFX variants,
  and a physical-device touch pass. No gameplay systems were removed.

## 13. Premium upgrade report

Full report: `docs/PREMIUM_UPGRADE_REPORT.md` (plan:
`docs/PREMIUM_UPGRADE_PLAN.md`, art direction: `docs/ART_DIRECTION.md`,
prompts/status: `docs/asset-prompts/premium-upgrade/`).

- **A. Tested:** hero contrast pass, antagonist armor detail, NEURAL
  tone/shutdown cleanup, L1 beacon / L2 stream dressing, Corruption
  Surge mid-game beat (new E2E), pooled burst emitter, reduced-motion
  Pause setting, music-switch fade. `check` PASS, E2E **9/9**, headed
  live run 8/8 at `:8000` (incl. reduced-motion toggle persisted
  on→off and live NEURAL typed in the panel). A Pause-button depth bug
  spotted in screenshots was fixed and re-verified.
- **B. Implemented, not fully tested:** land/victory poses; full
  keyboard-only campaign playthrough (**NOT VERIFIED** — a real-input
  segment only; tests still teleport for objectives); physical touch.
- **C. Awaiting external generation:** premium hero/portrait/background/
  key/portal/corruption/key-art/music files per the prompt set; Canvas
  and synth analogues above are the integrated assets.
- **D. Not implemented:** Compile Pulse; produced-audio variants; any
  geometry/objective changes (none made, by design).

## 14. Debug Protocol upgrade

Full report: `docs/PREMIUM_UPGRADE_REPORT.md` (addendum), audit/plan/risk:
`docs/REPOSITORY_AUDIT.md`, `docs/IMPLEMENTATION_PLAN.md`,
`docs/RISK_REGISTER.md`; architecture: `docs/ARCHITECTURE.md`.

- **CODE SHIFT (`Q`)** — two-reality controller with atomic collision/
  visibility sync and embed-refusal; taught on an optional L1 route.
- **Sequence Lock + Timed Bridge (L2)** — A→B→C upper-route patches open
  an 8 s temporal bridge (warning + occupancy grace + debug return).
- **Level 03 ROOT-0 boss** — three phases (blocks → shift escalation →
  shield-down), 3 keys, Safe Commit, Ending via `git revert --multiverse`.
- **Results/ranking/save** — time, deaths, keys, patches, secrets, rank
  S/A/B/C; additive save migration (old saves preserved, tested).
- **NEURAL adaptive** — progress/failure context (clamped server-side),
  threshold-based authored hints, real LIVE/OFFLINE HUD status.
- **Game feel** — centralized hit-stop, landing/jump dust, repair zoom
  pulse, per-phase music intensity.
- **Narrative/IP** — Marvel references removed from game text/data
  (ROOT-0/Orin/Access Lab); all art remains original Canvas/synth.
- **Verification:** `check` PASS, unit **63/63**, E2E **16/16**, headed
  live screenshots reviewed. Full keyboard-only playthrough and physical
  touch testing remain **NOT VERIFIED** (honest status + manual checklist
  in the report addendum); demo video still to be recorded manually.
