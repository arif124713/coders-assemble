# Portal effects (premium)

1. **Purpose:** Animated ring for goal terminals, checkpoint, intro/ending transitions.
2. **Prompt:** "Pixel-art sprite strip of a glowing circular digital portal ring activating: broken dim arc, charging segments lighting clockwise, bright swirling open ring, stable bright ring with inner swirl particles, cyan-white energy, transparent background, no character, no text."
3. **Art direction:** Cyan hologram energy, crisp edges, selective bloom core.
4. **Dimensions:** 512×128 strip (4×128) or 256×64 (4×64). 5. **Aspect:** 4:1. 6. **Transparency:** required.
7. **Grid:** 4 equal frames. 8. **Frame order:** `0 dormant, 1 charging, 2 open/swirl, 3 stable` (loop 2↔3).
9. **Target:** `public/assets/portal-premium.png`
10. **Integration:** `portal` anim on Goal/Checkpoint overlays; Graphics ring fallback.
11. **Validation:** ☐ equal cells ☐ transparent ☐ loop without pop ☐ no text
- **Status:** Not generated (Graphics ring + rotating arc integrated).
