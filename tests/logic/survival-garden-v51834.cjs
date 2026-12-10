'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
const numeric=value=>Number(value.replaceAll(',',''));
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(error){checks.push({name,error:error.stack});}};
 function fixture(seed=false,draw=false,still=false){
  const h=createHarness(51834,draw,still),{game}=h;game.begin();const g=game.g,p=g.player;
  p.x=p.y=80;p.crit=-1;p.invuln=1e9;g.camera={x:80,y:80};g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];
  if(seed){g.weapons={seed:{lv:7,up:[0,0,0],evo:null,clock:0,awakened:game.AWAKENING_RECIPES.find(r=>r.weapon==='seed').id}};g.passives={};}
  return {...h,g,p,game};
 }
 check('six time bands replace the majority roster while unlocking ten animated pursuer forms',()=>{
  const {game,g}=fixture(),rules=game.TAILSPELL_SURVIVAL_ENCOUNTERS;
  assert.equal(Object.keys(rules.swarms).length,10);
  assert.deepEqual(Object.values(rules.swarms).map(e=>e.art).sort(),['ash-viper','clock-scarab','crystal-crab','ember-beetle','frost-hare','kelp-spirit','prism-wisp','snow-moth','star-jelly','tide-ray'].sort());
  const expected=[['swarm-crab','swarm-kelp'],['swarm-hare','swarm-moth'],['swarm-beetle','swarm-viper'],['swarm-jelly','swarm-ray'],['swarm-scarab','swarm-wisp']];
  rules.bands.slice(1).forEach((band,i)=>{
   g.t=band.at-1;const before=game.waveWeights({green:68,blue:20,bramble:12});assert(expected[i].every(id=>!before[id]));
   g.t=band.at+45;const weights=game.waveWeights({green:68,blue:20,bramble:12});assert(expected[i].reduce((n,id)=>n+weights[id],0)>=60);assert((weights.green||0)<=18);
  });
 });
 check('band blending is continuous and does not change the time-based enemy difficulty curve',()=>{
  const {game,g}=fixture(),rules=game.TAILSPELL_SURVIVAL_ENCOUNTERS;
  for(const band of rules.bands.slice(1)){
   const a=rules.weights(band.at,{green:68}),b=rules.weights(band.at+.001,{green:68});
   for(const id of new Set([...Object.keys(a),...Object.keys(b)]))assert(Math.abs((a[id]||0)-(b[id]||0))<.01);
   g.t=band.at-.001;const hp=game.difficulty().hp;g.t=band.at+.001;assert(Math.abs(game.difficulty().hp-hp)<.001);
  }
 });
 check('all new common forms spawn, animate, pursue and drop XP without campaign ranged attacks',()=>{
  const {game,g,p,imageLoads,drawCalls}=fixture(false,true);g.t=700;
  for(const [id,rule] of Object.entries(game.TAILSPELL_SURVIVAL_ENCOUNTERS.swarms)){
   const e=game.spawn(id,{x:p.x+3,y:p.y});assert.equal(e.swarmArt,rule.art);assert(e.hp>0&&e.speed>0);const x=e.x;game.updateMonster(e,.1);assert(e.x<x);assert.equal(e.attackState,null);game.drawEnemy(e);
   game.kill(e,false);e.dead=true;
  }
  assert.equal(g.enemyShots.length,0);assert(drawCalls.length>=10);assert(imageLoads.some(url=>url.includes('frost-hare')));
 });
 check('late live spawn groups actually replace the old opening enemies and respect the common cap',()=>{
  const {game,g}=fixture();g.t=950;
  for(let n=0;n<45;n++)game.spawnGroup({pack:1,cap:1,interval:1});
  const swarm=g.enemies.filter(e=>game.TAILSPELL_SURVIVAL_ENCOUNTERS.swarms[e.kind]);assert(swarm.length>g.enemies.length*.45);assert(g.enemies.length<=190);
 });
 check('a horde warns before spawning, enters offscreen, reserves escape sides and stays bounded',()=>{
  for(const type of ['horde','flank','stampede']){
   const {game,g,p}=fixture();g.t=700;assert(game.startSurvivalHorde(type));const plan=g.survivalHorde;
   assert(plan.sides.length<=2);game.updateSurvivalHorde();assert.equal(g.enemies.length,0);
   g.t+=1.39;game.updateSurvivalHorde();assert.equal(g.enemies.length,0);
   g.t+=.02;game.updateSurvivalHorde();assert(g.enemies.length>0);const count=g.enemies.length;game.spawnGroup();assert.equal(g.enemies.length,count);
   for(let n=0;n<8;n++){g.t+=1.06;game.updateSurvivalHorde();}
   assert.equal(g.survivalHorde,null);assert(g.enemies.length<=24);assert(g.enemies.every(e=>!game.visible(e.x,e.y,.4)&&Math.hypot(e.x-p.x,e.y-p.y)>=9&&!game.blockedByTerrain(e.x,e.y,e.r)));
   assert(g.enemies.every(e=>!game.MD[e.kind].range));assert(g.nextForestEvent>g.t+40);
  }
 });
 check('bosses cancel active hordes; upcoming bosses and rest periods postpone new events',()=>{
  const {game,g}=fixture();g.t=200;assert(game.startSurvivalHorde('flank'));g.boss={id:99};game.updateSurvivalHorde();assert.equal(g.survivalHorde,null);assert.equal(g.enemies.length,0);
  assert(!game.startSurvivalHorde('horde'));g.boss=null;g.t=game.nextBossEncounter()[1]-5;g.nextForestEvent=0;game.updateForestEncounter();assert(!g.survivalHorde);assert(g.nextForestEvent>g.t);
  g.t=500;g.bossRestUntil=510;g.nextForestEvent=0;game.updateForestEncounter();assert(!g.survivalHorde);
 });
 check('pause, cards, time seal and a fresh run cannot leak horde members into gameplay',()=>{
  const {game,g}=fixture();g.t=200;game.startSurvivalHorde('horde');const next=g.survivalHorde.nextAt;game.pause();game.update(3);assert.equal(g.t,200);assert.equal(g.enemies.length,0);
  game.setScreen('cards');game.update(3);assert.equal(g.t,200);game.setScreen('playing');g.timeSealUntil=g.worldClock+10;for(let i=0;i<120;i++)game.update(1/60);assert.equal(g.t,200);assert.equal(g.survivalHorde.nextAt,next);
  game.begin();assert(!game.g.survivalHorde);
 });
 check('campaign enemy weights and event state are unchanged',()=>{
  const {game,g}=fixture();g.stage=game.NEMO_STAGES[0];g.t=90;assert.equal(game.waveWeights({green:100}),g.stage.enemies);assert(!game.startSurvivalHorde('horde'));
 });
 check('awakened flowers plant under three separated enemy groups and bloom simultaneously after a delay',()=>{
  const {game,g,p}=fixture(true);for(const [x,y] of [[2,-2],[4,0],[1,3]]){const e=game.spawn('armor',{x:p.x+x,y:p.y+y});e.hp=e.maxHp=1e6;}
  assert(game.fireWeapon('seed'));assert.equal(g.traps.length,0);assert.equal(g.zones.length,3);const buds=g.zones.slice();assert(buds.every(z=>z.kind==='seedBud'&&z.hit===buds[0].hit));
  game.updateZones(.69);assert(g.enemies.every(e=>e.hp===1e6));game.updateZones(.02);assert(g.enemies.every(e=>e.hp<1e6));assert.equal(g.effects.filter(e=>e.kind==='flowerBurst').length,3);assert.equal(g.zones.length,0);
  for(const e of g.enemies)assert.equal(Math.round((1e6-e.hp)*100)/100,numeric(game.weaponNumbers('seed')[0].v));assert.equal(game.weaponNumbers('seed')[2].v,'3개');
 });
 check('overlapping awakened flowers hit each enemy only once per volley and never follow a moving target',()=>{
  const {game,g,p}=fixture(true);const e=game.spawn('armor',{x:p.x+2,y:p.y});e.hp=e.maxHp=1e6;game.fireWeapon('seed');const bud=g.zones[0];g.zones.push({...bud,id:999});game.updateZones(.71);assert.equal(Math.round((1e6-e.hp)*100)/100,numeric(game.weaponNumbers('seed')[0].v));
  game.fireWeapon('seed');const fixed=g.zones[0].x;e.x+=5;game.updateZones(.71);assert.equal(fixed,p.x+2);assert.equal(Math.round((1e6-e.hp)*100)/100,numeric(game.weaponNumbers('seed')[0].v));
 });
 check('first bloom retains traps and trails, and unused traps wait for pursuers instead of exploding empty',()=>{
  const {game,g,p}=fixture(true);delete g.weapons.seed.awakened;p.moving=true;game.fireWeapon('seed');assert.equal(g.traps.length,1);game.updateTraps(1);assert.equal(g.traps.length,1);assert(g.zones.some(z=>z.kind==='flowerTrail'));
  const trap=g.traps[0],e=game.spawn('armor',{x:trap.x,y:trap.y});e.hp=1e6;game.updateTraps(.01);assert.equal(g.traps.length,0);assert(e.hp<1e6);
 });
 check('buds render finite coordinates in normal and reduced motion; objects expire and remain capped',()=>{
  for(const still of [false,true]){
   const {game,g,p,drawCalls,vectorCalls}=fixture(true,true,still);game.spawn('armor',{x:p.x+2,y:p.y});
   for(let i=0;i<15;i++)game.fireWeapon('seed');assert(g.zones.length<=9);game.drawBattle();assert(drawCalls.every(c=>c.args.every(Number.isFinite)));assert(vectorCalls.length<10000);
   game.updateZones(1);assert.equal(g.zones.length,0);
  }
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'time bands, safe capped horde events, boss/pause/time-seal isolation, planted awakening gardens and one-hit bloom budgets'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
