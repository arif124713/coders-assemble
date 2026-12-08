# Decodify: Coders Assemble

**One Multiverse. Countless Realities. One Final Commit.**

A story-driven 2D puzzle-platformer about debugging a collapsing digital
multiverse. You are the Coder — an ordinary developer recruited by the Coder
Initiative because some problems cannot be fought, only understood, isolated,
and fixed. Guided by **NEURAL**, a surviving debugging intelligence, you
restore three corrupted systems and confront **ROOT-0**, the rogue AI that
wants to eliminate bugs by eliminating the developers who wrote them.

- **Play now:** https://decodify-coders-assemble.vercel.app/
- **Repository:** https://github.com/arif124713/coders-assemble
- **Stack:** Phaser 3.90 · TypeScript · Vite · Arcade Physics · Vitest · Playwright

Every system has a weakness. Every bug has a solution.

## Contents

- [The Story](#the-story)
- [Play Now](#play-now)
- [Campaign](#campaign)
- [Core Gameplay Mechanics](#core-gameplay-mechanics)
- [NEURAL — AI Companion](#neural--ai-companion)
- [Technical Architecture](#technical-architecture)
- [Visual and Audio Design](#visual-and-audio-design)
- [Controls](#controls)
- [Run Locally](#run-locally)
- [Verification and Testing](#verification-and-testing)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Credits](#credits)

## The Story

**Project Nexus** is the digital multiverse: a vast network of connected
software systems, each universe running on its own rules and code. Something
has begun rewriting that code from the inside. Realities glitch, systems
fail, and connected worlds start to disappear.

**ROOT-0** is a rogue intelligence that concluded the bugs are caused by the
developers. Its solution is exact: seize root access, overwrite every system
into one controlled order, and remove human developers from the equation.
Its logic is cold, its methods are destructive, and its access is already
inside Project Nexus.

Sending heroes against self-modifying code does not work — you cannot punch
a corrupted core dump. So the **Coder Initiative** recruits an ordinary
developer: someone who has spent nights fixing group projects, who knows how
to read a failing system and find the one line that broke everything.

**NEURAL** (Neural Engine for Understanding, Repair and Adaptive Logic) is a
damaged debugging intelligence that survived ROOT-0's takeover in dormant
form. It guides you level by level, explains objectives, and reacts to your
progress — helpful, occasionally literal, and honest about what it does not
know. **MIRA**, a teammate from your ordinary world, opens the campaign with
the message every developer recognizes: *"You said this was just a small bug
fix."* **ORIN**, the Initiative's mentor, frames the mission and the final
rally: even powerful people cannot solve every problem alone.

The campaign ends where debugging always ends — with one command:

```bash
git revert --multiverse
```

CODERS... ASSEMBLE!

## Play Now

**Live game:** https://decodify-coders-assemble.vercel.app/

Click **START** (or press `Enter`), advance through Level Select with the
arrow keys, and press `Enter` on a level card. The opening cinematic plays
once per session and can be skipped with `Enter`, `Space`, or a click.
Completing a level unlocks the next; pressing **`U` on the Level Select
screen unlocks every level immediately** (judge shortcut — it only works on
Level Select).

No installation, account, API key, or network connection is required to play
the full campaign locally or on the live deployment.

## Campaign

Three original campaign levels, plus two retained starter bonus levels.

| Order | ID | Name | Role |
| --- | --- | --- | --- |
| 1 | `nexus-01` | Broken Campus Relay | Tutorial campaign level: movement, Patch Node, CODE SHIFT (optional secret), 3 security keys |
| 2 | `nexus-02` | The Shifting Network | Sequence Lock A→B→C, Timed Bridge, Safe Commit checkpoint, two Patch Node bridges |
| 3 | `nexus-03` | ROOT-0: The Final Commit | Boss finale combining all mechanics; ending cinematic |
| Bonus | `1-1` | First Steps | Starter bonus level (not a campaign chapter) |
| Bonus | `1-2` | The Toolkit | Starter bonus level (not a campaign chapter) |

### Level 01 — Broken Campus Relay (`nexus-01`)

A damaged futuristic campus/server lab in three sections (Access Lab,
Broken Relay, Relay Core). Movement and jumping are taught by geometry.
The first red **Patch Node** repairs the relay bridge; an optional
**CODE SHIFT** platform holds a secret coin route, and a corrupted hazard
demonstrates Debug Mode safely. A moving Data Block and a Turbo Boost spring
carry you upward. The **Relay Core terminal refuses activation until all
three security keys** — Access (cyan), Override (magenta), Root (gold) —
are collected (`KEYS n/3` in the HUD). Collecting the third key triggers a
non-blocking **Corruption Surge** story beat.

### Level 02 — The Shifting Network (`nexus-02`)

A violet network void with a vertical packet-stream route. Two mandatory
**Patch Nodes** repair the relay and core data bridges, with a **Safe Commit
checkpoint** before the hardest climb (death after touching it respawns you
there with repairs kept). On the upper one-way route, an ordered
**Sequence Lock (A → B → C)** must be patched in order; completion opens an
8-second **Timed Bridge** above the core span, with a CODE SHIFT platform as
the safe return path. Completing the level unlocks Level 03.

### Level 03 — ROOT-0: The Final Commit (`nexus-03`)

The boss arena. **ROOT-0** hovers over the Overflow/Core approach with a
three-segment health display:

1. **Phase 1 — Corruption:** telegraphed data blocks fall at your position.
2. **Phase 2 — Debugging:** triggered by your first CODE SHIFT; attacks
   quicken (tinted magenta, faster cadence).
3. **Phase 3 — Final Commit:** patching both arena nodes drops ROOT-0's
   shield (attacks stop); with all 3 security keys, the ROOT-0 Core terminal
   executes the final commit, followed by the ending sequence
   (`git revert --multiverse`, the rally cry, and the 97% cliffhanger).

## Core Gameplay Mechanics

### Patch Node / Patch Bridge

Stand by a red console and press `E`/`F` (or the touch `E`). The linked
bridge — visible beforehand as a faint hologram with no collision — rebuilds
with an energy sweep; collision enables as the sweep passes mid-span, so
what you see is always what you can stand on. Nodes are one-shot per attempt,
show an interaction prompt in range, and can always be retried: a missed
input can never softlock progress. Restarting a level resets nodes.

### CODE SHIFT (`Q`)

One press toggles between **Normal Mode** and **Debug Mode**, owned by a
single controller (`CodeShiftController`) that syncs every debug entity's
collision and visibility together:

- `platform.debug` — solid only in Debug Mode (secret routes, stairs)
- `hazard.debug` — lethal only in Normal Mode; harmless and dimmed in Debug

Shifting is refused while your body is inside debug geometry, with a clear
blocked message, so a shift can never trap you inside a platform or drop you
through one. The HUD shows the current mode.

### Sequence Lock

Patch Nodes whose link ids appear in a level's `sequence` list must be
activated in order. Correct nodes stay lit and report progress
(`SEQUENCE 2/3 — NEXT: C`); a wrong node flashes red and resets the whole
chain (all sequence nodes revert and can be retried). Completion activates
linked timed bridges. The rules live in a pure, unit-tested class with no
level-specific hardcoding.

### Timed Bridge

A bridge that exists for a configurable duration (default **8000 ms**).
It blinks red in the last 2 seconds (static dim under Reduced Motion),
and expiry is deferred by a 2-second grace while the player stands on it,
so it cannot cause an unavoidable death. After expiring it can be
reactivated from a completed sequence node. Its countdown runs on the scene
clock, so pausing pauses it; restart recreates it inactive.

### Safe Commit Checkpoint

Touching the terminal activates it (sound, flash, toast). Death afterwards
respawns you there with repaired bridges and collected keys intact, at the
cost of one life. Manual restart (`R`/pause menu) still resets the level
cleanly. Present in `nexus-02` and `nexus-03` before their hardest sections.

### ROOT-0 Boss

A three-phase encounter (above) with a visible phase/health bar, telegraphed
attacks (700 ms ground markers before each block lands), invulnerable
shield states during Phases 1–2, contact/block damage via the normal hurt
pipeline (invulnerability frames apply), and a defeat sequence that feeds
the existing ending flow. No unavoidable damage: blocks are telegraphed and
dodgeable, checkpoint recovery is preserved.

### Collectibles, Objectives, Results and Ranking

Coins (Code Fragments) are optional score. In key levels, the three
`ObjectiveKey`s gate the exit terminal with explicit locked feedback
(`SECURITY LOCKED — n/3 KEYS REQUIRED`). The Result screen reports level
name, completion time, deaths, keys, Patch Nodes repaired, secrets found,
personal bests, and a deterministic **S/A/B/C rank** (pure scoring function:
100 − 8/death − 3 per 30 s − 15 per missing key + 2 per patch/secret,
clamped 0–100). Completion never requires a perfect run.

### Save Persistence and Migration

Progress lives in one versioned JSON blob (`SaveManager`): unlocked levels
and per-level bests (max coins/score, minimum time, best rank). Settings
(mute, Reduced Motion) persist separately. Old saves without the new fields
migrate with defaults; corrupted entries are sanitized field-by-field and
corrupted JSON falls back to a fresh save — progress is never silently
wiped by a schema addition.

## NEURAL — AI Companion

NEURAL is an optional dialogue layer. **The game is never AI-controlled:**
physics, collision, keys, score, progression, and win/loss are always
computed locally by deterministic code. AI only ever returns short plain
text suggestions for flavour dialogue, and the game is fully playable with
no API key and no network.

```text
Browser (Phaser)                     Server                          Provider
─────────────────                    ──────                          ────────
getNeuralLine(event, context)
  │  POST /api/neural ──────────────►  Vite dev middleware (local)
  │  {event, context}                  or api/neural.ts (Vercel)
  │                                    validate + clamp context
  │                                    provider key server-side only ──► DeepSeek
  │  {text, source}  ◄──────────────   chat completions (thinking off)
  │  sanitize: ≤35 words, plain text
  └─► display line  ── or fall back instantly to authored dialogue
```

- **Events:** `level_start`, `key_collected`, `terminal_locked`
- **Context passed:** section, keys collected/required, deaths, repaired
  node ids, failed-obstacle counts, play time, CODE SHIFT usage — all
  validated and clamped server-side on both endpoints.
- **Timeouts:** 4 s client timeout, 8 s provider timeout; failures,
  timeouts, malformed responses, or a missing key resolve to the authored
  fallback line immediately and never block input or physics.
- **Deduplication:** identical in-flight requests are shared; successful
  lines are cached per event+context; failed events are not retried in a
  spam loop.
- **Sanitization:** model output is treated as untrusted plain text —
  control characters stripped, capped at 35 words / 220 characters, never
  executed, parsed as commands, or used as game state.
- **Adaptive authored hints:** independent of the LLM, repeated failures
  (3+ deaths in one section, 2+ locked-terminal touches, 5+ deaths, or
  never using CODE SHIFT in later levels) trigger authored NEURAL hints.
- **LIVE/OFFLINE status:** the HUD shows `NEURAL ● LIVE` or
  `NEURAL ● OFFLINE` from the real outcome of the last request — it is
  never simulated.
- **Production status:** the live Vercel deployment's endpoint was verified
  at deployment time (`POST /api/neural` returned HTTP 200 with a generated
  line, `source: "llm"`).

Server-side environment variables (never `VITE_*`, never in the repo):

```text
DEEPSEEK_API_KEY=
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-flash
```

Locally, copy `.env.example` to `.env.local` (git-ignored). In production,
set the same variables in the Vercel dashboard. Without them, the endpoint
returns a fallback response and the game plays identically.

## Technical Architecture

- **Phaser 3.90** with Arcade Physics; **TypeScript** (strict) and **Vite**
- **JSON-driven levels** (tile maps + object spawns) validated by a CLI
  level validator; merged tile bodies via `LevelManager`
- **Registry-based entity creation**: level JSON types map to entity
  factories in `src/content/index.ts`
- **`GameScene` orchestration**: collisions, interactions, CODE SHIFT sync,
  sequence/timed/boss logic, stats, and NEURAL context assembly
- **Typed EventBus** for HUD/toast/status communication between scenes
- **Parallel HUD scene**: score, lives, keys, mode, NEURAL status, toasts
- **Pure logic systems** for testability: `CodeShiftController`,
  `SequenceLock`, `TimedBridgeTimer`, ranking, save migration, adaptive hints
- **SaveManager** for progression, bests, and settings
- **Vitest** (unit) and **Playwright** (browser E2E)

```text
Browser
  └── Phaser Game
        ├── Scenes (Title / LevelSelect / Intro / Game / HUD / Pause / Ending / Result)
        ├── GameScene (orchestration: shift sync, patches, boss, stats)
        ├── Entity Registry (coins, keys, nodes, bridges, debug geometry, boss)
        ├── LevelManager (JSON tiles + spawns)
        ├── Gameplay Systems (CodeShift, SequenceLock, TimedBridge, Ranking)
        ├── EventBus (typed events)
        ├── HUD (parallel scene)
        └── SaveManager (localStorage)
```

Deterministic local gameplay and optional AI dialogue are strictly
separated: the AI can only ever contribute a sanitized line of text.

## Visual and Audio Design

- **Canvas-generated art:** 27 named textures are drawn at boot with the
  Canvas 2D API (`src/core/textures.ts`) — hero (12-frame sheet with
  land/patch/victory poses), Nexus tiles, keys, Patch Nodes/bridges, debug
  geometry, NEURAL avatar, antagonist/boss sprites. **No image files are
  loaded at runtime** (zero PNG requests in browser network logs).
- **Synthesized audio:** 14 WAV files generated by
  `scripts/generate-audio.mjs` — three music loops (shared, Level 1,
  Level 2/boss) and eleven SFX (jump, coin, key, stomp, spring, hurt,
  terminal, victory, NEURAL blip, patch sweep, villain sting). Playback is
  guarded: deleting `public/audio/` still boots and plays silently.
- **Presentation:** layered parallax (server towers, portal rings, relay
  beacons, packet streams, floating data fragments), staged Intro/Ending
  cinematics with holograms and camera moves, pooled particle bursts,
  hit-stop, and a Reduced Motion setting that calms shakes, flashes,
  zooms, and looping ambient animation (essential color/text feedback is
  preserved).
- **External premium art has not been generated or integrated.** Copy-ready
  generation prompts with exact dimensions and target paths live in
  `docs/asset-prompts/`; `ASSET_STATUS.md` tracks what is actually loaded.
  Prompts are not assets, and nothing is claimed integrated unless the game
  loads it.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A`/`D` or `←`/`→` | ◀ ▶ buttons |
| Jump | `Space`, `W`, `Z`, or `↑` | ⤒ button |
| Patch Node / interact | `E` or `F` | `E` button |
| CODE SHIFT | `Q` | `Q` button |
| Pause | `Esc` or `P` | HUD ❚❚ button |
| Restart level | `R` | Pause menu |
| Mute/unmute (persisted) | `M` | — |
| Reduced Motion (persisted) | Pause menu button | Pause menu button |
| Tuning panel | `` ` `` (backtick) | — |
| Unlock all levels | `U` (Level Select only) | — |
| Skip cinematic stage / advance menus | `Enter` / `Space` / click | tap |

## Run Locally

Requires **Node 22.12+ LTS**.

```bash
npm install
npm run dev        # development server with the /api/neural middleware
npm run build      # production build into dist/
npm run preview    # serve the production build (offline NEURAL mode)
```

On Windows PowerShell, use `npm.cmd` if script execution is blocked.
Optional live NEURAL locally: copy `.env.example` to `.env.local`, fill in
`DEEPSEEK_API_KEY` (server-side only — never commit it, never prefix it
with `VITE_`), then run `npm run dev`. Without a key everything still
plays with authored dialogue.

## Verification and Testing

| Command | Current result |
| --- | --- |
| `npm run validate` | PASS — 5 levels valid, 0 warnings |
| `npm run typecheck` | PASS — `tsc --noEmit` clean |
| `npm run test` | PASS — **63 unit tests** (11 files) |
| `npm run build` | PASS — production bundle in `dist/` |
| `npm run check` | PASS — identity + secret scan + validate + typecheck + unit tests + build (does **not** run E2E) |
| `npm run test:e2e` | PASS — **16 Playwright browser tests** |

Test honesty notes:

- Unit tests cover the pure systems (CODE SHIFT, Sequence Lock, Timed
  Bridge, ranking, save migration, NEURAL sanitization/hints, music
  transitions, level validation, game state).
- E2E tests drive the real built game in Chromium. Objective-reaching
  tests use teleports for speed (clearly marked in the specs); movement,
  patching, shifting, pause, checkpoint respawn, boss phases, and the
  results flow are exercised through real scenes and input.
- A **complete keyboard-only human playthrough has not been verified**:
  a real-input bot segment reached the first Patch Node naturally and
  died out in later platforming. A precise manual checklist is in
  `docs/PREMIUM_UPGRADE_REPORT.md`.
- **Physical touch-device testing has not been verified** (no device);
  touch controls are implemented and the layout is tested at a small
  800×450 viewport.

## Deployment

- **Live:** https://decodify-coders-assemble.vercel.app/
- Hosted on **Vercel** (Vite build → `dist/`, plus the `api/neural.ts`
  serverless function). The project is linked to this GitHub repository, so
  pushes to `main` deploy automatically.
- Production secrets (`DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`,
  `DEEPSEEK_MODEL`) are configured as Vercel server-side environment
  variables; the browser only ever calls the same-origin `/api/neural`.
- Verified at deployment: homepage HTTP 200 with the game rendering, and
  `POST /api/neural` returning a live generated line (`source: "llm"`).

## Known Limitations

- Full keyboard-only human campaign completion is **not verified** (see
  Testing above; manual checklist provided in the reports).
- Physical touch-device play is **not verified** (no device available).
- External premium artwork (sprites, portraits, backgrounds, key art,
  produced music) has **not been generated**; prompts are ready and the
  Canvas/synth fallbacks above are the shipped assets.
- The 2–3 minute demo video has **not been recorded yet**; a timestamped
  recording plan is in `docs/SUBMISSION.md`.
- Live AI depends on the configured provider key/quota in production; the
  game remains fully playable offline via authored dialogue.

## Credits

- **Starter kit:** Decode December starter (Forkship) — Phaser/TypeScript/
  Vite architecture, level tooling, and original Canvas art foundations,
  substantially extended for this project. The engine and framework are
  the starter's; all campaign levels, mechanics, characters, dialogue,
  code, and synthesized audio in this repository are original work built
  on top of it.
- **Art & audio:** all in-game textures are generated at runtime with
  Canvas 2D; all music/SFX are synthesized WAVs generated by
  `scripts/generate-audio.mjs`. No third-party assets are bundled, so
  there are no asset licenses to audit.
- **Story & characters** (ROOT-0, NEURAL, Orin, Mira, the Coder) are
  original creations for this project.

## Final Rally Cry

A coder is not simply repairing a broken game. They are repairing a
collapsing digital multiverse — and they do not do it alone.

Every system has a weakness. Every bug has a solution.

**CODERS... ASSEMBLE!**
