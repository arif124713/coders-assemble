# Cinematic music — Level 1 / Level 2 loops

- **Purpose:** Distinct looping beds for menu/Level 1 (campus, hopeful) and Level 2 (deeper network, tense), over the existing `music.wav` fallback.
- **Prompt (audio generation brief):** "Original looping synthwave game music, 8–16 seconds seamless loops, no vocals, no copyrighted melody: Level 1 — A-minor bass pulse with hopeful cyan arpeggio, medium tempo; Level 2 — D-minor slower pulse, darker pad, sparse magenta glitch accents; consistent loudness, clean loop points, dialogue-friendly mix."
- **Style:** Minor-key synthwave; Level 2 darker/slower than Level 1.
- **Dimensions:** 8–16 s loops. **Format:** WAV 22050 Hz mono (OGG acceptable), loop-checked.
- **Transparency/grid:** N/A.
- **Target paths:** `public/audio/music-n1.wav`, `public/audio/music-n2.wav`
- **Integration:** `startMusic(scene, 'music-n2')` for `nexus-02`, `'music-n1'` for `nexus-01`/menu; any missing file falls back to existing `music`. Mute (`M`) unchanged.
- **Validation checklist:** ☐ seamless loop (no click) ☐ no sudden volume jumps ☐ not louder than −1 dBFS peaks ☐ original composition only
- **Current status:** **Generated & integrated** (synth loops via `scripts/generate-audio.mjs`); produced variants optional.
