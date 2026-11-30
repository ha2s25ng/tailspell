# Anti-pocket pursuit · v5.16.5

Local tangent steering could circle the wrong member of a compound obstacle indefinitely. This created safe pockets behind linked walls and barrels. Combat power and movement speed are unchanged.

Approaching enemies now share a reverse flow field for their collision radius and the player's position when a wall blocks direct pursuit. Occupancy is cached per arena and radius. A bounded flow flood covers the nearby combat area, disallows diagonal corner cutting and smooths its route with swept ellipse clearance. Every movement remains bounded by the original speed × delta time. Large enemies route around a doorway if their radius cannot fit. Existing retreat/charge and attack wind-up behavior is retained.

Caches keep at most two maps and six radius groups per map. Fields are shared by the horde; target updates are throttled while moving and are recalculated immediately on a new run with a changed target. Stationary targets reuse the same field.

Tests cover 23 opposite-side approaches around the four forest compositions and 140 walkable wall-pocket approaches, continuous collision clearance, speed bounds, 50 enemies sharing one field, clock reset between runs, and two larger radii routing around the arch. All 163 static-player approaches reach contact range without teleportation. Stage and survival share the same pursuit routine.
