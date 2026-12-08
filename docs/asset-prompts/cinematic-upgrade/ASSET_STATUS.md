# Asset status — cinematic upgrade

Generated: 2026-12-08. Statuses: **Not generated / Generated / Reviewed /
Integrated / Tested**. "Canvas analogue" = code-drawn in
`src/core/textures.ts` / synthesized by `scripts/generate-audio.mjs`,
which is what actually ships and is tested today. A generated file counts
as integrated only after it is loaded by the game (none of the external
prompt outputs are loaded yet).

| Asset | Prompt file | Canvas/synth analogue | External generated file | Status |
| --- | --- | --- | --- | --- |
| Protagonist spritesheet | `protagonist-spritesheet.md` | Redrawn 12-frame Canvas sheet (jacket, wrist-comp, backpack, hair; land/patch/victory/blink poses) | No | **Integrated + Tested** (Canvas); external sheet Not generated |
| NEURAL avatar | `neural-avatar.md` | Canvas `neural-avatar` (96×96 hologram rings) used by `NeuralDialogue` | No | **Integrated + Tested** (Canvas); external portrait Not generated |
| Antagonist hologram | `antagonist-hologram.md` | Canvas `antagonist` (128×192 original armored silhouette) in Intro/Ending | No | **Integrated + Tested** (Canvas); external hologram Not generated |
| Level 1 background | `nexus-level-1-background.md` | Enhanced Canvas parallax (towers, grid, portal ring + fragments) | No | **Integrated + Tested** (Canvas); external backdrop Not generated |
| Level 2 background | `nexus-level-2-background.md` | Same parallax system, violet `network` theme + animated fragments/arc | No | **Integrated + Tested** (Canvas); external backdrop Not generated |
| Portal effects | `digital-portal-effects.md` | Graphics portal ring + rotating arc segment | No | **Integrated** (Canvas); generated strip Not generated |
| Key icons | `key-icons.md` | Canvas keys tinted per `keyId` (cyan/magenta/gold) | No | **Integrated** (Canvas, pre-existing); generated icons Not generated |
| Cinematic SFX | `cinematic-audio.md` | `neural.wav`, `patch.wav`, `villain.wav` synthesized | n/a (synth originals) | **Generated + Integrated + Tested** |
| Cinematic music | `cinematic-music.md` | `music-n1.wav`, `music-n2.wav` distinct 8 s synth loops | n/a (synth originals) | **Generated + Integrated + Tested** (loaded; per-level switch) |

Notes:

- All Canvas/synth assets are original code — no third-party files, no
  franchise likenesses. Deleting any WAV still boots (guarded playback);
  deleting no image files is possible because none are loaded.
- To integrate a future generated asset: drop it at the prompt's target
  path, add a guarded load in `PreloadScene`, flip the prompt's status
  here to Reviewed → Integrated, then re-run `npm run check` + a live
  browser pass.
