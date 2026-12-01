# Scenery variety · v5.18.8

Four new scenery types (roofed well, supply wagon camp, fallen hollow log and forester cottage) were generated with the built-in ImageGen tool in all eight regional material styles. The approved floor and existing wall/tree/gateway artwork remain the visual reference. Runtime assets, exact prompts, source frame bounds, alpha ranges and SHA-256 hashes are recorded in `assets/scenery-v5188`.

Each field now has eight distinct composition types instead of four. The starting clearing keeps its familiar wall, trees and open gateway, with one roofed well replacing the lower-right rampart. Six scenery slots per field change to the new compositions; total density stays at 16 groups per stage and 17 in survival. New outlying places include the supply camp, cottage and hollow-log clearing. Geography is deterministic and shared within each chapter.

Generated sprites retain real transparency and local contact shadows. Their physical stone, wheel, log and building bases have separate compound footprints; roofs and surrounding foliage do not become oversized rectangular collisions. Existing local depth partitions keep ground details below actors and upright surfaces ordered by their feet. Pursuers continue using the same obstacle-aware navigation.

The extra atlas for the active region loads on demand and is reused across stages in that region. The eight WebP atlases total 4,326,106 bytes; each region adds one atlas request, with no per-frame recoloring or new blur passes. Stage selection thumbnails also use the new well art.

Tests cover audited assets and alpha bounds, 31 fields retaining bounded scenery density, lazy region loading and reuse, 36 actual landmark draw/depth cases and enemy pursuit around each landmark without jumps or permanent stalls. Existing world connectivity, opening-clearance, gateway, balance and save regression suites remain part of release validation.
