# Slot machine animation preview

`/slot-machine-test.html` is a separate presentation and reward-flow test. It does not import the production game, contact the ranking service, or read/write localStorage. Main-game random drops are not enabled by this preview.

The approved cream/apricot chihuahua machine illustration was made with the built-in ImageGen tool on 2026-12-02. `machine.png` remains an unchanged copy of that approved preview. `machine-blank.png` is a separate built-in ImageGen edit that removes only the printed reel symbols and reconstructs the original paper. The edit prompt is saved in `machine-blank-prompt.md`. The cabinet and reel outlines remain in the illustration; code paints only moving symbols, with no second paper surface or artificial inner frame.

Random outcomes: 777 10%, one skill pick 35%, healing 35%, 100 demo gold 20%. The preview buttons explicitly force a result and do not enter the random draw count. Max-health healing converts to 100 demo gold. Skill rewards grant bonus choices, without character level/XP. Five weapon/passive slots and Lv.7/Lv.5 caps apply to this demo selection pool. This page does not simulate weapon attacks or awakening selection.

The test button represents collecting a dropped item. Collection automatically starts the reels after a 440ms arrival effect; the machine illustration has no clickable paw/lever or manual spin action. The outcome preview buttons also simulate collection. Skill choices open automatically after the reveal (1.5 seconds for 777, 0.7 seconds for one choice); the resume button is available if that dialog is dismissed.

Animation: each reel recycles three local SVG cells and keeps its transform within one 280-unit pitch, instead of moving a long strip thousands of units. The original curved borders and paper remain untouched during movement and landing. Reels stop at 1.68/2.14/2.60 seconds; 777 adds warm lighting, a gold banner and 34 finite paw/star particles. Reduced-motion mode shortens pickup/spin and disables particle travel. Optional synthesized audio starts only after the user enables sound. Reset cancels pickup, spin and pending automatic reward-dialog timers without granting a reward.

Labels, icons and qualitative descriptions come from the real card renderer via `work/build-slot-preview-assets.cjs`. The standalone state machine is in `model.js` and can be validated with `node tests/logic/slot-preview-v1.cjs`.
