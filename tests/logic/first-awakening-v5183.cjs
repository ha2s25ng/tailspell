'use strict';
const assert = require('node:assert/strict');
const { createHarness } = require('./harness.cjs');
module.exports = () => {
 const results = [], check = (name, fn) => { try { fn(); results.push({ name }); } catch (error) { results.push({ name, error: error.stack }); } };
 check('cold startup retains a real save containing previously found recipes', () => {
  const old = { version:1, gold:725, stagesCleared:10, recipeDiscoveries:['bell-ward','star-piercing'], awakeningDiscoveries:['moon-return'], charactersOwned:['nemo','dori'], characterEquipped:'dori', costumesOwned:['default','rain'], costumeEquipped:'rain', upgrades:{attack:2,hp:1}, stageRecipeRewardsClaimed:[10] };
  const { game } = createHarness(123, false, false, old);
  for (const key of ['gold','stagesCleared','characterEquipped','costumeEquipped']) assert.equal(game.saved[key], old[key], key);
  assert.deepEqual(Array.from(game.saved.recipeDiscoveries), old.recipeDiscoveries);
  assert.deepEqual(Array.from(game.saved.awakeningDiscoveries), old.awakeningDiscoveries);
  assert.deepEqual(Array.from(game.saved.stageRecipeRewardsClaimed), [10]);
  assert.equal(game.saved.upgrades.attack, 2);
  assert.equal(game.saved.upgrades.hp, 1);
  assert.equal(game.readSave().gold, 725);
 });
 check('only starter pairs are public, without creating false discovery records', () => {
  const { game, element } = createHarness();
  assert.deepEqual(Array.from(game.knownAwakeningRecipes()).sort(), ['cannon-bounce','star-piercing']);
  assert.equal(game.saved.recipeDiscoveries.length, 0);
  assert.equal(game.saved.awakeningDiscoveries.length, 0);
  game.begin();
  for (const recipe of game.AWAKENING_RECIPES) {
   game.setCodexCategory('evolutions'); game.selectCodexEntry(recipe.id);
   const detail = element('codex-details').innerHTML;
   assert.equal(detail.includes('아직 발견하지 못한 각성'), !recipe.starter, recipe.id);
   game.g.cards = [{ type:'growth', id:recipe.weapon, name:game.W[recipe.weapon].name }];
   game.g.weapons[recipe.weapon] ??= { lv:1, up:[0,0,0] };
   game.renderCards();
   assert.equal(element('card-options').innerHTML.includes('choice-known-recipe'), !!recipe.starter, recipe.id);
  }
 });
 check('capsules and stage milestones never spend rewards on public pairs', () => {
  const { game } = createHarness(), recipes = game.AWAKENING_RECIPES;
  const pool = game.NEMO_DRAW.recipePool(game.saved, recipes);
  assert.equal(pool.length, 13);
  assert(pool.every(recipe => !recipe.starter));
  const old = game.normalizeSave({stagesCleared:30,gold:1000});
  const claimed = game.NEMO_CAMPAIGN_PROGRESS.claimRecipes(old, recipes, () => 0);
  assert.equal(claimed.rewards.length, 3);
  assert(claimed.rewards.every(reward => reward.recipe && !reward.recipe.starter));
  const complete = {...old, recipeDiscoveries:pool.map(recipe => recipe.id)};
  assert.equal(game.NEMO_DRAW.recipePool(complete, recipes).length, 0);
  const tickets = game.NEMO_CAMPAIGN_PROGRESS.claimRecipes(complete, recipes, () => 0);
  assert.equal(tickets.save.capsuleTickets, 3);
  const rates = game.NEMO_DRAW.rates(old, [{id:'photo',rank:'R'}], [{id:'outfit'}], recipes);
  assert.equal(rates.recipe, .10);
  assert.equal(rates.costume, .05);
 });
 check('public starter recipes still require 7+5 and the next level choice', () => {
  const { game } = createHarness(); game.begin();
  assert.equal(game.g.weapons.star.lv, 1);
  assert.equal(Object.keys(game.g.passives).length, 0);
  for (const [weapon,passive,offered] of [[6,5,false],[7,4,false],[7,5,true]]) {
   game.g.weapons.star.lv = weapon; game.g.passives.lucky = passive; game.g.cardReason = 'level';
   assert.equal(game.rollCards(null)[0].type === 'awakening', offered);
  }
  assert.equal(game.rollCards(null)[0].id, 'star-piercing');
  game.g.cardReason = 'bonus'; assert(!game.rollCards(null).some(card => card.type === 'awakening'));
 });
 check('upper ranks keep bounded base growth and gain clear persistent promotion steps', () => {
  const { game } = createHarness(); game.begin(); game.g.player.attack = 100; game.g.passives = {};
  for (const [id, data] of Object.entries(game.W)) {
   const weapon = {lv:1,up:[0,0,0],evo:null}; game.g.weapons[id] = weapon;
   const opening = game.weaponPower(id,data.coef,weapon); assert(Math.abs(opening-116*data.coef)<1e-8);
   let previous = opening;
   for (let lv=2;lv<=7;lv++) {
    weapon.lv=lv; const damage=game.weaponPower(id,data.coef,weapon); assert(damage>=previous, id+' rank '+lv); previous=damage;
   }
   const oldMax=116*data.coef*(id==='star'?1.20:id==='bell'?127/83:1.30);
   const beforeBloom=previous/game.NEMO_AWAKENING_STAGES.damageScale(id,weapon);
   assert(beforeBloom/oldMax>=1.08 && beforeBloom/oldMax<=1.15, id+' bounded base upper-rank increase');
   weapon.awakened=game.AWAKENING_RECIPES.find(recipe=>recipe.weapon===id).id;
   const awakenedPower=game.weaponPower(id,data.coef,weapon);assert(awakenedPower>previous*1.20&&awakenedPower<previous*1.50,id+' second-stage power jump');
  }
 });
 check('ordinary ranks grow evenly before the seventh-rank bloom; native crit stays even at seven', () => {
  const { game } = createHarness(); game.begin(); game.g.passives={}; game.g.player.attack=100;
  for(const [id,data] of Object.entries(game.W)){
   const weapon={lv:1,up:[0,0,0],evo:null};game.g.weapons[id]=weapon;
   const rows=[];
   for(let lv=1;lv<=7;lv++){
    weapon.lv=lv;
    rows.push([game.weaponPower(id,data.coef,weapon),game.clockMult(id,weapon),game.wpCrit(id)]);
   }
   for(let stat=0;stat<3;stat++)for(let rank=2;rank<(stat===2?7:6);rank++){
    assert(Math.abs((rows[rank][stat]-rows[rank-1][stat])-(rows[1][stat]-rows[0][stat]))<1e-8,id+' equal stat '+stat+' at rank '+(rank+1));
   }
   if(id==='star'||id==='cannon')for(const [rank,count] of [[3,1],[4,3],[7,3]]){weapon.lv=rank;assert.equal(game.projectileCount(id,weapon),count,id+' Lv.4 gimmick');}
  }
 });
 check('XP can be recovered from farther away, without extra XP or faster level thresholds', () => {
  const { game } = createHarness(); game.begin(); const p=game.g.player;
  const gem=gap=>({x:p.x+gap,y:p.y,xp:8,kind:'xp',ttl:95,r:.2,phase:0});
  game.g.loot=[gem(2.02),gem(2.30)]; game.updateLoot(1/60);
  assert.equal(p.xp,8); assert.equal(game.g.loot.length,1);
  game.g.passives.magnet=1; game.updateLoot(1/60);
  assert.equal(p.xp,16); assert.equal(game.g.loot.length,0);
  for(const [level,need] of [[1,10],[5,32],[10,66],[15,90]]){p.level=level;assert.equal(game.getLevelNeed(),need);}
 });
 const failures=results.filter(result=>result.error);
 return {passed:results.length-failures.length,total:results.length,failures,detail:'cold-save retention, starter-only disclosure, private reward pools, unchanged 7+5 gates, bounded late ranks and real XP recovery'};
};
if(require.main===module){const result=module.exports();console.log(`${result.passed}/${result.total} first-awakening checks passed`);for(const failure of result.failures)console.error(failure.name+'\n'+failure.error);process.exitCode=result.failures.length?1:0;}
