# Corruption effects (premium)

1. **Purpose:** Glitch/corruption overlays for the Mid-game Surge event and antagonist moments.
2. **Prompt:** "Horizontal digital glitch slice strips for a sci-fi game screen effect: offset torn bands with cyan/magenta/green channel-split fringes, scanline tears and blocky compression artifacts, varying widths, transparent background between bands, seamless edge-to-edge strip, no text, no characters."
3. **Art direction:** Controlled magenta/green at low alpha; never a full opaque cover.
4. **Dimensions:** 960×540 overlay sheet (bands as separate rows) or 480×60 strip. 5. **Aspect:** 16:9 / 8:1. 6. **Transparency:** required between bands.
7. **Grid:** 4 band variants stacked. 8. **Frame order:** engine flickers/occludes rows randomly ≤600ms.
9. **Target:** `public/assets/corruption-glitch-premium.png`
10. **Integration:** GameScene surge overlay + Ending stage 1; Canvas Graphics glitch bars fallback (current).
11. **Validation:** ☐ see-through between bands ☐ ≤600ms flicker reads as effect not damage ☐ no text
- **Status:** Not generated (Graphics glitch integrated).
