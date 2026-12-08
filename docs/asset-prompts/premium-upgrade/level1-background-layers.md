# Level 1 parallax background layers

1. **Purpose:** Far/mid layers behind `nexus-01` Broken Campus Relay.
2. **Prompt:** "Wide dark futuristic digital-campus skyline at night: server-lab towers with tiny cyan lit windows, one cracked relay tower with a pulsing cyan beacon, distant campus dome silhouettes, deep navy sky with faint data motes and a broken portal ring far right, bottom third darker and calmer for gameplay readability, flat layered silhouettes, no characters, no text."
3. **Art direction:** Navy/cyan; beacon is the brightest element; corruption magenta kept to 2–3 tiny glitch seams.
4. **Dimensions:** 1920×540 per layer (far + near pair). 5. **Aspect:** 32:9 strip. 6. **Transparency:** near layer alpha, far opaque.
7. **Grid:** n/a (tile horizontally). 8. **Frame order:** n/a.
9. **Target:** `public/assets/bg1-far-premium.png`, `bg1-near-premium.png`
10. **Integration:** `createBackground` variant 'campus' tiles at scrollFactor 0.25/0.45 behind Canvas towers; missing files → current Graphics background.
11. **Validation:** ☐ tiles seamlessly ☐ no text ☐ bottom third calm ☐ hazards/coins still pop over it
- **Status:** Not generated (enhanced Canvas dressing integrated).
