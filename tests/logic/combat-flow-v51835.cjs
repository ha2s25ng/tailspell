'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(error){checks.push({name,error:error.stack});}};
 function fixture(draw=false){const h=createHarness(51835,draw),{game}=h;game.begin();const g=game.g,p=g.player;p.x=p.y=80;p.invuln=1e9;g.camera={x:80,y:80};g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.bossRestUntil=0;return {...h,g,p};}
 check('opening relief fades smoothly over six minutes and never depends on the current build',()=>{
  const {game,g}=fixture(),flow=game.TAILSPELL_BATTLE_FLOW;
  near(flow.opening(0).hp,.88);near(flow.opening(180).hp,.94);near(flow.opening(360).hp,1);near(flow.opening(900).spawns,1);
  for(const t of [0,30,120,359,360,600]){g.t=t;const before=JSON.stringify(game.difficulty());g.weapons.star.lv=7;g.weapons.star.awakened='star-piercing';assert.equal(JSON.stringify(game.difficulty()),before);}
  let previous=0;for(let t=0;t<=720;t++){g.t=t;const hp=game.difficulty().hp;assert(hp>=previous);previous=hp;}
 });
 check('rank increments stay even and promotion remains a bounded persistent jump for every weapon',()=>{
  const {game,g,p}=fixture();p.attack=100;g.passives={};g.gear={};g.blessings={};
  for(const id of Object.keys(game.W)){
   g.weapons[id]={lv:1,up:[0,0,0],evo:null};const w=g.weapons[id],initial=game.weaponPower(id,game.W[id].coef,w);near(initial,116*game.W[id].coef);
   const expected=initial*((id==='star'?.48:id==='bell'?72/83:.54)/6);
   let last=initial;for(let lv=2;lv<=6;lv++){w.lv=lv;const value=game.weaponPower(id,game.W[id].coef,w);near(value-last,expected);last=value;}
   w.lv=7;const bloom=game.weaponPower(id,game.W[id].coef,w);assert(bloom>last*1.15&&bloom<last*1.4,id);
   w.awakened=game.AWAKENING_RECIPES.find(r=>r.weapon===id).id;const awakened=game.weaponPower(id,game.W[id].coef,w);assert(awakened>bloom*1.20&&awakened<bloom*1.45,id);
  }
 });
 check('interceptors aim ahead, flankers turn sideways and blockers advance slowly without teleporting',()=>{
  const {game,g,p}=fixture();p.velocityX=0;p.velocityY=3.65;
  const intercept=game.spawn('swarm-hare',{x:p.x+6,y:p.y}),flank=game.spawn('swarm-moth',{x:p.x+6,y:p.y}),block=game.spawn('swarm-crab',{x:p.x+5,y:p.y});
  for(const e of [intercept,flank,block]){const x=e.x,y=e.y;game.updateMonster(e,.1);assert(Math.hypot(e.x-x,e.y-y)<=e.speed*game.statusReady(e)*.1+.0001);assert(!game.blockedByTerrain(e.x,e.y,e.r));assert.equal(e.attackState,null);}
  assert(intercept.y>p.y);assert(Math.abs(flank.y-p.y)>.03);assert(block.x<p.x+5);
  assert.equal(g.enemyShots.length,0);assert.equal(g.zones.length,0);
 });
 check('support leaders are capped, only buff nearby common pursuers and cease immediately on death',()=>{
  const {game,g,p}=fixture();g.t=200;
  for(let i=0;i<24;i++)game.spawn('swarm-kelp',{x:p.x+3+(i%3)*.2,y:p.y});
  const leaders=g.enemies.filter(e=>e.conductor);assert.equal(leaders.length,2);
  const nearMob=game.spawn('swarm-hare',{x:p.x+4,y:p.y}),far=game.spawn('swarm-hare',{x:p.x+14,y:p.y}),boss=game.spawn('boss',{x:p.x+3,y:p.y});
  game.updateSwarmSupport();assert(nearMob.supportSource);assert(!far.supportSource);assert(!boss.supportSource);
  const speed=game.statusReady(nearMob);near(speed,1.10);near(game.statusReady(far),1);
  leaders.forEach(e=>e.dead=true);near(game.statusReady(nearMob),1);game.kill(leaders[0]);assert(g.loot.some(item=>item.kind==='coin'));assert.equal(g.metrics.conductorsDefeated,1);
 });
 check('collecting phases reduce spawn pressure and expand only the XP pickup radius',()=>{
  const {game,g,p}=fixture();g.t=100;p.pickup=2.1;p.hp=50;assert(game.startCombatRecovery());const pace=game.wavePace();near(pace.pack,.5);near(pace.interval,1.8);
  const gem={kind:'xp',x:p.x+2.5,y:p.y,xp:3,r:.1,ttl:100,dead:false},coin={kind:'coin',x:p.x+2.5,y:p.y,xp:3,r:.2,ttl:100,phase:0,dead:false};g.loot=[gem,coin];game.updateLoot(.01);
  assert(gem.dead);assert(!coin.dead);near(p.hp,50);assert.equal(g.metrics.recoveryXP,3);assert.equal(g.metrics.recoveries,1);
  g.t=109;assert(!game.combatRecovering());
 });
 check('a horde earns its collecting phase when mostly defeated, with a bounded fallback deadline',()=>{
  const {game,g,p}=fixture();g.t=100;const foes=Array.from({length:8},()=>game.spawn('green',{x:p.x+5,y:p.y}));
  g.pendingHordeRecovery={ids:new Set(foes.map(e=>e.id)),total:8,deadline:118};game.updateCombatRecovery();assert(!game.combatRecovering());
  foes.slice(0,6).forEach(e=>e.dead=true);g.t+=.3;game.updateCombatRecovery();assert(game.combatRecovering());assert.equal(g.pendingHordeRecovery,null);
  g.t=130;g.recoveryUntil=0;g.pendingHordeRecovery={ids:new Set(foes.slice(6).map(e=>e.id)),total:2,deadline:130};game.updateCombatRecovery();assert(game.combatRecovering());
 });
 check('boss entry cancels recovery and pending horde rewards; upcoming bosses retain their timestamps',()=>{
  const {game,g}=fixture();g.t=100;game.startCombatRecovery();g.pendingHordeRecovery={ids:new Set(),total:0,deadline:120};g.boss={id:999};game.updateCombatRecovery();assert(!game.combatRecovering());assert.equal(g.pendingHordeRecovery,null);
  g.boss=null;g.t=game.nextBossEncounter()[1]-3;assert(!game.startCombatRecovery());
 });
 check('pause and time seal do not use up a collecting phase',()=>{
  const {game,g}=fixture();g.t=100;game.startCombatRecovery();const until=g.recoveryUntil;game.pause();game.update(5);assert.equal(g.t,100);assert.equal(g.recoveryUntil,until);game.resume();g.timeSealUntil=g.worldClock+5;for(let i=0;i<60;i++)game.update(1/60);assert.equal(g.t,100);assert(game.combatRecovering());
 });
 check('phase recovery keeps ordinary events, frenzy and forced rushes from overlapping the breather',()=>{
  const {game,g}=fixture();g.t=100;g.nextForestEvent=100;game.startCombatRecovery();game.updateForestEncounter();assert(!g.survivalHorde);assert(g.nextForestEvent>=g.recoveryUntil+5);assert(!g.frenzyUntil);assert(!game.startSurvivalHorde('horde'));
  g.recoveryUntil=0;g.frenzyStarts=g.worldClock+1.2;g.frenzyUntil=g.frenzyStarts+12;assert(!game.startCombatRecovery());
 });
 check('promotion timestamps reflect the actual selected weapon, without adding growth card bias',()=>{
  const {game,g}=fixture();g.t=120;g.weapons.star.lv=6;g.cards=[game.makeGrowth('star')];game.setScreen('cards');game.selectCard(0);assert.equal(g.metrics.bloomAt.star,120);
  g.t=170;g.passives.lucky=5;g.cards=[{type:'awakening',id:'star-piercing'}];game.setScreen('cards');game.selectCard(0);assert.equal(g.metrics.awakeningAt.star,170);
  game.syncBloomWeapons();assert.equal(g.metrics.bloomAt.star,120);
 });
 check('actual hit reports use readable monster names and zero shield damage cannot heal the player',()=>{
  const {game,g,p}=fixture();p.invuln=0;p.hp=80;game.damagePlayer(12,'swarm-hare 접촉');assert(g.metrics.lastHit.reason.includes('서리뜀 토끼'));assert.equal(g.metrics.hitDamage[g.metrics.lastHit.reason],12);near(p.hp,68);
 });
 check('local reports persist once for real runs, never for tests, and retain at most thirty runs',()=>{
  const {game,g,storage}=fixture();g.t=100;g.metrics.bloomAt.star=80;game.TAILSPELL_COMBAT_REPORTS.frame(g.metrics,16);game.TAILSPELL_COMBAT_REPORTS.frame(g.metrics,60);
  game.saveCombatReport('exit');game.saveCombatReport('exit');const key=game.DATA.saveKey+'_combat_reports_v1';let rows=JSON.parse(storage.get(key));assert.equal(rows.length,1);assert.equal(rows[0].frames.slowOver50,1);assert.equal(rows[0].bloomAt.star,80);assert(!('nickname'in rows[0]));assert(!('player_id'in rows[0]));
  for(let i=0;i<40;i++)game.TAILSPELL_COMBAT_REPORTS.save({getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},key,rows[0]);assert.equal(JSON.parse(storage.get(key)).length,30);
  g.reportSaved=false;g.debugUsed=true;game.saveCombatReport('exit');assert.equal(JSON.parse(storage.get(key)).length,30);
 });
 check('bad report storage cannot interrupt a run or modify the real progress save',()=>{
  const {game,g}=fixture();g.t=100;const model=game.TAILSPELL_COMBAT_REPORTS;assert.equal(model.save({getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')}},'key',model.snapshot(g,'test','exit')),false);assert.deepEqual(Array.from(model.read({getItem:()=>'{bad'},'key')),[]);g.debugUsed=true;assert.equal(model.snapshot(g,'test','exit'),null);
 });
 check('combat export is read-only, separates reports from save import and excludes account data',()=>{
  const {game,g,element}=fixture();g.t=100;game.saveCombatReport('exit');game.openSaveTransfer('combat');assert.equal(element('save-data').readOnly,true);assert.equal(element('save-apply').hidden,true);assert.equal(JSON.parse(element('save-data').value).runs.length,1);assert(!element('save-data').value.includes('nickname'));assert.equal(element('save-preview-button').hidden,true);
 });
 check('full promoted combat, support crests and hostile bullets render within fixed budgets',()=>{
  const {game,g,p,drawCalls,vectorCalls}=fixture(true);g.t=200;
  for(let i=0;i<16;i++)game.spawn('swarm-jelly',{x:p.x-4+i*.5,y:p.y+2});game.updateSwarmSupport();
  g.enemyShots=[{x:p.x+1,y:p.y,vx:1,vy:0,r:.18,life:1,pattern:'normal'}];g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,x:p.x+2,y:p.y,r:1.4,life:.4,max:.65});game.drawBattle();assert(drawCalls.every(c=>c.args.every(Number.isFinite)));assert(vectorCalls.length<10000);
  const bullet=vectorCalls.findLastIndex(c=>c.kind==='translate'&&c.args[0]===p.x+1&&c.args[1]===p.y),flower=vectorCalls.findLastIndex(c=>c.kind==='translate'&&c.args[0]===p.x+2&&c.args[1]===p.y);assert(bullet>flower&&flower>=0,'hostile bullet must be drawn above the friendly bloom');
 });
 check('a spell covering the player reveals the same full-resolution sprite without duplicating movement',()=>{
  const {game,g,p,drawCalls}=fixture(true);p.invuln=0;game.drawBattle();drawCalls.length=0;game.drawBattle();const ordinary=drawCalls.length;drawCalls.length=0;
  const before=[p.x,p.y,p.stepDistance];g.effects=[{kind:'flowerBurst',spell:'seed',garden:true,x:p.x,y:p.y,r:1.4,life:.4,max:.65}];game.drawBattle();assert(drawCalls.length>ordinary);assert.deepEqual([p.x,p.y,p.stepDistance],before);
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'smooth opening relief, uniform growth, distinct pursuer roles, bounded support, post-combat recovery, local reports, pause/time seal and real rendering'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
