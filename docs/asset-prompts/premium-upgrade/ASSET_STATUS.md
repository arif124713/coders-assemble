# Asset status — premium upgrade

Statuses allowed: Not generated / Generated / Reviewed / Integrated / Tested.
An asset is **Integrated** only when the game loads it; **Tested** only when
a live run displayed/played it. Canvas/synth analogues below are integrated
and tested today; external generated files do not exist yet.

| Asset | Prompt | Integrated fallback today | External file | Status |
| --- | --- | --- | --- | --- |
| Hero spritesheet | `hero-spritesheet.md` | Canvas 12-frame sheet (contrast-improved) | — | Canvas: Integrated+Tested · External: Not generated |
| NEURAL portrait | `neural-portrait.md` | Canvas `neural-avatar` in dialogue panel | — | Canvas: Integrated+Tested · External: Not generated |
| Antagonist hologram | `antagonist-hologram.md` | Canvas `antagonist` (detailed armor pass) | — | Canvas: Integrated+Tested · External: Not generated |
| L1 background layers | `level1-background-layers.md` | Graphics parallax + relay beacons/mid skyline | — | Canvas: Integrated+Tested · External: Not generated |
| L2 background layers | `level2-background-layers.md` | Graphics parallax + packet streams | — | Canvas: Integrated+Tested · External: Not generated |
| Key icons | `key-icons.md` | Canvas keys (tinted by id) | — | Canvas: Integrated · External: Not generated |
| Portal effects | `portal-effects.md` | Graphics ring + rotating arc | — | Canvas: Integrated · External: Not generated |
| Corruption effects | `corruption-effects.md` | Graphics glitch bars + Surge overlay | — | Canvas: Integrated+Tested · External: Not generated |
| Title/ending key art | `title-ending-artwork.md` | Staged Graphics/text compositions | — | Canvas: Integrated · External: Not generated |
| Music & sound | `music-sound-design.md` | Synthesized WAVs (14 files) | — | Synth: Generated+Integrated+Tested · Produced: Not generated |

To integrate a future file: place it at the prompt's target path, add a
guarded load, set status Reviewed → Integrated, run a live browser pass,
then mark Tested here.
