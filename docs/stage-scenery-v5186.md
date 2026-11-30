# Regional stage scenery · v5.18.6

Stages 6–30 now use the same layered scenery system as the approved survival forest. Garden stages 1–5 and the survival composition retain their existing art and geography.

Seven new hand-painted kits cover twilight woodland, crystal grove, snowy outpost, autumn ember fort, tidal coast, clockwork courtyard and moonlit astral ruins. Each has an independent floor plate and four transparent connected scenery compositions, generated with the built-in ImageGen tool from the approved forest references. Final assets and the complete prompt set are in `assets/stage-v5186`; `manifest.json` records exact source rectangles, dimensions and SHA-256 hashes. No runtime recoloring or blur filter replaces regional artwork.

The 14 runtime WebPs total 5,387,882 bytes across all seven regions; each entered region requests only its own ground and scenery atlas. Obsolete arena materials are no longer preloaded. Regional mirrored placements and spacing retain the 160 × 160 world, broad central combat clearing, bounded 16 scenery groups and connected field exits. Each chapter keeps stable shared geography.

Scenery retains the forest renderer's local 16-column foot-depth partitions: ground-level stones and contact shadows draw below actors, upright masonry sorts by local feet, and the doorway is traversable. Collisions use discrete physical bases instead of blocking an entire picture rectangle. The same obstacle-aware enemy pursuit handles all regional walls. Stage selection previews compose the same floor and atlas frames as the playable map.

No weapon, passive, monster, boss, reward or saved-progress values change in this update. Regression coverage includes asset audits, lazy loading, actual draws across all 30 stages, source aspect ratios, doorway movement in all seven new kits, pursuer detours without jumps, and foreground/background enemy occlusion. Browser QA checks the actual game and region explorer before release.

Final browser review found and corrected a CSS relative-background URL and a narrow frame edge in the crystal floor; these visual-only fixes ship in v5.18.7.
