'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(error){checks.push({name,error:error.stack});}};
 function setup(id='star'){
  const h=createHarness(51830),{game}=h;if(id==='cannon'){game.saved.gold=2000;game.selectCharacter('dori');}game.begin();
  const g=game.g;g.weapons={[id]:{lv:1,up:[0,0,0],evo:null,clock:8}};g.passives={};g.blessings={};g.gear={};g.player.attack=100;g.player.hp=g.player.maxHp=100;game.saved.upgrades.tempo=0;g.enemies=[];g.treeDecor=[];g.map={landmarks:[]};
  return {...h,g,w:g.weapons[id]};
 }
 check('levels one through six grow by uniform meaningful damage and cast increments for all fifteen weapons',()=>{
  for(const id of Object.keys(createHarness().game.W)){const {game,w}=setup(id),coefficient=game.W[id].coef;
   for(let lv=1;lv<=6;lv++){w.lv=lv;const progress=(lv-1)/6,rankPower=id==='star'?1+.48*progress:id==='bell'?(83+72*progress)/83:1+.54*progress;near(game.weaponPower(id,coefficient,w),100*1.16*coefficient*rankPower);near(game.clockMult(id,w),1+.18*progress);}
  }
 });
 check('both real stages gain persistent power and tempo, including orbit and vortex clocks',()=>{
  const expected={star:[1.16,1.5],cannon:[1.16,1.5],orbit:[1.18,1.55],moon:[1.16,1.5],bubble:[1.16,1.5],bloom:[1.16,1.5],cloud:[1.16,1.5],ribbon:[1.16,1.5],book:[1.16,1.5],comet:[1.18,1.55],frost:[1.2,1.6],vortex:[1.18,1.55],seed:[1.2,1.6],bell:[1.12,1.4],feather:[1.16,1.5]};
  for(const [id,scales]of Object.entries(expected)){const {game,g,w}=setup(id);w.lv=7;const raw=100*1.16*game.W[id].coef*(id==='star'?1.48:id==='bell'?155/83:1.54);
   near(game.weaponPower(id,game.W[id].coef,w),raw*(scales[0]+.06));near(game.clockMult(id,w),1.18*1.04);
   w.awakened=game.AWAKENING_RECIPES.find(r=>r.weapon===id).id;near(game.weaponPower(id,game.W[id].coef,w),raw*(scales[1]+.08));near(game.clockMult(id,w),1.18*1.10);
   const power=game.weaponPower(id,game.W[id].coef,w);g.worldClock=10000;near(game.weaponPower(id,game.W[id].coef,w),power);assert(game.NEMO_AWAKENING_STAGES.damageScale(id,{lv:6})===1);
  }
 });
 check('selecting bloom or awakening readies that weapon without resetting other equipped weapons',()=>{
  const {game,g,w,element}=setup();w.lv=6;g.weapons.bell={lv:3,up:[0,0,0],evo:null,clock:7};g.cards=[game.makeGrowth('star')];game.renderCards();assert(element('card-options').innerHTML.includes('위력과 속도 강화'));game.setScreen('cards');game.selectCard(0);assert.equal(w.clock,0);assert.equal(g.weapons.bell.clock,7);
  w.clock=9;g.passives.lucky=5;g.cards=[{type:'awakening',id:'star-piercing'}];game.setScreen('cards');game.selectCard(0);assert.equal(w.clock,0);assert.equal(game.weaponStage(w),2);assert.equal(g.weapons.bell.clock,7);
 });
 check('enemy health and time scaling never compensate for weapon promotion in either mode',()=>{
  for(const stage of [0,12]){const {game,g,w}=setup();if(stage)game.begin(stage);const weapon=game.g.weapons.star;const run=game.g;run.t=480;run.map={landmarks:[]};run.treeDecor=[];const before=JSON.stringify(game.difficulty()),enemy=game.spawn('green',{x:run.player.x+3,y:run.player.y});
   weapon.lv=7;weapon.awakened='star-piercing';assert.equal(JSON.stringify(game.difficulty()),before);const after=game.spawn('green',{x:run.player.x+4,y:run.player.y});near(after.maxHp,enemy.maxHp);
  }
 });
 check('codex metrics show promoted power and cadence from the same actual combat formulas',()=>{
  const {game,w}=setup();w.lv=7;w.awakened='star-piercing';const rows=game.weaponNumbers('star');near(Number(rows[0].v.replaceAll(',','')),Math.round(game.weaponPower('star',game.W.star.coef,w)*100)/100);near(parseFloat(rows[1].v),Math.round(game.cooldown('star',w)*100)/100);
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'unchanged early ranks, persistent first/second power gains, same-weapon immediate readiness, unchanged monster health curves and matching codex metrics'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
