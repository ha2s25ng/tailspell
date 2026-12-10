'use strict';

// Run from any working directory: node tests/logic/run.cjs
// Uses only Node's built-in modules and writes no generated files.
const suites = [
  ['Flower hit reliability and visible impact', './seed-impact-v51836.cjs'],
  ['Growth, pursuit roles, recovery and local combat reports', './combat-flow-v51835.cjs'],
  ['Survival rosters, safe hordes and planted flower awakening', './survival-garden-v51834.cjs'],
  ['Daily and weekly equipment missions', './missions-v51832.cjs'],
  ['Fifteen distinct second-awakening attacks', './signature-awakenings-v51831.cjs'],
  ['Awakening power and unchanged enemy progression', './awakening-power-v51830.cjs'],
  ['Individual equipment and +5 random enhancements', './equipment-v51824.cjs'],
  ['Permanent equipment, capsule drops and S effects', './equipment-v51821.cjs'],
  ['Engine invariants', './checks.cjs'],
  ['Boss definitions', './boss-checks.cjs'],
  ['Opening boss combat and pursuit', './boss-v5189.cjs'],
  ['Moth boss flight', './moth-motion-v51816.cjs'],
  ['Thirty one-time achievements', './achievements-v51818.cjs'],
  ['Legacy enhancement removal', './rare-checks.cjs'],
  ['Drop/economy remake', './remake-checks.cjs'],
  ['Isolated slot machine preview', './slot-preview-v1.cjs'],
  ['Live slot drops and actual rewards', './slot-game-v51812.cjs'],
  ['Photocard collection', './photo-cards.cjs'],
  ['Playable characters', './characters-checks.cjs'],
  ['Fair monster attacks and targeting', './combat-v5123.cjs'],
  ['Unified skill art', './skill-art-checks.cjs'],
  ['Paper planes and magic frisbee', './paper-moon-checks.cjs'],
  ['Five-rank passives', './passive-v5129-checks.cjs'],
  ['New passives and simple cards', './passive-v51216.cjs'],
  ['Guaranteed awakening queue', './awakening-queue.cjs'],
  ['Independent attack schedule', './schedule-v51224.cjs'],
  ['All weapon awakenings', './all-awakenings-v51224.cjs'],
  ['Stronger weapons and midgame encounters', './awakening-v51811.cjs'],
  ['Frisbee baseline weapon rebalance', './weapon-v51813.cjs'],
  ['Two-stage growth and explicit slot controls', './two-stage-v51814.cjs'],
  ['Quick previews and expanded slot rewards', './quick-preview-v51815.cjs'],
  ['Weapon balance and actual descriptions', './weapon-refresh-v51226.cjs'],
  ['Renewed stage configuration', './stage-config-v51226.cjs'],
  ['Campaign medals and ticket accounting', './stage-progress-v51226.cjs'],
  ['World layout and region palettes', './world-config-v51226.cjs'],
  ['Campaign engine integration', './stage-integration-v5130.cjs'],
  ['Renewed world art and actual draws', './world-art-v5130.cjs'],
  ['Real capsule ticket purchases', './ticket-purchase-v5130.cjs'],
  ['Storybook environments', './storybook-world-v5140.cjs'],
  ['Capsule awakening recipes', './recipe-draw-v5131.cjs'],
  ['Authored regions and recipe guidance', './authored-regions-v5150.cjs'],
  ['Combat arenas and obstacle detours', './arena-world-v5160.cjs'],
  ['Approved layered forest', './approved-forest-v5163.cjs'],
  ['Obstacle-aware horde pursuit', './pursuit-v5165.cjs'],
  ['Stage recipe milestone rewards', './stage-recipes-v5166.cjs'],
  ['Nickname moderation and alias migration', './nickname-v5169.cjs'],
  ['Patch-note dialog and theme', './patch-notes-v5182.cjs'],
  ['First awakening progression and save startup', './first-awakening-v5183.cjs'],
  ['Terrain and frame performance', './performance-v5184.cjs'],
  ['Opening choices and passive labels', './opening-cards-v5185.cjs'],
  ['Layered regional stage scenery', './stage-scenery-v5186.cjs'],
  ['Scenery variety and landmark traversal', './scenery-variety-v5188.cjs']
];
(async()=>{
let failed = 0;
for (const [name, modulePath] of suites) {
  try {
    const result = await require(modulePath)();
    const passed = result.failures.length === 0 && result.passed === result.total;
    console.log(`${passed ? 'PASS' : 'FAIL'} ${name}: ${result.passed}/${result.total}; ${result.detail}`);
    if (!passed) {
      failed++;
      for (const failure of result.failures) {
        console.error(`  ${failure.name}\n${failure.error}`);
      }
    }
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}: ${error.stack}`);
  }
}
console.log(`${failed ? 'FAIL' : 'PASS'} Logic regression suites: ${suites.length - failed}/${suites.length}.`);
process.exitCode = failed ? 1 : 0;
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
