# Slot machine animation preview

`/slot-machine-test.html` is a separate presentation and reward-flow test. It does not import the production game, contact the ranking service, or read/write localStorage. Main-game random drops are not enabled by this preview.

The approved cream/apricot chihuahua machine illustration was made with the built-in ImageGen tool on 2026-12-02. `machine.png` is an unchanged copy of that approved preview. Moving reels are SVG layers clipped inside its windows; the illustration is not stretched or regenerated. The dog-themed cabinet, bone lever and paw control retain the approved design.

Random outcomes: 777 10%, one skill pick 35%, healing 35%, 100 demo gold 20%. The preview buttons explicitly force a result and do not enter the random draw count. Max-health healing converts to 100 demo gold. Skill rewards grant bonus choices, without character level/XP. Five weapon/passive slots and Lv.7/Lv.5 caps apply to this demo selection pool. This page does not simulate weapon attacks or awakening selection.

Animation: three independently clipped reel strips stop at 1.68/2.14/2.60 seconds; 777 adds warm lighting, a gold banner and 34 finite paw/star particles. Reduced-motion mode shortens the spin and disables particle travel. Optional synthesized audio starts only after the user enables sound. Reset cancels an in-flight spin without granting a reward.

Labels, icons and qualitative descriptions come from the real card renderer via `work/build-slot-preview-assets.cjs`. The standalone state machine is in `model.js` and can be validated with `node tests/logic/slot-preview-v1.cjs`.
