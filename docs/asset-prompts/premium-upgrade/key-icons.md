# Security key icons (premium)

1. **Purpose:** Distinct world + HUD icons for Access/Override/Root keys.
2. **Prompt:** "Three separate pixel-art sci-fi security key icons, transparent background, consistent 24x24 size: cyan access key with round bow, magenta override key with angular hexagonal bow, gold root key slightly larger with a crown-like bow; each with a bright core gem and 1px highlight edge; no text."
3. **Art direction:** Palette per ART_DIRECTION; silhouette must differ per key (not color alone).
4. **Dimensions:** 24×24 each (72×24 sheet). 5. **Aspect:** 1:1 / 3:1. 6. **Transparency:** required.
7. **Grid:** `0 access cyan, 1 override magenta, 2 root gold`. 8. **Frame order:** as grid.
9. **Target:** `public/assets/key-access-premium.png` (+ override/root).
10. **Integration:** `ObjectiveKey` texture by `keyId`; HUD mini-icons; Canvas tinted key fallback.
11. **Validation:** ☐ silhouette-distinct ☐ readable at 24px ☐ no text
- **Status:** Not generated (Canvas keys integrated).
