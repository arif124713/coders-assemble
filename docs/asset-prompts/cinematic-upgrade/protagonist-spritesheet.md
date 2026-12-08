# Protagonist spritesheet — futuristic coder

- **Purpose:** Replace/upgrade the Canvas hero with a generated sheet while keeping the 32×32 frame contract and `PLAYER_SPEC` indices.
- **Prompt:** "Pixel-art game sprite sheet, original futuristic young coder hero, dark navy tech jacket with cyan glowing seams, small backpack with antenna, glowing wrist-computer on left arm, dark swept hair, determined expression, side view facing right, consistent proportions in every frame, crisp pixels, transparent background, no text, no weapons."
- **Style:** Starter pixel-art palette (deep navy/cyan), readable at 32px.
- **Dimensions:** 384×32 (12 frames × 32×32) if land/patch/victory are added; otherwise 256×32 (8 frames).
- **Aspect ratio:** 12:1 (or 8:1).
- **Transparency:** Required (alpha), no checkerboard baked in.
- **Grid / frame order:** `0 idle, 1–4 run cycle, 5 jump, 6 fall, 7 hurt, 8 land (crouch), 9 patch (arm extended forward), 10 victory (fist up), 11 idle-blink`. Equal cells, no overlap, no labels.
- **Output format:** PNG-32 with alpha.
- **Target path:** `public/assets/hero-cinematic.png`
- **Integration:** Load as spritesheet in `PreloadScene`, point `PLAYER_SPEC.texture` at it, extend `anims` indices, register `player-land/patch/victory` in `registerAnimations`. Keep Canvas `hero` as fallback if the file is absent (guard with `textures.exists`).
- **Validation checklist:** ☐ exact cell size ☐ transparent bg ☐ consistent proportions/facing ☐ no text/watermarks ☐ run cycle loops ☐ hitbox unchanged (16×24)
- **Current status:** Canvas analogue integrated (see ASSET_STATUS.md); generated sheet NOT generated.
