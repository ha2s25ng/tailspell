'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 function fixture(id,awake=true,draw=false,still=false){
  const h=createHarness(51811,draw,still),{game}=h;
  if(id==='cannon'){game.saved.gold=2000;game.selectCharacter('dori');}game.begin();
  const g=game.g,p=g.player;p.x=p.y=80;p.crit=-1;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];
  g.weapons={[id]:{lv:7,up:[0,0,0],evo:null,break:false,clock:0}};g.passives={};
  const recipe=game.AWAKENING_RECIPES.find(r=>r.weapon===id);
  if(awake){g.passives[recipe.passive]=5;g.cards=[{type:'awakening',id:recipe.id}];game.setScreen('cards');game.selectCard(0);}
  const enemy=(dx,dy=0,boss=false)=>{const e=game.spawn('armor',{x:p.x+dx,y:p.y+dy});e.hp=e.maxHp=1e6;e.isBoss=boss;if(boss)e.kind='boss';return e;};
  return {...h,g,p,w:g.weapons[id],enemy};
 }
 check('starter strengthening preserves cast cadence and comparable base DPS',()=>{
  const {game}=fixture('star',false),w={lv:1,up:[0,0,0]};
  assert.equal(game.W.star.cd,.85);assert.equal(game.W.cannon.cd,1.3);
  const oldStar=110*.6,newStar=game.weaponPower('star',game.W.star.coef,w);
  assert(newStar/oldStar>1.33&&newStar/oldStar<1.35);
  const ratio=(game.weaponPower('cannon',game.W.cannon.coef,w)/game.W.cannon.cd)/(newStar/.85);
  assert(ratio>.95&&ratio<1.10);
 });
 check('awakened star physically pierces every enemy without losing power',()=>{
  const {game,g,p,enemy}=fixture('star');const foes=[2,3,4,5].map(x=>enemy(x));
  game.fireWeapon('star');const shot=g.shots[0];g.shots=[shot];
  // Full piercing follows the projectile's real path, instead of chaining toward the next target.
  foes.forEach((e,i)=>{e.x=shot.x+shot.vx/shot.speed*(1+i*1.5);e.y=shot.y+shot.vy/shot.speed*(1+i*1.5);});
  for(let i=0;i<80;i++)game.updateShots(1/120,false);
  assert(foes.every(e=>e.hp<1e6));assert(foes.every(e=>e.hp===foes[0].hp));
  for(let i=0;i<80;i++)game.updateShots(1/120,false);assert.equal(g.shots.length,0);
 });
 check('seed awakening retains existing traps and trail while new casts plant enemy gardens',()=>{
  const {game,g,p,enemy}=fixture('seed',false);enemy(1);assert(game.fireWeapon('seed'));const trap=g.traps[0];
  const recipe=game.AWAKENING_RECIPES.find(r=>r.weapon==='seed');g.passives[recipe.passive]=5;g.cards=[{type:'awakening',id:recipe.id}];game.setScreen('cards');game.selectCard(0);
  assert(g.traps.includes(trap));p.moving=true;p.x+=2;assert(game.fireWeapon('seed'));game.updateFlowerTrail(.5);
  assert(g.traps.includes(trap));assert(g.zones.some(z=>z.kind==='seedBud'));assert(g.zones.some(z=>z.kind==='flowerTrail'));assert.equal(game.weaponNumbers('seed')[2].v,'3개');
 });
 check('cloud awakening uses three visibly staggered lightning strikes',()=>{
  const {game,g,enemy}=fixture('cloud'),boss=enemy(4,0,true);g.boss=boss;game.fireWeapon('cloud');
  const initial=boss.hp;assert(initial<1e6);game.updateScheduledEvents(.17);assert.equal(boss.hp,initial);
  game.updateScheduledEvents(.02);assert(boss.hp<initial);const second=boss.hp;game.updateScheduledEvents(.18);assert(boss.hp<second);assert.equal(g.effects.filter(e=>e.kind==='thunder').length,3);
 });
 check('frost shatter works on bosses but neither freezes nor repeatedly triggers inside its cooldown',()=>{
  const {game,g,enemy}=fixture('frost'),boss=enemy(1,0,true);
  const hit=()=>{g.shots=[{kind:'frost',weapon:'frost',x:boss.x,y:boss.y,vx:0,vy:0,r:.2,life:1,damage:100,chains:0,hit:new Set(),trail:[],dead:false}];game.updateShots(.001,false);};
  hit();hit();hit();assert.equal(boss.hp,999645);assert(!boss.frozenUntil);assert(g.effects.some(e=>e.kind==='frostBurst'&&e.awakened));
  hit();hit();hit();assert.equal(boss.hp,999345);
 });
 check('returning frisbee gains a stronger return only after its physical outbound trip',()=>{
  const {game,g,enemy}=fixture('moon');enemy(3);game.fireWeapon('moon');const s=g.shots[0],damage=s.damage;
  assert(!s.returning);for(let n=0;n<200&&!s.returning;n++)game.updateShots(.01,false);
  assert(s.returning);assert(Math.abs(s.damage-damage*.70)<1e-8);
 });
 check('midgame visitors unlock gradually, survive the real spawn pipeline and have fair locked windups',()=>{
  const {game,g,p}=fixture('star',false);
  for(const [id,rule]of Object.entries(game.SURVIVAL_VISITORS)){
   g.t=rule.at-1;assert(!game.waveWeights({green:100})[id]);g.t=rule.at;assert(game.waveWeights({green:100})[id]>0);
   g.enemies=[];g.endlessIntroduced.clear();
   for(let n=0;n<35;n++)game.spawnGroup({pack:1,cap:1,interval:1});
   assert(g.enemies.some(e=>e.kind===id),id);assert(g.enemies.filter(e=>e.kind===id).length<=rule.cap);
   const e=g.enemies.find(e=>e.kind===id);e.x=p.x+4;e.y=p.y;e.patternTimer=0;g.enemies=[e];g.enemyShots=[];
   game.updateMonster(e,.001);assert.equal(e.attackState?.type,'campaign-warn');assert(e.attackState.t>=.7);assert.equal(g.enemyShots.length,0);
   const aim=e.attackState.aim;p.y+=2;game.updateMonster(e,.1);assert.equal(e.attackState.aim,aim);
  }
 });
 check('all awakening visuals render finite coordinates in reduced motion too',()=>{
  for(const still of [false,true])for(const id of Object.keys(createHarness().game.W)){
   const {game,g,p,drawCalls,vectorCalls,enemy}=fixture(id,true,true,still);p.invuln=1e9;enemy(1.8);enemy(3,1);enemy(4,-1);
   for(let n=0;n<90;n++){g.worldClock+=1/30;if(id==='seed'){p.moving=true;p.x+=.02;}if(n%30===0)game.fireWeapon(id);game.updateOrbit(1/30);game.updateVortex(1/30);game.updateTraps(1/30);game.updateZones(1/30);game.updateShots(1/30,false);game.updateScheduledEvents(1/30);game.drawBattle();}
   for(const call of drawCalls)assert(call.args.every(Number.isFinite),id);assert(vectorCalls.length>0,id);
  }
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'starter parity, physical full-power piercing, retained traps, staggered lightning, boss-safe shatter, real return pass, capped midgame visitors and finite reduced-motion renders'};
};
