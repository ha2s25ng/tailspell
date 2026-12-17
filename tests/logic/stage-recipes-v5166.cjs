'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=async()=>{
 const results=[],check=async(name,fn)=>{try{await fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 const {game}=createHarness(),api=game.NEMO_CAMPAIGN_PROGRESS,recipes=game.AWAKENING_RECIPES.filter(recipe=>!recipe.starter);
 await check('legacy clears retroactively unlock one reward per ten stages without auto-granting',()=>{
  for(const [cleared,count] of [[0,0],[9,0],[10,1],[19,1],[20,2],[30,3]]){
   const save=game.normalizeSave({stagesCleared:cleared,gold:725,charactersOwned:['nemo','dori'],costumesOwned:['default','rain'],upgrades:{hp:2}});
   assert.equal(api.pendingRecipes(save).length,count);assert.equal(save.recipeDiscoveries.length,0);assert.equal(save.gold,725);assert.equal(save.upgrades.hp,2);assert(save.costumesOwned.includes('rain'));
  }
 });
 await check('bulk rewards exclude capsule and actual awakening discoveries and cannot repeat',()=>{
  const old=game.normalizeSave({stagesCleared:30,gold:999,recipeDiscoveries:[recipes[0].id],awakeningDiscoveries:[recipes[1].id]});
  const result=api.claimRecipes(old,recipes,()=>0);assert.equal(result.rewards.length,3);
  const ids=result.rewards.map(r=>r.recipe.id);assert.equal(new Set(ids).size,3);assert(!ids.includes(recipes[0].id));assert(!ids.includes(recipes[1].id));assert.equal(old.recipeDiscoveries.length,1);assert.equal(result.save.gold,999);
  const reload=game.normalizeSave(JSON.parse(JSON.stringify(result.save)));assert.equal(api.claimRecipes(reload,recipes),null);assert.equal(api.pendingRecipes(reload).length,0);
 });
 await check('last recipe is unique and remaining milestones award exactly one ticket each',()=>{
  const old=game.normalizeSave({stagesCleared:30,capsuleTickets:4,recipeDiscoveries:recipes.slice(1).map(r=>r.id)}),result=api.claimRecipes(old,recipes,()=>.9);
  assert.equal(result.rewards.filter(r=>r.recipe).length,1);assert.equal(result.rewards.filter(r=>r.tickets===1).length,2);assert.equal(result.save.capsuleTickets,6);assert.equal(result.save.recipeDiscoveries.length,recipes.length);
  const full=api.claimRecipes(game.normalizeSave({stagesCleared:20,recipeDiscoveries:recipes.map(r=>r.id)}),recipes);assert.equal(full.save.capsuleTickets,2);
 });
 await check('claimed ten-stage reward stays claimed while a later milestone becomes available',()=>{
  const initial=api.claimRecipes(game.normalizeSave({stagesCleared:10}),recipes,()=>0);
  const later=game.normalizeSave({...initial.save,stagesCleared:20,stageRecipeRewardsClaimed:[10,10,999,'20']});assert.deepEqual(Array.from(api.pendingRecipes(later)),[20]);
  assert.equal(api.claimRecipes(later,recipes,()=>0).rewards.length,1);
 });
 await check('engine claim saves atomically, shows both recipe ingredients and persists after reload',async()=>{
  const {game,storage,element}=createHarness();game.saved=game.normalizeSave({stagesCleared:20,gold:800});storage.set(game.DATA.saveKey,JSON.stringify(game.saved));game.setScreen('menu');
  game.renderStageRecipeRewards();assert.equal(element('stage-recipe-menu').hidden,false);
  const [a,b]=await Promise.all([game.claimStageRecipeRewards(),game.claimStageRecipeRewards()]);assert(a);assert.equal(b,false);
  assert.equal(game.saved.stageRecipeRewardsClaimed.length,2);assert.equal(game.readSave().recipeDiscoveries.length,2);assert.equal(game.saved.gold,800);assert.equal(element('stage-recipe-menu').hidden,true);
  const html=element('stage-recipe-rewards').innerHTML;assert(html.includes('awakening-combination'));assert(html.includes('recipe-scroll.webp'));assert(!html.includes('undefined'));assert(html.includes('스테이지 10 달성'));assert(html.includes('스테이지 20 달성'));
  assert.equal(await game.claimStageRecipeRewards(),false);
 });
 await check('failed storage leaves both the rewards and their claim flags available',async()=>{
  const {game,storage}=createHarness();game.saved=game.normalizeSave({stagesCleared:10,gold:400});storage.set(game.DATA.saveKey,JSON.stringify(game.saved));game.setScreen('menu');const set=storage.set;
  storage.set=()=>{throw Error('quota');};try{assert.equal(await game.claimStageRecipeRewards(),false);}finally{storage.set=set;}
  assert.equal(game.saved.recipeDiscoveries.length,0);assert.equal(api.pendingRecipes(game.saved).length,1);assert.equal(game.saved.stageRecipeRewardsClaimed.length,0);
  assert.equal(await game.claimStageRecipeRewards(),true);
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'10/20/30 retroactive rewards, unique unknown recipes, ticket fallback, duplicate-click guard and storage rollback'};
};
if(require.main===module)module.exports().then(r=>{console.log(r.passed+'/'+r.total);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;});
