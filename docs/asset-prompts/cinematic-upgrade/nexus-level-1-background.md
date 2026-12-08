# Nexus Level 1 background — Broken Campus Relay

- **Purpose:** Layered backdrop behind `nexus-01` (skyline/relay structures), leaving the playfield readable.
- **Prompt:** "Dark futuristic digital campus skyline at night, server-lab buildings and a cracked glowing relay tower, deep navy sky with cyan data motes, subtle magenta corruption glitches, wide establishing shot, darker toward the bottom third for gameplay readability, painterly pixel-art compatible, no characters, no text."
- **Style:** Navy/cyan sci-fi, flat silhouettes suitable for parallax.
- **Dimensions:** 1920×540 minimum (tileable horizontally preferred).
- **Aspect ratio:** ~3.5:1 strip.
- **Transparency:** None (opaque layer) or two alpha layers (far/near).
- **Grid:** N/A.
- **Output format:** PNG.
- **Target path:** `public/assets/bg-nexus1-far.png` (+ optional `-near`)
- **Integration:** `createBackground` tiles it with `scrollFactor` 0.25/0.45; Canvas Graphics background remains when missing (`textures.exists` guard).
- **Validation checklist:** ☐ bottom third dark/calm ☐ no embedded text/UI ☐ tiles horizontally ☐ contrasts neither sky-mint tiles nor hazards
- **Current status:** Enhanced Canvas parallax integrated; generated backdrop NOT generated.
