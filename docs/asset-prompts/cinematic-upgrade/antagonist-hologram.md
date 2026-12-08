# Antagonist hologram — original armored silhouette

- **Purpose:** Distorted hologram presence in Intro/Ending (never a boss sprite).
- **Prompt:** "Original menacing armored hologram figure, tall hooded silhouette with a distinctive smooth oval helmet with one vertical glowing eye slit, dark metallic plates, violet and toxic-green energy cracks, holographic scan-line distortion, semi-transparent, imposing frontal pose, no recognizable franchise design, no actor likeness, no text."
- **Style:** Dark metal + violet/green energy; glitch slices are applied in-engine.
- **Dimensions:** 128×192 portrait.
- **Aspect ratio:** 2:3.
- **Transparency:** Required (hologram alpha).
- **Grid:** Single pose.
- **Output format:** PNG with alpha.
- **Target path:** `public/assets/antagonist-hologram.png`
- **Integration:** Preload image; Intro/Ending show it with alpha flicker + horizontal slice offsets; fallback Canvas texture `antagonist`.
- **Validation checklist:** ☐ original design (no franchise likeness) ☐ transparent bg ☐ readable silhouette at 96px tall ☐ no text/logos
- **Current status:** Canvas hologram integrated; generated hologram NOT generated.
