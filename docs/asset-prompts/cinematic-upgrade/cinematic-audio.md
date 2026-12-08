# Cinematic sound effects

- **Purpose:** Original one-shots for NEURAL comms, patch sweep, antagonist appearance, terminal/checkpoint/victory beats.
- **Prompt (audio generation brief):** "Short original game SFX, no voices, no franchise sounds: (1) soft holographic comm blip, two sine pips ~880/1320Hz, 0.15s; (2) energy patch sweep, rising filtered square arpeggio 200→1200Hz with sparkle, 0.5s; (3) low antagonist sting, detuned minor-second drone swell, 0.9s; (4) checkpoint confirm, warm two-note chime; all mono, clean loop-free tails."
- **Style:** Synthwave hologram UI; must sit under existing SFX levels.
- **Dimensions:** 0.1–1.0 s each. **Format:** WAV 22050 Hz mono 16-bit (or OGG).
- **Transparency/grid:** N/A.
- **Target paths:** `public/audio/neural.wav`, `patch.wav`, `villain.wav`
- **Integration:** Preload keys `neural`, `patch`, `villain`; played via guarded `playSfx` (NEURAL first line, patch success, antagonist hologram). Existing `terminal.wav` remains checkpoint/terminal sound.
- **Validation checklist:** ☐ no clipping ☐ ≤ −6 dB peaks ☐ no voice/copyrighted source ☐ falls back silently if deleted
- **Current status:** **Generated & integrated** via `scripts/generate-audio.mjs` (synth originals) — generated variants optional.
