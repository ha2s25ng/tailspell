'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 function setup(stage=0){const h=createHarness(51812,true);h.game.begin(stage);const g=h.game.g;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.loot=[];g.t=g.worldClock=100;return {...h,g,p:g.player};}
 function collect(h,id){const {game,g,p}=h,item={kind:'slotMachine',x:p.x,y:p.y,r:.44,ttl:45,phase:0};g.loot.push(item);game.updateLoot(.01);assert.equal(game.screen,'slot-reward');assert(item.dead);assert.equal(g.slotSpin.phase,'waiting');g.slotSpin.outcome=game.TAILSPELL_SLOT.outcomes.find(o=>o.id===id);assert(game.spinSlotMachine(g.slotSpin.token));return g.slotSpin.token;}
 check('real kill path produces an item, caps live drops, and never drops from screen-clearing kills',()=>{
  const {game,g,p}=setup();
  for(let i=0;i<4000&&!g.loot.some(i=>i.kind==='slotMachine');i++){const e=game.spawn('green',{x:p.x+2,y:p.y});game.kill(e);g.enemies=[];g.loot=g.loot.filter(i=>i.kind==='slotMachine');}
  assert(g.loot.some(i=>i.kind==='slotMachine'));assert.equal(g.slotDropCount,1);
  for(let i=0;i<200;i++){g.nextSlotDrop=0;const e=game.spawn('green',{x:p.x+2,y:p.y});game.kill(e);}
  assert.equal(g.loot.filter(i=>i.kind==='slotMachine').length,1);
  g.loot=[];g.nextSlotDrop=0;for(let i=0;i<100;i++){const e=game.spawn('green',{x:p.x+2,y:p.y});game.kill(e,false);}assert(!g.loot.some(i=>i.kind==='slotMachine'));
 });
 check('drop policy has exact regular/boss thresholds, opening grace, cooldown and no summoned-petal drops',()=>{
  const {game,g}=setup(),d=game.TAILSPELL_SLOT_DROPS;
  assert(!d.roll(g,{kind:'green'},true,()=>.0015));assert(d.roll(g,{kind:'green'},true,()=>.001499));assert(!d.roll(g,{kind:'boss',isBoss:true},true,()=>0));
  g.nextSlotDrop=0;assert(!d.roll(g,{kind:'boss',isBoss:true},true,()=>.35));assert(d.roll(g,{kind:'boss',isBoss:true},true,()=>.349));
  g.nextSlotDrop=0;g.t=89;assert(!d.roll(g,{kind:'green'},true,()=>0));g.t=100;assert(!d.roll(g,{kind:'petal'},true,()=>0));
 });
 check('777 gives exactly three real upgrades in both modes and never grants levels or XP',()=>{
  for(const stage of [0,1]){
   const h=setup(stage),{game,g,p,element}=h,level=p.level,xp=p.xp,token=collect(h,'jackpot');
   assert(game.finishSlotMachine(token));assert.equal(game.finishSlotMachine(token),false);assert.equal(g.slotRewards,null);assert(game.continueSlotMachine(token));
   const before=Object.values(g.weapons).reduce((n,w)=>n+w.lv,0)+Object.values(g.passives).reduce((a,b)=>a+b,0);
   for(let n=0;n<3;n++){assert.equal(game.screen,'cards');assert.equal(g.cardReason,'slot');assert(element('cards-title').textContent.includes('777'));assert(element('choice-description').textContent.startsWith((n+1)+' / 3'));const at=g.cards.findIndex(c=>['new','growth','passive'].includes(c.type));assert(at>=0);game.selectCard(at);}
   const after=Object.values(g.weapons).reduce((n,w)=>n+w.lv,0)+Object.values(g.passives).reduce((a,b)=>a+b,0);
   assert.equal(after-before,3);assert.equal(p.level,level);assert.equal(p.xp,xp);assert.equal(game.screen,'playing');assert.equal(g.slotRewards,null);assert.equal(game.continueSlotMachine(token),false);
  }
 });
 check('one-pick result grants one actual card and full ranks convert all pending choices to real run gold',()=>{
  const h=setup(),{game,g}=h;let token=collect(h,'skill');game.finishSlotMachine(token);game.continueSlotMachine(token);assert.equal(game.screen,'cards');game.selectCard(0);assert.equal(game.screen,'playing');
  g.weapons=Object.fromEntries(Object.keys(game.W).filter(id=>id!=='cannon').slice(0,5).map(id=>[id,{lv:7,up:[0,0,0],evo:null,awakened:game.AWAKENING_RECIPES.find(r=>r.weapon===id).id}]));g.passives=Object.fromEntries(Object.keys(game.DATA.passives).slice(0,5).map(id=>[id,5]));
  token=collect(h,'jackpot');game.finishSlotMachine(token);const gold=g.gold;game.continueSlotMachine(token);assert.equal(game.screen,'playing');assert(g.gold>=gold+300);assert.equal(g.slotRewards,null);
 });
 check('healing and gold rewards affect the current run exactly once; full health converts healing',()=>{
  for(const id of ['heal','gold']){const h=setup(),{game,g,p}=h;p.hp=40;const token=collect(h,id),wallet=game.saved.gold;const result=game.finishSlotMachine(token);
   assert.equal(p.hp,40);assert.equal(g.gold,0);assert.equal(g.slotSpin.phase,'result');assert.equal(game.saved.gold,wallet);assert.equal(game.finishSlotMachine(token),false);game.continueSlotMachine(token);
   if(id==='heal'){assert.equal(p.hp,100);assert.equal(result.healed,60);}else{assert.equal(g.gold,100);assert.equal(result.gold,100);}
  }
  const h=setup(),token=collect(h,'heal');h.game.finishSlotMachine(token);assert.equal(h.g.gold,0);h.game.continueSlotMachine(token);assert.equal(h.g.gold,100);
 });
 check('combat and world time freeze during spins; old callbacks cannot award a new run',()=>{
  const h=setup(),{game,g,p}=h,token=collect(h,'jackpot'),time=g.t,hp=p.hp;for(let i=0;i<180;i++)game.update(1/60);assert.equal(g.t,time);assert.equal(p.hp,hp);
  game.menu();game.begin();assert.equal(game.finishSlotMachine(token),false);assert.equal(game.continueSlotMachine(token),false);assert.equal(game.g.gold,0);assert.equal(game.g.slotRewards,null);
 });
 check('item has real battle art and namespaced SVG cannot collide with existing UI',()=>{
  const h=setup(),{game,g,p,drawCalls}=h;g.loot=[{kind:'slotMachine',x:p.x+1,y:p.y,r:.44,ttl:45,phase:0}];game.drawBattle();assert(drawCalls.some(c=>c.src===game.ASSET_DATA.pickupSlotMachine));
  const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
  assert(fs.readFileSync(path.join(__dirname,"../../game/runtime.js"),"utf8").includes("'lucky-draw','slot-reward','cards'"));assert(!html.includes('data-force="jackpot"'));assert(!html.includes('TAILSPELL_SLOT_CATALOG'));
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'real kill/drop/collection, automatic spin freeze, three sequential real upgrades, one-pick flow, heal/gold accounting, full-rank fallback, lifecycle cancellation and namespaced battle art'};
};
