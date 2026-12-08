# Music & sound design (premium)

1. **Purpose:** Produced variants of the synth loops/SFX; menu ambience, antagonist theme, final-commit sting.
2. **Prompt (audio brief):** "Original synthwave game audio, no vocals, no copyrighted melodies: (a) menu ambience loop 16s, soft pads + distant beacon pings, very quiet; (b) Level 1 loop re-produced with warmer bass; (c) Level 2 loop re-produced darker/slower; (d) antagonist theme sting 2s low minor drone with violet shimmer; (e) final-commit riser+release 1.5s; all seamless, consistent loudness, dialogue-friendly."
3. **Art direction:** Minor-key synthwave; L1 hopeful, L2 tense; stings short.
4. **Dimensions:** loops 8–16s; stings 1–2s. 5. **Format:** WAV 22050Hz mono or OGG. 6. **Transparency/grid:** n/a.
7. **Targets:** `public/audio/music-premium-menu.wav`, `music-premium-n1.wav`, `music-premium-n2.wav`, `villain-theme.wav`, `final-commit.wav`
8. **Integration:** Preload guarded; `startMusic` prefers premium keys, falls back to synth loops then silence; stings via `playSfx`.
9. **Validation:** ☐ seamless loops no clicks ☐ peaks ≤ −1dBFS ☐ no overlap on switch (fade in sfx.ts) ☐ mute respected
- **Status:** Not generated (synth originals integrated & tested).
