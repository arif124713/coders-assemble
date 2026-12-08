# Decodify: Coders Assemble

**One Multiverse. Countless Realities. One Final Commit.**

A cinematic 2D puzzle-platformer vertical slice built on the Decode December
starter kit. **ROOT-0**, a rogue AI, has seized root access to Project Nexus
and is rewriting every connected system's source code — it wants to eliminate
bugs by eliminating the developers who wrote them. Guided by **NEURAL**, the
surviving debugging intelligence, and recruited by the Coder Initiative, **you**
are the last developer who can restore Nexus: collect the three security
keys (Access · Override · Root) to restore the campus relay, sequence-patch
the Shifting Network, debug-shift through corrupted geometry, defeat ROOT-0,
and run the only fix that matters:

```bash
git revert --multiverse
```

A coder is not simply repairing a broken game — they are repairing a
collapsing digital multiverse. *Every system has a weakness. Every bug has
a solution.*

The game is still named **Decodify** (title screen, browser tab,
`package.json`) as required by the hackathon identity check. *Coders
Assemble* is the subtitle of this build.

## Quickstart

Requires **Node 22.12+ LTS** (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error,
use `npm.cmd` (or Command Prompt / Git Bash). Open the printed URL, click
**START** (or press Enter), then Enter again to skip the intro and play.

## Controls

| Action | Keys |
| --- | --- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Interact / Patch Node | `E` or `F` (touch `E` button) |
| CODE SHIFT (Debug Mode) | `Q` (touch `Q` button) |
| Pause | `Esc` or `P` |
| Reduced motion (Pause menu toggle, persisted) | button in Pause |
| Restart level | `R` |
| Mute / unmute (persisted) | `M` |
| Tuning panel (freezes the world while open) | `~` (backtick) |
| Unlock all levels (Level Select) | `U` |
| Skip intro / ending stage | `Enter` / `Space` / click |
| Erase saved progress | `R` twice on the title screen |

Touch devices get on-screen controls automatically (including a large
pause target in the HUD).

## The Coders Assemble campaign

- **`nexus-01` "Broken Campus Relay"** (first card, unlocked by default) —
  the opening 2–3 minute stage across Access Lab → Broken Relay → Relay Core.
  Ride the moving Data Block, use the Turbo Boost spring, dodge spikes and
  Corrupted Bugs, and collect the three security keys to open the campus relay.
- **`nexus-02` "The Shifting Network"** — a visually distinct violet network
  stage with a vertical packet-stream route. Two mandatory Patch Nodes repair
  broken data bridges; a **Safe Commit** checkpoint terminal sits before the
  hardest climb — touch it and death respawns you there with repairs kept.
  An ordered **Sequence Lock (A→B→C)** on the upper route opens an 8-second
  **Timed Bridge** (warning blink + occupancy grace; debug-platform return).
- **`nexus-03` "ROOT-0: The Final Commit"** — the boss finale: dodge
  telegraphed data blocks, **CODE SHIFT** to escalate Phase 2, patch both
  arena nodes to drop ROOT-0's shield (Phase 3), collect the 3 keys, and
  finish at the ROOT-0 Core terminal.
- **CODE SHIFT (`Q`)** — toggle Debug Mode: hidden platforms become solid
  and corrupted hazards go offline (Normal Mode reverses both). One
  authority in GameScene keeps collision+visibility in sync and refuses
  shifts that would embed you in geometry. Taught optionally in Level 1,
  required in the Level 3 approach routes.
- **Patch Node (original mechanic)** — stand by the red console and press
  `E`/`F` (or the touch `E` button). Its linked bridge exists as a faint
  hologram, then becomes solid and lights up. Nodes are one-shot, show an
  interaction prompt, and cannot softlock progress: a missed input can always
  be retried until the node is repaired. Level 1 teaches one bridge; level 2
  requires two.
- **Three mandatory security keys** — level 1 uses distinct `ObjectiveKey`
  entities (`key.access` cyan, `key.override` magenta, `key.root` gold), shown
  as `KEYS n/3` in the HUD with pickup toasts and bursts. The relay terminal
  refuses activation until 3/3 (`SECURITY LOCKED — n/3 KEYS REQUIRED`).
  Coins remain optional Code Fragments for score.
- **Campaign flow** — completing level 1 unlocks level 2 and shows the Result
  screen with time/deaths/keys/patches/secrets and a deterministic rank
  (S/A/B/C). Completing level 2 unlocks the ROOT-0 boss (level 3); defeating
  ROOT-0 plays the scripted ending: the Master Commit interrupted by
  `git revert --multiverse` → **CODERS… ASSEMBLE!** → the 97% cliffhanger
  (`DECODIFY WILL RETURN`).
- **Opening sequence** — a skippable Project Nexus terminal intro (once
  per session) that explains why a coder, specifically, can fix this.
- **NEURAL companion** — bump NEURAL terminals for hints. Dialogue is
  authored-first; an optional LLM endpoint can flavour lines (below), with
  progress context (deaths, repairs, failures, shift usage) and authored
  adaptive hints after repeated failures. The HUD shows real LIVE/OFFLINE
  status from the last request outcome. The game is fully playable with no
  API key and no network; AI never changes game state.
- **Audio** — fourteen synthesized WAV files actually ship and load at boot
  (`public/audio/`: looped `music.wav` plus per-level `music-n1.wav` /
  `music-n2.wav`, and `jump`, `coin`, `key`, `stomp`, `spring`, `hurt`,
  `terminal`, `victory`, `neural`, `patch`, `villain` SFX; generated by
  `scripts/generate-audio.mjs`, license-clean), guarded playback
  (`src/core/sfx.ts`), `M` mute persisted. Deleting `public/audio/` still
  boots and plays silently.
- **Images** — there are no loaded image files. All 36 in-game textures
  (12-frame hero sheet with land/patch/victory poses, Nexus tiles, keys,
  Patch Nodes, NEURAL avatar, antagonist hologram…) are drawn at boot
  with Canvas 2D in `src/core/textures.ts`. The `demo-*.png` files under
  `public/assets/` are unreferenced starter examples (their loaders are
  commented out in `PreloadScene`), so the network log shows zero PNG
  requests — try it in devtools.
- **Cinematic presentation** — staged Intro (constellation, antagonist
  hologram, title card), Ending hologram + camera zoom, NEURAL dialogue
  panel with portrait/typewriter, animated parallax fragments and a
  rotating portal arc, Patch Node energy-sweep bridge repair, and
  corner-bracket UI panels. Plan, asset prompts and honest asset status:
  `docs/CINEMATIC_UPGRADE_PLAN.md` and
  `docs/asset-prompts/cinematic-upgrade/`.
- **Premium pass** — hero/antagonist detail upgrades, L1 relay beacons /
  L2 packet-stream dressing, a non-blocking **Corruption Surge** beat when
  the 3rd key lands, pooled particles, music-switch fades, and a persisted
  **Reduced motion** toggle in the Pause menu. Art direction, plan and
  report: `docs/ART_DIRECTION.md`, `docs/PREMIUM_UPGRADE_PLAN.md`,
  `docs/PREMIUM_UPGRADE_REPORT.md`; external-asset prompts in
  `docs/asset-prompts/premium-upgrade/`.
- **Starter levels 1-1 / 1-2 remain as bonus stages** after the campaign
  (unlock chain: nexus-01 → nexus-02 → nexus-03 → 1-1 → 1-2; press `U` on Level Select
  to unlock everything immediately).

## Demo plan (2–5 minutes)

The video is recorded manually. Target 3:30–4:00; do not show `.env` files or
API keys. Full compliance report, validation results and the recording
checklist: [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

| Time | Shot |
| --- | --- |
| 0:00–0:20 | Title + browser tab: **Decodify: Coders Assemble** identity. |
| 0:20–0:40 | Level Select; press `U` to show the judge shortcut unlocks all. |
| 0:40–1:30 | `nexus-01`: movement, Data Block, spring, Patch Node prompt → bridge repair. |
| 1:30–2:10 | Collect 3 keys, show `KEYS 3/3`, locked relay feedback, complete to Result. |
| 2:10–3:00 | `nexus-02`: network theme, both Patch Nodes/bridges, ROOT-0 Core terminal. |
| 3:00–3:20 | Ending: Master Commit → `git revert --multiverse` → CODERS… ASSEMBLE! |
| 3:20–3:45 | Code/offline proof: Patch Node files + NEURAL authored fallback. |
| 3:45–4:00 | `npm run check` PASS output, repo URL, credits/IP note. |

## Starter fixes applied (from the pre-build technical audit)

LevelSelect restart state + responsive wrapping grid (4+ levels/worlds);
spring velocity no longer clamped by `maxFall`; per-level score/coin
snapshot rollback on death/`R` restart (no farming, honest per-level
best); tuning panel freezes the world while open; first-goal-wins matches
the validator; Walkers treat one-way platforms as standable; tuning
overrides clamped to their declared ranges; harder level validator
(unknown entity types/themes, spawn-on-spike, objects in walls); and a
fix for menu arrow keys/Space being swallowed by the input layer's
`preventDefault()` (Phaser ignores already-prevented keyboard events).

## NEURAL AI endpoint (optional)

NEURAL never affects gameplay state — keys, geometry and win/loss are
always computed locally. An optional server endpoint can generate one
short contextual line per event (`level_start`, `key_collected`,
`terminal_locked`):

- Browser → `POST /api/neural` (same-origin only) → provider.
  Response `{ text, source }`; **any** failure (no key, 404/500/429,
  timeout, malformed) → client uses the authored fallback line.
- **Local dev:** the Vite plugin in `vite.config.ts` serves the endpoint.
  Copy `.env.example` → `.env.local` and set the **server-side** vars:
  `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL` (default
  `https://api.deepseek.com`), `DEEPSEEK_MODEL` (default `deepseek-flash`).
- **Production:** `api/neural.ts` is a Vercel serverless function with the
  same contract; set the same env vars in the hosting dashboard.
- **Secrets rule:** keys live only in server env. Never `VITE_*`, never in
  `src/`, level JSON, or localStorage — `npm run check` scans `src/` for
  leaked keys. Without a key the endpoint returns `503 fallback` and the
  game plays identically (static `vite preview`/GitHub Pages: the endpoint
  doesn't exist there, NEURAL simply stays in authored mode).
- The DeepSeek model id was last verified against DeepSeek's official
  OpenAI-compatible docs; confirm the current alias before demo day.
  Swapping providers = editing the two endpoint files only. Both endpoints
  send `thinking: { type: 'disabled' }` with a 160-token cap: this
  reasoning-class model otherwise spends the whole budget thinking and
  returns empty visible content (verified live — see
  `docs/SUBMISSION.md` for the end-to-end evidence).

## Scripts and submission check

```bash
npm run check       # identity + secret scan + validate + typecheck + tests + build
npm run dev         # Vite dev server (with /api/neural dev endpoint)
npm run build       # type-check + production build into dist/
npm run preview     # serve the production build locally
npm run test        # Vitest unit tests (engine state, validator, save)
npm run test:e2e    # Playwright: boot/movement, level 1-1, two-level campaign
npm run validate    # validate every level JSON (incl. known entity types)
node scripts/generate-audio.mjs   # regenerate synthesized audio in public/audio/
```

The 2–5 minute demo video is the only manual submission item still pending.
The timestamped plan and full R1–R7 compliance report are in
[`docs/SUBMISSION.md`](docs/SUBMISSION.md).

## How the game is structured

Phaser 3 + TypeScript (strict) + Vite, unchanged from the starter:
JSON levels → `LevelManager` (merged tile bodies) → Registry entity
factories (`src/content/index.ts`: coins, keys, walkers, NPCs, platforms,
goal) → `GameScene` rules → typed EventBus → parallel HUD scene.
`TUNING` in `src/config/physics.ts` holds every feel number and is
live-editable with `~`. New content goes through the Registry + JSON —
see `docs/` (`CHALLENGES.md`, `LEVEL_FORMAT.md`, `EXTENDING.md`, `AI.md`).

## Known limitations

- Three campaign levels (`nexus-01`, `nexus-02`, `nexus-03`) plus the two starter levels.
  `nexus-02` has one Safe Commit checkpoint before its hardest sequence:
  death after touching it respawns you there (one life lost, repairs and
  keys kept). Death before any checkpoint — and manual `R` restart — rolls
  the level back to its entry snapshot, as in the starter.
- Patch Nodes and their bridges reset when a level restarts. Enemies are not
  carried by moving platforms (don't park Walkers on them); platform-carry
  exists for the player only.
- Character art is recolored Canvas art from the starter; richer generated
  art prompts (hero sheet, portraits, produced music) are ready in
  `docs/asset-prompts/ASSET_PROMPTS.md` — the game uses the Canvas/synth
  fallbacks until those files are supplied and integrated.
- Named characters are presented as text/hologram terminal dialogue with
  original assets only; no Marvel artwork, footage, music, or likenesses
  are bundled.

## Credits

- Game code & Canvas art: Decode December starter (Forkship), modified
  for Coders Assemble. All art/audio in this repo is code-generated
  (Canvas textures; synthesized WAVs) — no third-party assets to license.
- Generated-asset prompts for future art/audio upgrades:
  `docs/asset-prompts/ASSET_PROMPTS.md`.

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify,
or GitHub Pages. For live NEURAL lines deploy to Vercel (gets
`api/neural.ts` automatically) and set `DEEPSEEK_API_KEY` in the dashboard.
Static hosting without the function still plays 100% in authored mode.
