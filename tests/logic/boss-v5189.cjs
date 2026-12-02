'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 function setup(encounter=0,draw=false){
  const h=createHarness(5189,draw),game=h.game;game.begin();
  const g=game.g,p=g.player;g.bossEncounters=encounter;
  const [kind,at,def]=game.nextBossEncounter();g.t=g.worldClock=at;
  const b=game.spawn(kind,{x:p.x+5,y:p.y},def);g.boss=b;b.spawnedAt=at;return {...h,g,p,b};
 }
 check('opening HP eases exactly the first two bosses and distinct pattern bags replace repeated charges',()=>{
  for(const [index,hp] of [[0,7098],[1,15002],[2,62400]]){
   const {b}=setup(index);assert(Math.abs(b.maxHp-hp)<1e-8);
   if(index===0){assert(b.bossDef.cycles.flat().every(k=>k.startsWith('flower-')));assert.equal(new Set(b.bossDef.cycles[0]).size,3);}
   if(index===1){assert(b.bossDef.cycles.flat().includes('horn-cut'));assert(!b.bossDef.chargeWake);}
  }
 });
 check('survival phases advance by health or time; campaign phases retain their own rules',()=>{
  const {game,g,b}=setup();
  for(const [elapsed,phase] of [[0,0],[59.99,0],[60,1],[119.99,1],[120,2],[600,2]]){g.t=b.spawnedAt+elapsed;assert.equal(game.bossPhase(b),phase);}
  g.t=b.spawnedAt;b.hp=b.maxHp*.2;assert.equal(game.bossPhase(b),2);
  b.hp=b.maxHp;g.stage=game.NEMO_STAGES[0];g.t=b.spawnedAt+600;assert.equal(game.bossPhase(b),0);
 });
 check('all new volleys warn, finish, emit finite forward projectiles and leave readable gaps',()=>{
  for(const encounter of [0,1])for(const phase of [0,1,2]){
   const {game,g,p,b}=setup(encounter);b.hp=b.maxHp*[1,.5,.2][phase];
   for(const kind of b.bossDef.cycles[phase]){
    if(kind==='horn-cut')continue;
    g.enemyShots=[];game.bossCast(b,kind);const first=b.action;
    assert(first.timer>=.75);assert.equal(first.type,'survival-warn');
    game.bossUpdate(b,first.timer-.001);assert.equal(g.enemyShots.length,0);
    let shots=0;
    for(let i=0;i<600&&b.action;i++){
     const aim=b.action.aim;game.bossUpdate(b,1/60);
     for(const shot of g.enemyShots){shots++;assert(Math.cos(Math.atan2(shot.vy,shot.vx)-aim)>.12-1e-8);assert(Number.isFinite(shot.dmg));assert(shot.r===.21);}
     g.enemyShots=[];
    }
    assert(shots>0,kind);assert.equal(b.action,null,kind+' must finish');
   }
  }
 });
 check('aim is locked during each warning, reacquired between volleys, and fired bullets never steer',()=>{
  const {game,g,p,b}=setup(1);p.velocityY=3.65;game.bossCast(b,'horn-sparks');
  const a=b.action,first=a.aim;assert(first>2&&first<Math.PI);
  p.y+=3;game.bossUpdate(b,.3);assert.equal(a.aim,first);
  game.bossUpdate(b,.6);assert(g.enemyShots.length>0);assert.notEqual(a.aim,first);assert(a.timer>=.4);
  const shot=g.enemyShots[0],[vx,vy]=[shot.vx,shot.vy];p.y-=6;game.bossUpdate(b,.1);game.updateShots(.1,true);
  assert.equal(shot.vx,vx);assert.equal(shot.vy,vy);
 });
 check('horn makes one physical charge, then warns before its forward brake volley',()=>{
  const {game,g,b}=setup(1);game.bossCast(b,'horn-cut');assert.equal(b.action.remaining,1);
  let prior={x:b.x,y:b.y},charged=false,braked=false;
  for(let i=0;i<300&&b.action;i++){
   const running=b.action.type==='dash-run',speed=b.action.speed||0;game.bossUpdate(b,1/60);
   if(running){charged=true;assert(Math.hypot(b.x-prior.x,b.y-prior.y)<=speed/60+1e-8);}
   if(b.action?.kind==='horn-brake'){braked=true;assert(b.action.timer>=.62-1/60);assert.equal(g.enemyShots.length,0);break;}
   prior={x:b.x,y:b.y};
  }
  assert(charged&&braked);
 });
 check('off-screen bosses approach physically and cancel unseen volleys; on-screen speed returns to normal',()=>{
  const {game,g,p,b}=setup();b.x=p.x+25;game.bossCast(b,'flower-pollen');const old=b.x;
  game.bossUpdate(b,1/60);assert.equal(b.action,null);assert.equal(g.enemyShots.length,0);
  const travel=old-b.x;assert(travel>b.speed/60);assert(travel<=p.speed*1.18/60+1e-8);
  b.x=p.x+5;b.specialClock=10;const near=b.x;game.bossUpdate(b,1/60);assert(Math.abs(near-b.x-b.speed/60)<1e-8);
 });
 check('regular opening HP relief fades smoothly, without weakening elite or late-game HP',()=>{
  for(const mode of [0,1]){
   const {game}=createHarness();game.begin(mode);const g=game.g,p=g.player;
   for(const [time,factor] of [[0,.90],[180,.90],[270,.95],[360,1],[600,1]]){
    g.t=time;
    const cfg={hp:100,dmg:1,speed:1,r:.4};const regular=game.spawn('green',{x:p.x+3,y:p.y},cfg);
    assert(Math.abs(regular.hp/(100*game.difficulty().hp)-factor)<1e-8);
    const elite=game.spawn('petal',{x:p.x+3,y:p.y},cfg);assert(Math.abs(elite.hp/(100*(1+(game.difficulty().hp-1)*.62))-1)<1e-8);
   }
  }
 });
 check('survival charge paths stop before solid terrain and never travel through a wall',()=>{
  const {game,g,p,b}=setup(1);b.x=p.x-5;g.map={landmarks:[{x:p.x-2,y:p.y,rx:.55,ry:2.5}]};
  game.bossCast(b,'horn-cut');assert(b.action.travel<2);
  for(let frame=0;frame<180&&b.action?.kind==='horn-cut';frame++){
   game.bossUpdate(b,1/60);assert(!game.blockedByTerrain(b.x,b.y,b.r));
  }
 });
 check('the opening bosses visibly crouch for their action warning',()=>{
  const {game,b,vectorCalls}=setup(0,true);game.bossCast(b,'flower-pollen');game.drawEnemy(b);
  assert(vectorCalls.some(call=>call.kind==='scale'&&Math.abs(call.args[1]-.92)<1e-8));
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'distinct opening encounters, timed phases, forward locked volleys, physical charge/follow-up, off-screen pursuit and smooth opening relief'};
};
if(require.main===module){const r=module.exports();console.log(r);process.exitCode=r.failures.length?1:0;}
