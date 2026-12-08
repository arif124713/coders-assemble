# NEURAL avatar — holographic AI companion

- **Purpose:** Portrait for the NEURAL dialogue component (name plate + speech panel).
- **Prompt:** "Original holographic AI avatar head, abstract friendly digital face made of soft cyan light rings and scan lines, circular ear/scan elements, gentle glow, semi-transparent holographic material, centered bust portrait, dark background removed, no text."
- **Style:** Cyan/electric-blue hologram, subtle magenta glitch edge acceptable.
- **Dimensions:** 96×96.
- **Aspect ratio:** 1:1.
- **Transparency:** Required.
- **Grid:** Single portrait, no frames.
- **Output format:** PNG with alpha.
- **Target path:** `public/assets/neural-avatar.png`
- **Integration:** `this.load.image('neural-avatar', 'assets/neural-avatar.png')` in Preload; `NeuralDialogue` prefers it, falls back to Canvas texture `neural-avatar-canvas`.
- **Validation checklist:** ☐ transparent bg ☐ faces viewer ☐ readable at 48px ☐ no text/logos
- **Current status:** Canvas avatar integrated; generated portrait NOT generated.
