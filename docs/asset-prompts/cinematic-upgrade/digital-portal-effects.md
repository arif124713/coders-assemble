# Digital portal effects

- **Purpose:** Animated portal/energy-ring accents for goal terminals, checkpoint, and intro/ending transitions.
- **Prompt:** "Sprite strip of a glowing circular digital portal ring opening: faint broken arc, brightening ring segments, inner swirl, stable bright ring, no character inside, cyan and white energy, clean edges, transparent background, no text."
- **Style:** Cyan hologram energy, pixel-crisp.
- **Dimensions:** 256×64 strip (4 frames × 64×64) or 64×64 single ring.
- **Aspect ratio:** 4:1 strip / 1:1 frame.
- **Transparency:** Required.
- **Grid / frame order:** `0 dormant broken arc, 1 charging segments, 2 swirling open, 3 stable bright` — loop 2↔3 in engine.
- **Output format:** PNG strip with alpha.
- **Target path:** `public/assets/portal-ring.png`
- **Integration:** Register `portal` anim; use on Goal/Checkpoint and Ending stage 3; Canvas ring Graphics are the fallback.
- **Validation checklist:** ☐ equal 64px cells ☐ transparent bg ☐ loops without pop ☐ no text
- **Current status:** Canvas/Graphics portal ring integrated; generated strip NOT generated.
