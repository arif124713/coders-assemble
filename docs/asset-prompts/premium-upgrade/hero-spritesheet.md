# Hero spritesheet (premium)

1. **Purpose:** Premium replacement for the Canvas hero, same 12-frame contract.
2. **Prompt:** "Pixel-art side-view sprite sheet of an original young coder hero facing right: dark blue futuristic jacket with cyan glowing seams and rim light, teal backpack with antenna, glowing cyan wrist computer, dark swept hair with a teal streak, confident slight smile, dark pants and boots, consistent proportions, crisp pixels, transparent background, no text, no weapons, no logos."
3. **Art direction:** Per `docs/ART_DIRECTION.md` — navy/cyan palette, 1–2px outlines, readable at 32px.
4. **Dimensions:** 384×32. 5. **Aspect:** 12:1. 6. **Transparency:** required alpha.
7. **Grid:** 12 equal 32×32 cells, no overlap/labels. 8. **Frame order:** `0 idle, 1–4 run, 5 jump, 6 fall, 7 hurt, 8 land crouch, 9 patch reach, 10 victory fist-up, 11 blink`.
9. **Target:** `public/assets/hero-premium.png`
10. **Integration:** spritesheet load in Preload; `PLAYER_SPEC.texture='hero-premium'` with unchanged indices/hitbox; Canvas `hero` retained as fallback (load only if `textures.exists` fails — choose at Boot).
11. **Validation:** ☐ cell size exact ☐ transparent ☐ proportions consistent ☐ run loop ☐ no text ☐ reads at 1× against navy
- **Status:** Not generated (Canvas improved instead — see ASSET_STATUS).
