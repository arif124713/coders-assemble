# Asset Generation Prompts — Decodify: Coders Assemble

> **How to use:** copy each prompt into ChatGPT/GPT Image, Muse, or a suitable
> audio tool in your browser. Save outputs to the exact destination paths below,
> then tell the coding agent the files are ready for integration + testing.
> **The game is fully playable without any of these** — Canvas-generated art and
> synthesized SFX are the working fallback. Do not overwrite starter assets until
> a replacement has been inspected and tested in-game.
>
> **IP note:** generate *original* characters/art only. No Marvel likenesses,
> logos, movie stills, soundtrack audio, or copyrighted dialogue. Doctor Doom /
> Tony Stark appear as named text holograms in-game; portraits must be original
> analogues, replaceable before any public distribution.

Common style for all images: crisp pixel-art-compatible shapes, dark navy
(`#0d1526`) base, cyan healthy systems (`#22d3ee`), toxic-green corruption
(`#a3e635`), restrained magenta accents. No text, no watermark, no logos
unless stated.

---

## A1 — Hero coder sprite sheet (OPTIONAL upgrade)

- **Where:** player character everywhere (Title + gameplay). Current fallback:
  Canvas hero in `src/core/textures.ts` (`drawHero`, 8 frames).
- **Purpose:** recognisable coder protagonist (hoodie, cyan scarf).
- **Prompt:**
  > Pixel-art sprite sheet, exactly 8 equal frames in one horizontal row, each
  > frame 32×32 px, total canvas 256×32 px, transparent background. Character:
  > small coder with navy-blue hoodie, cyan scarf, dark trousers, determined
  > face. Frame order left→right: 0 idle, 1–4 running cycle, 5 jump (legs
  > tucked), 6 fall (legs spread), 7 hurt (X eyes). Identical proportions and
  > palette in every frame, feet anchored at the bottom of each cell, 1 px dark
  > outline, crisp edges, no blur, no shadows on background.
- **Avoid:** text/labels, perspective angles, varying character size per frame,
  white/opaque background, anti-aliased soft edges.
- **Format:** PNG, 256×32, transparent. **Destination:** `public/assets/hero.png`
- **Integration:** agent loads as spritesheet key `my-hero` in `PreloadScene`,
  points `PLAYER_SPEC.texture` at it, keeps body box 16×24 — no scene changes.
- [ ] Status: Prompt ready · Awaiting generation · Received · Integrated · Tested

## A2 — Title / Nexus background art (OPTIONAL)

- **Where:** Title screen + Intro backdrop. Fallback: parallax `Graphics`
  hills in `src/core/background.ts` (nexus theme).
- **Prompt:**
  > Wide cinematic pixel-art backdrop, 960×540. Dark navy digital multiverse:
  > circuit-board continent silhouettes, floating data-block platforms, a
  > fractured glowing portal ring on the right third, subtle toxic-green
  > glitch tears creeping from the left, cyan stars/data motes. No characters,
  > no text. Flat layered depth, readable behind a large centred title.
- **Avoid:** characters, text, logos, photorealism, bright daytime sky.
- **Format:** PNG 960×540. **Destination:** `public/assets/nexus-bg.png`
- **Integration:** agent loads as `nexus-bg` image behind Title/Intro text
  (new key — never reuse a Canvas texture key).
- [ ] Status: Prompt ready · Awaiting generation · Received · Integrated · Tested

## A3 — NEURAL portrait / terminal icon

- **Where:** NEURAL NPC + dialogue moments. Fallback: Canvas robot NPC.
- **Prompt:**
  > Single friendly AI terminal sprite, 32×32 px, transparent background:
  > rounded monitor head, cyan glowing visor eyes, small antenna with amber
  > light, blue body — one static pose facing front, pixel-art style, dark
  > 1 px outline, centred with feet at bottom edge.
- **Format:** PNG 32×32. **Destination:** `public/assets/npc-neural.png`
- **Integration:** preload key `npc-neural`; NEURAL objects in `nexus-01.json`
  gain `"texture": "npc-neural"` (keeper factory already supports it).
- [ ] Status: Prompt ready · Awaiting generation · Received · Integrated · Tested

## A4 — Doom hologram portrait (original analogue)

- **Where:** Ending confrontation card. Fallback: coloured terminal text only.
- **Prompt:**
  > Original hooded tech-antagonist hologram portrait, 64×64 px, transparent
  > background: dark hooded figure with glowing green corrupted-circuit
  > patterns across the hood, stern unreadable face in shadow, glitch slice
  > artefacts at the edges, pixel-art style. Must NOT resemble any existing
  > franchise character.
- **Format:** PNG 64×64. **Destination:** `public/assets/doom-hologram.png`
- **Integration:** shown large during Ending stage 1–2; text-only fallback if absent.
- [ ] Status: Prompt ready · Awaiting generation · Received · Integrated · Tested

## A5 — Security key icons ×3 (OPTIONAL polish; Canvas keys exist)

- **Where:** objective keys in `nexus-01`. Fallback: `drawKey` diamond tinted
  cyan / magenta / gold per key id.
- **Prompt:**
  > Three separate 24×24 px pixel-art key-fragment icons on transparent
  > backgrounds, identical diamond-key silhouette, only the glow colour
  > differs: (1) cyan-blue, (2) magenta-purple, (3) gold. Bright white core,
  > dark outline, same shape in all three files.
- **Format:** PNG 24×24 each. **Destinations:** `public/assets/key-access.png`,
  `public/assets/key-override.png`, `public/assets/key-root.png`
- **Integration:** preload three keys; `ObjectiveKey` picks texture by `keyId`
  instead of tinting one shared texture.
- [ ] Status: Prompt ready · Awaiting generation · Received · Integrated · Tested

---

## SFX / MUSIC (generate with an audio-capable tool; if your chat tool cannot
## produce audio, use any royalty-free synth/SFX generator with these briefs)

All sounds must be **original/generated, license-clean** — no movie/game rips.
Game must remain playable muted or with files missing (`M` toggles mute).

Current filenames are loaded by `BootScene.preload()` as `audio/<key>.wav`, so
replacements must keep these exact names (WAV or OGG with a matching loader
change). The existing files are tiny synthesized fallbacks.

### S1 — Key pickup / Patch Node chime
- **Event:** security key collected or Patch Node repaired. **Brief:** bright
  two-note digital chime (E6→B6 sine/triangle with sparkle), rewarding,
  0.35 s one-shot, no voice.
- **Format:** WAV, mono. **Destination:** `public/audio/key.wav`

### S2 — Terminal unlock / Doom Engine offline
- **Event:** final terminal activation. **Brief:** descending power-down sweep
  + confirming blip, dramatic but short, 0.9 s one-shot, no voice.
- **Destination:** `public/audio/terminal.wav`

### S3 — Jump / stomp / spring (set)
- **Events:** jump (rising blip 0.12 s), stomp (soft thud+pop 0.15 s),
  spring launch (boing sweep 0.25 s). No voice.
- **Destinations:** `public/audio/jump.wav`, `public/audio/stomp.wav`,
  `public/audio/spring.wav`

### M1 — Ambient loop (LOWEST priority)
- **Brief:** 16 s seamless loop, dark synth pad + slow arpeggio (A minor),
  calm tension, no melody from any existing soundtrack, loopable at low volume.
- **Format:** WAV loop. **Destination:** `public/audio/music.wav`

- [ ] Status (all audio): Prompt ready · Awaiting generation · Received · Integrated · Tested
  (Current fallback: tiny synthesized WAVs generated by `scripts/generate-audio.mjs`.)

## Voice lines (DEPRIORITIZED — text dialogue is canonical)

Skip unless everything else ships. If generated: short, original synthetic
voice (no actor imitation), lines = NEURAL first activation + 97% cliffhanger
only, destinations `public/audio/voice-neural-01.ogg`, `…-02.ogg`, always shown
as text simultaneously. Status: Prompt ready · Awaiting generation · Received · Integrated · Tested
