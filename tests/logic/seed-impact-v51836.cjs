'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(error){checks.push({name,error:error.stack});}};
 function fixture(stage=2,draw=false,still=false){
  const h=createHarness(51836,draw,still),{game}=h;game.begin();const g=game.g,p=g.player;p.x=p.y=80;p.attack=100;p.crit=-1;p.invuln=1e9;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.passives={};
  g.weapons={seed:{lv:7,up:[0,0,0],evo:null,clock:0,...(stage===2?{awakened:game.AWAKENING_RECIPES.find(r=>r.weapon==='seed').id}:{})}};
  const enemy=(dx,dy=0,boss=false)=>{const e=game.spawn('armor',{x:p.x+dx,y:p.y+dy});e.hp=e.maxHp=1e6;e.r=boss?.75:.43;if(boss){e.isBoss=true;e.kind='boss';}return e;};return {...h,g,p,enemy};
 }
 check('a real moving boss is hit before it leaves the bloom, without acquiring crowd control',()=>{
  const {game,g,p,enemy}=fixture(),boss=enemy(3.2,0,true);assert(game.fireWeapon('seed'));const center={x:g.zones[0].x,y:g.zones[0].y};
  for(let i=1;i<=52;i++){const t=i/120;boss.x=p.x+Math.cos(t*1.4)*3.2;boss.y=p.y+Math.sin(t*1.4)*3.2;g.worldClock=t;game.updateZones(1/120);if(t<.41)near(boss.hp,1e6);}
  assert(boss.hp<1e6);near(1e6-boss.hp,Number(game.weaponNumbers('seed')[0].v.replaceAll(',','')));assert(!boss.pushTime);near(center.x,p.x+3.2);near(center.y,p.y);
 });
 check('fast pursuers crossing the planted location are caught by the shorter delayed bloom',()=>{
  const {game,g,p,enemy}=fixture(),foe=enemy(4.5);game.fireWeapon('seed');const raw=g.zones[0].damage;for(let n=1;n<=52;n++){foe.x=p.x+4.5-n/120*4.5;g.worldClock=n/120;game.updateZones(1/120);}near(1e6-foe.hp,Math.round(raw*100)/100);assert(foe.pushTime>0);
 });
 check('primary and nearby center hits are strong while outer splash has its own smaller budget',()=>{
  const {game,g,enemy}=fixture(),target=enemy(2),center=enemy(2.3,.1),splash=enemy(3.55);game.fireWeapon('seed');assert.equal(g.zones.length,1);const z=g.zones[0];assert(!z.primary.has(center.id));assert(!z.primary.has(splash.id));
  game.updateZones(.43);near(1e6-target.hp,Math.round(z.damage*100)/100);near(1e6-center.hp,Math.round(z.damage*100)/100);near(1e6-splash.hp,Math.round(z.splashDamage*100)/100);assert(z.splashDamage<z.damage*.7);assert.equal(g.numbers.length,1);assert.equal(g.numbers.filter(n=>n.emphasis).length,1);
 });
 check('overlapping blooms share one hit and one sound cue per volley and report real hit rates',()=>{
  const {game,g,enemy}=fixture(),e=enemy(2);game.fireWeapon('seed');const z=g.zones[0];g.zones.push({...z,id:999});game.updateZones(.43);near(1e6-e.hp,Math.round(z.damage*100)/100);assert(z.cue.played);assert(z.cue.hit);assert.equal(g.metrics.seedGarden.casts,1);assert.equal(g.metrics.seedGarden.hitVolleys,1);assert.equal(g.metrics.seedGarden.targets,1);assert(game.GAME_SOUNDS.flowerBloom);
  const report=game.TAILSPELL_COMBAT_REPORTS.snapshot({...g,t:100},'5.18.36','exit');assert.equal(report.seedGarden.hitVolleys,1);
 });
 check('planted flowers do not home, teleport, or damage a target that genuinely escapes',()=>{
  const {game,g,p,enemy}=fixture(),foe=enemy(2);game.fireWeapon('seed');const z=g.zones[0];foe.x=p.x+10;game.updateZones(.43);near(foe.hp,1e6);near(z.x,p.x+2);assert.equal(g.metrics.seedGarden.hitVolleys,0);
 });
 check('both flower trails last longer while respecting patch caps and nonstacking damage',()=>{
  for(const stage of [1,2]){const {game,g,p,enemy}=fixture(stage);p.moving=true;for(let i=0;i<12;i++){p.x+=1;g.worldClock+=.5;game.updateFlowerTrail(.5);game.updateZones(.01);}const cap=stage===1?5:6,patches=g.zones.filter(z=>z.kind==='flowerTrail');assert.equal(patches.length,cap);assert(patches.every(z=>z.remain>2.8));
   p.moving=false;g.zones=[];const foe=enemy(0),patch={kind:'flowerTrail',weapon:'seed',x:p.x,y:p.y,r:1,remain:3,next:0,damage:100};g.zones=[{...patch,id:1},{...patch,id:2}];game.updateZones(.01);near(1e6-foe.hp,100);assert.equal(g.effects.filter(e=>e.kind==='flowerBurst'&&e.trail).length,1);
  }
  const {game,g,p}=fixture(1);p.moving=true;game.updateFlowerTrail(.5);p.moving=false;game.updateZones(2.1);assert(g.zones.some(z=>z.kind==='flowerTrail'));game.updateZones(1);assert.equal(g.zones.length,0);
 });
 check('empty casts do not consume flower budgets and stacked casts remain bounded',()=>{
  const {game,g,enemy}=fixture();assert(!game.fireWeapon('seed'));assert(!g.metrics.seedGarden);enemy(2);for(let i=0;i<20;i++)game.fireWeapon('seed');assert.equal(g.zones.length,9);assert.equal(g.metrics.seedGarden.casts,9);game.updateZones(.43);assert.equal(g.zones.length,0);assert(g.effects.length<100);
 });
 check('actual primary power and enlarged hit radius agree with codex values',()=>{
  const {game,g,enemy}=fixture();enemy(2);game.fireWeapon('seed');const z=g.zones[0],rows=game.weaponNumbers('seed');assert.equal(rows[0].k,'중심 만개 피해');near(Number(rows[0].v.replaceAll(',','')),Math.round(z.damage*100)/100);near(Number(rows[3].v),z.r);near(z.r,1.8);
 });
 check('the larger bloom stays readable and bounded with normal or reduced motion',()=>{
  for(const still of [false,true]){const {game,g,enemy,drawCalls,vectorCalls}=fixture(2,true,still);for(let i=0;i<9;i++)enemy(1+(i%3)*1.5,(Math.floor(i/3)-1)*1.5);game.fireWeapon('seed');game.updateZones(.43);game.drawBattle();assert(drawCalls.every(c=>c.args.every(Number.isFinite)));assert(vectorCalls.length<10000);for(let n=0;n<120;n++)game.updateWorldEffects(.02);assert(!g.effects.length);}
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'moving-target hits, shorter rooted windup, primary/splash budgets, shared hit/sound bounds, longer nonstacking trails, reported hit rates and reduced-motion rendering'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
