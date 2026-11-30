# Approved woodland scene · v5.16.3

Scope: stages 1–5 (garden region) and survival. Other region artwork remains distinct and unchanged.

The approved v5.16.2 concept was reconstructed as one clean terrain plate and four transparent composition sprites: ivy wall, trees and ledge, walk-through arch gateway, broken rampart. Ground artwork contains no actors or effects. Existing animated Nemo, enemies and projectiles remain live game objects.

Assets are in assets/forest-v5163. manifest.json records source dimensions, frames and hashes; prompts.json records the built-in ImageGen prompts. Total runtime WebP size: 775,060 bytes. Ground preserves its 1672:941 aspect ratio and uses mirrored world-space tiling without the old gray terrain wash. Transparent composition shadows are preserved without drawing a duplicate synthetic shadow.

The 160 × 160 world uses 16 connected scenery clusters (17 in survival), with separate elliptical footprints rather than solid rectangular artwork bounds. The gateway opening remains passable. Foreground structures fade when overlapping Nemo. Compound-wall enemy navigation uses bounded alternate movement directions, never position jumps.

Validation: tests/logic/approved-forest-v5163.cjs checks asset hashes, actual renderer sources, world-space terrain aspect ratio, live player movement through the gateway and enemy traversal around the connected wall. Existing region, terrain and full game regression suites also run before deployment.
