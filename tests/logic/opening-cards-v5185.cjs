'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 const offensive=cards=>{assert.equal(cards.length,3);assert.equal(new Set(cards.map(card=>card.id)).size,3);assert(cards.every(card=>['new','growth'].includes(card.type)));};
 check('first level-up offers three different attacks for each character and game mode',()=>{
  for(const character of ['nemo','dori'])for(const stage of [0,1,11]){
   const {game}=createHarness();game.saved.stagesCleared=30;
   if(character==='dori'){game.saved.gold=2000;game.selectCharacter('dori');}
   game.begin(stage);game.g.player.xp=game.getLevelNeed();game.update(1/60);
   assert.equal(game.g.player.level,2);assert.equal(game.screen,'cards');offensive(game.g.cards);
   const seen=new Set();
   for(let i=0;i<400;i++){
    const cards=game.rollCards(null);offensive(cards);
    for(const card of cards){assert(game.weaponAvailableForCharacter(card.id),character+' '+card.id);seen.add(card.id);}
   }
   assert.equal(seen.size,Object.keys(game.W).filter(id=>game.weaponAvailableForCharacter(id)).length);
  }
 });
 check('opening rerolls stay offensive and the next level returns to the whole random pool',()=>{
  const {game}=createHarness(5185);game.begin();game.g.player.xp=game.getLevelNeed();game.update(1/60);game.g.rerolls=2;
  for(let i=0;i<2;i++){game.reroll();offensive(game.g.cards);}assert.equal(game.g.rerolls,0);
  game.selectCard(0);assert.equal(game.screen,'playing');game.g.player.xp=game.getLevelNeed();game.update(1/60);assert.equal(game.g.player.level,3);
  const counts=new Map();
  for(let i=0;i<1200;i++)for(const card of game.rollCards(null)){const key=card.type+':'+card.id;counts.set(key,(counts.get(key)||0)+1);}
  for(const id of Object.keys(game.DATA.passives))assert(counts.has('passive:'+id),'missing passive '+id);
  assert([...counts.keys()].some(key=>key.startsWith('new:')));assert([...counts.keys()].some(key=>key.startsWith('growth:')));
  // Each eligible card still has one entry, rather than weighting acquired cards.
  for(const [key,count] of counts)assert(count>60&&count<180,key+' suspiciously weighted: '+count);
  game.menu();game.begin();game.g.player.xp=game.getLevelNeed();game.update(1/60);offensive(game.g.cards);
 });
 check('boss bonus choices are not restricted by the opening level-up rule',()=>{
  const {game}=createHarness();game.begin();
  for(const level of [1,2]){
   game.g.player.level=level;game.g.cardReason='bonus';let passive=false;
   for(let i=0;i<100;i++)if(game.rollCards(null).some(card=>card.type==='passive'))passive=true;
   assert(passive,'bonus at player level '+level);
  }
 });
 check('new and upgraded passives use a single prospective Lv. label',()=>{
  const {game,element}=createHarness();game.begin();
  for(const id of Object.keys(game.DATA.passives))for(let rank=0;rank<5;rank++){
   game.g.passives[id]=rank;game.g.cards=[{type:'passive',id,name:game.DATA.passives[id][0]}];game.renderCards();
   const html=element('card-options').innerHTML;
   assert(html.includes('data-category="passive"'));
   assert(html.includes('<span>'+(rank?'패시브 · 강화':'패시브 · 신규')+'</span>'));
   assert(html.includes('class="choice-meta">Lv.'+(rank+1)));
   assert(!/\d\/5|Lv\.0|→/.test(html),id+' duplicate rank notation');
  }
 });
 check('passive HUD and pause labels match weapon Lv. notation',()=>{
  const {game,element}=createHarness();game.begin();game.g.passives={magic:2,cloak:5};game.updateHUD();game.pause();
  for(const id of ['passive-slots','pause-passives']){
   const html=element(id).innerHTML;assert(html.includes('Lv.2'));assert(html.includes('Lv.5'));assert(!html.includes('/5'));
  }
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'three offensive opening cards, offensive rerolls, later random pools, both characters/modes and unified passive levels'};
};
if(require.main===module){const result=module.exports();console.log(`${result.passed}/${result.total} opening-card checks passed`);for(const failure of result.failures)console.error(failure.name+'\n'+failure.error);process.exitCode=result.failures.length?1:0;}
