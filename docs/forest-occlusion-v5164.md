# Forest actor occlusion fix · v5.16.4

The compound scenery atlas previously had one sorting anchor at its lowest edge. This placed characters behind ground flagstones and incorrectly in front of taller barrels on other parts of the same image. Whole-prop player fading made all these errors especially visible.

The renderer now separates each composition into 16 cached source columns with authored local ground-contact profiles. The portion below each contact line draws in the ground pass, before pickups and actors. Upright portions sort individually with actors using their visible foot baselines. This preserves the approved artwork without repainting assets. Structures remain opaque; only Nemo receives an occlusion reveal overlay. Gate collider ellipses now match the actual barrel and pillar bases and leave the doorway threshold open.

Regression checks execute the real renderer and assert ground paving before a monster, a rear monster before its barrel, and a front monster after its barrel. Both arch columns and barrels are solid while the actual player can still walk through the arch opening. Existing connected-wall detour and source-art checks remain in place.
