# Key icons — Access / Override / Root

- **Purpose:** Distinct HUD + world icons for the three security keys (cyan/magenta/gold).
- **Prompt:** "Three separate pixel-art sci-fi security key icons on transparent background: cyan access key with round bow, magenta override key with angular bow, gold root key larger with crown-like teeth, consistent 24×24 rendering, strong glow edge, no text."
- **Style:** Starter key palette: access `#38bdf8`, override `#e879f9`, root `#fbbf24`.
- **Dimensions:** 72×24 sheet (3 × 24×24) or three 24×24 files.
- **Aspect ratio:** 3:1 sheet.
- **Transparency:** Required.
- **Grid / order:** `0 access (cyan), 1 override (magenta), 2 root (gold)`.
- **Output format:** PNG with alpha.
- **Target paths:** `public/assets/key-access.png`, `key-override.png`, `key-root.png`
- **Integration:** `ObjectiveKey` picks texture by `keyId`; HUD shows collected state; Canvas `key` texture (tinted) is the fallback.
- **Validation checklist:** ☐ color-distinguishable in greyscale test by silhouette ☐ 24px readable ☐ no text
- **Current status:** Canvas keys integrated; generated icons NOT generated.
