'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
const near=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);
function fixture(id,stage=2,draw=false,still=false){
 const h=createHarness(51831,draw,still),{game}=h;if(id==='cannon'){game.saved.gold=2000;game.selectCharacter('dori');}game.begin();const g=game.g,p=g.player;
 p.x=p.y=80;p.attack=100;p.crit=-1;p.invuln=1e9;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.passives={};g.blessings={};g.weapons={[id]:{lv:stage?7:6,up:[0,0,0],evo:null,clock:0}};
 const w=g.weapons[id];if(stage===2)w.awakened=game.AWAKENING_RECIPES.find(r=>r.weapon===id).id;
 const enemy=(dx=3,dy=0,boss=false)=>{const e=game.spawn('armor',{x:p.x+dx,y:p.y+dy});e.hp=e.maxHp=1e6;e.r=.20;if(boss){e.isBoss=true;e.kind='boss';g.boss=e;}return e;};
 const tick=dt=>{g.worldClock+=dt;game.updateShots(dt,false);game.updateTraps(dt);game.updateZones(dt);game.updateWorldEffects(dt);};return {...h,game,g,p,w,enemy,tick};
}
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(error){checks.push({name,error:error.stack});}};
 check('every awakened star crosses a ten-enemy line at full power then expires normally',()=>{
  for(let index=0;index<4;index++){const {game,g,p,enemy,tick}=fixture('star');enemy(3);game.fireWeapon('star');const all=g.shots.slice();assert.equal(all.length,4);assert(all.every(s=>s.piercesAll&&s.chains===0));const s=all[index],power=s.damage,nx=s.vx/s.speed,ny=s.vy/s.speed;g.enemies=[];
   const row=Array.from({length:10},(_,i)=>enemy(s.x-p.x+nx*(1+i*1.35),s.y-p.y+ny*(1+i*1.35)));g.shots=[s];for(let frame=0;frame<250;frame++)tick(1/240);
   assert(row.every(e=>e.hp<1e6));for(const e of row)near(1e6-e.hp,Math.round(power*100)/100);assert.equal(g.shots.length,0);near(s.damage,power);
  }
 });
 check('ordinary and first-bloom stars retain their one-hit and two-hit limits',()=>{
  for(const stage of [0,1]){const {game,g,p,enemy,tick}=fixture('star',stage);enemy(3);game.fireWeapon('star');const s=g.shots[0],nx=s.vx/s.speed,ny=s.vy/s.speed;g.enemies=[];const row=Array.from({length:4},(_,i)=>enemy(s.x-p.x+nx*(1+i*1.6),s.y-p.y+ny*(1+i*1.6)));g.shots=[s];for(let frame=0;frame<240;frame++)tick(1/240);assert.equal(row.filter(e=>e.hp<1e6).length,stage===0?1:2);assert(!s.piercesAll);}
 });
 check('unlimited piercing cannot hit one enemy repeatedly or bypass the same-volley damage reduction',()=>{
  const {game,g,enemy,tick}=fixture('star'),e=enemy(3,0,true);game.fireWeapon('star');const shots=g.shots.slice(),expected=Math.round(shots[0].damage*100)/100+shots.slice(1).reduce((n,s)=>n+Math.round(s.damage*.65*100)/100,0);for(const s of shots){s.x=e.x;s.y=e.y;s.vx=s.vy=0;s.target=null;}tick(.001);near(1e6-e.hp,expected);const hp=e.hp;for(let i=0;i<20;i++)tick(.01);near(e.hp,hp);
 });
 check('giant cannon changes three small balls into one larger ball with three bounded bounces',()=>{
  const a=fixture('cannon',1);a.enemy(2);a.game.fireWeapon('cannon');assert.equal(a.g.shots.length,3);
  const b=fixture('cannon');b.enemy(2);b.game.fireWeapon('cannon');assert.equal(b.g.shots.length,1);const shot=b.g.shots[0];assert.equal(shot.r,.40);assert.equal(shot.bounces,3);assert.equal(b.game.weaponNumbers('cannon')[2].v,'1개');near(b.game.weaponReach('cannon'),1.85);
 });
 check('six orbit stars occupy two opposite-moving radii and preserve the shared contact gate',()=>{
  const {game,g,p,w,enemy}=fixture('orbit'),r=game.weaponReach('orbit'),n=game.projectileCount('orbit',w);assert.equal(n,6);w.angle=0;const inside=game.orbitPosition(p,w,0,n,r),outside=game.orbitPosition(p,w,3,n,r);near(Math.hypot(inside.x-p.x,inside.y-p.y),r*.78);near(Math.hypot(outside.x-p.x,outside.y-p.y),r*1.18);w.angle=.1;const next=game.orbitPosition(p,w,0,n,r),nextOuter=game.orbitPosition(p,w,3,n,r);assert(next.y>inside.y);assert(nextOuter.y<outside.y);const e=enemy(next.x-p.x,next.y-p.y);game.updateOrbit(.001);const hp=e.hp;game.updateOrbit(.001);near(e.hp,hp);
 });
 check('twin frisbees follow two real outbound lanes and both return',()=>{
  const {game,g,enemy,tick}=fixture('moon');enemy(4);game.fireWeapon('moon');assert.equal(g.shots.length,2);assert.notEqual(g.shots[0].vy,g.shots[1].vy);const shots=g.shots.slice();assert(shots.every(s=>s.returnAllowed));for(let i=0;i<140;i++)tick(.01);assert(shots.every(s=>s.returning));assert.equal(game.weaponNumbers('moon')[2].v,'2개');
 });
 check('one giant bubble produces exactly six radial children sharing a nonrecursive hit budget',()=>{
  const {game,g,enemy}=fixture('bubble');enemy(3);game.fireWeapon('bubble');assert.equal(g.shots.length,1);assert.equal(g.shots[0].r,.42);game.explodeBubble(g.shots[0]);assert.equal(g.pendingShots.length,6);const children=g.pendingShots.slice();assert.equal(new Set(children.map(s=>Math.atan2(s.vy,s.vx).toFixed(3))).size,6);assert(children.every(s=>s.small&&s.sharedHits===children[0].sharedHits));g.pendingShots=[];game.explodeBubble(children[0]);assert.equal(g.pendingShots.length,0);
 });
 check('a flowering garden emits one six-petal volley and never recursively creates more gardens',()=>{
  const {game,g,enemy}=fixture('bloom');enemy(4);game.fireWeapon('bloom');assert.equal(g.zones.length,1);g.worldClock=.61;game.updateZones(.61);assert.equal(g.pendingShots.length,6);assert(g.pendingShots.every(s=>s.kind==='bloomPetal'&&s.weapon==='bloom'&&s.awakeningStage===2));game.updateZones(.1);assert.equal(g.pendingShots.length,6);assert.equal(g.zones.length,1);
 });
 check('storm clouds deliver three staggered strikes rather than one invisible damage increase',()=>{
  const {game,g,enemy}=fixture('cloud');enemy(3,0,true);enemy(4,1);enemy(4,-1);game.fireWeapon('cloud');assert.equal(g.effects.filter(e=>e.kind==='thunder').length,1);game.updateScheduledEvents(.19);assert.equal(g.effects.filter(e=>e.kind==='thunder').length,2);game.updateScheduledEvents(.19);assert.equal(g.effects.filter(e=>e.kind==='thunder').length,3);assert(g.effects.filter(e=>e.kind==='fairyLightning').length<=2);
 });
 check('cross ribbons have four headings but each target receives at most two hits',()=>{
  const {game,g,enemy}=fixture('ribbon'),e=enemy(1,1);const raw=game.weaponPower('ribbon',game.W.ribbon.coef,g.weapons.ribbon);game.fireWeapon('ribbon');game.updateScheduledEvents(.31);const effects=g.effects.filter(e=>e.kind==='ribbon');assert.equal(effects.length,4);assert.equal(new Set(effects.map(e=>e.angle.toFixed(3))).size,4);assert(1e6-e.hp<=raw*.72*2+.001);
 });
 check('five paper planes unfold into formation before their actual guided flights',()=>{
  const {game,g,enemy}=fixture('book'),e=enemy(6);game.fireWeapon('book');assert.equal(g.shots.length,5);assert(g.shots.every(s=>s.formationDelay>0));const initial=g.shots.map(s=>[s.x,s.y]);game.updateShots(.10,false);assert(g.shots.every((s,i)=>s.x!==initial[i][0]||s.y!==initial[i][1]));assert.equal(e.hp,1e6);for(let i=0;i<25;i++)game.updateShots(.02,false);assert(g.shots.every(s=>s.formationDelay===0));
 });
 check('meteor rain has five cross-shaped impacts with a two-impact direct damage budget',()=>{
  const {game,g,enemy}=fixture('comet'),e=enemy(4,0,true);game.fireWeapon('comet');const warnings=g.effects.filter(e=>e.kind==='cometWarn');assert.equal(warnings.length,5);assert.equal(new Set(warnings.map(e=>e.x.toFixed(3))).size,3);assert.equal(new Set(warnings.map(e=>e.y.toFixed(3))).size,3);assert.equal(e.hp,1e6);const raw=game.weaponPower('comet',game.W.comet.coef,g.weapons.comet);game.updateScheduledEvents(1.1);assert.equal(g.effects.filter(e=>e.kind==='cometImpact').length,5);assert(1e6-e.hp<=raw*1.65+.001);
 });
 check('five frost blades fan out; the first hit shatters while bosses remain freeze-immune',()=>{
  const {game,g,enemy}=fixture('frost'),boss=enemy(3,0,true);game.fireWeapon('frost');assert.equal(g.shots.length,5);const angles=g.shots.map(s=>Math.atan2(s.vy,s.vx));near(Math.max(...angles)-Math.min(...angles),.8);g.shots=[{kind:'frost',weapon:'frost',x:boss.x,y:boss.y,vx:0,vy:0,r:.2,life:1,damage:100,chains:0,hit:new Set(),trail:[],dead:false}];game.updateShots(.001,false);near(boss.hp,999845);assert(!boss.frozenUntil);assert(g.effects.some(e=>e.kind==='frostBurst'));
 });
 check('two satellite vortices add real moving attack pockets without triple damage in overlaps',()=>{
  const {game,g,p,w,enemy}=fixture('vortex'),nodes=game.vortexSatellites(w);assert.equal(nodes.length,2);const e=enemy(nodes[0].x-p.x+nodes[0].r*.9,nodes[0].y-p.y);assert(Math.hypot(e.x-p.x,e.y-p.y)>game.weaponReach('vortex'));game.updateVortex(.001);assert(e.hp<1e6);const hp=e.hp;game.updateVortex(.001);near(e.hp,hp);
 });
 check('seed traps send a six-flower sequential chain with only one chain hit per enemy',()=>{
  const {game,g,p,w,enemy}=fixture('seed'),foe=enemy(1);for(let i=0;i<6;i++)g.zones.push({kind:'flowerTrail',weapon:'seed',x:p.x+i*.1,y:p.y,r:1.06,remain:3,next:999,damage:100});g.traps.push({x:foe.x,y:foe.y,r:1.4,trigger:1,damage:100,life:8,armed:0,dead:false,phase:0});game.updateTraps(.001);assert.equal(g.effects.filter(e=>e.kind==='flowerBurst').length,0);game.updateScheduledEvents(.01);assert.equal(g.effects.filter(e=>e.kind==='flowerBurst').length,1);game.updateScheduledEvents(.6);assert.equal(g.effects.filter(e=>e.kind==='flowerBurst').length,6);near(1e6-foe.hp,165);
 });
 check('three bell pulses grow in radius while sharing the same three-bullet removal limit',()=>{
  const {game,g,p,w,enemy}=fixture('bell');enemy(1,0,true);g.enemyShots=[1,1.5,2,8].map((x,i)=>({id:i,x:p.x+x,y:p.y,r:.1,dead:false}));game.ringBell(p,w,game.W.bell);game.updateScheduledEvents(.25);game.updateScheduledEvents(.25);const waves=g.effects.filter(e=>e.kind==='bellWave');assert.equal(waves.length,3);assert(waves[0].r<waves[1].r&&waves[1].r<waves[2].r);near(waves[2].r,game.weaponReach('bell'));assert.equal(g.enemyShots.filter(b=>b.dead).length,3);
 });
 check('four feathers form front and back wings then all enter their guided return phase',()=>{
  const {game,g,enemy}=fixture('feather');enemy(4);game.fireWeapon('feather');assert.equal(g.shots.length,4);assert.equal(g.shots.filter(s=>s.vx>0).length,2);assert.equal(g.shots.filter(s=>s.vx<0).length,2);const main=g.shots.slice();for(const s of main)s.life=0;game.updateShots(.001,false);assert(main.every(s=>s.returning));
 });
 check('all signature attacks render finite coordinates with reduced motion and keep bounded objects',()=>{
  for(const still of [false,true])for(const id of Object.keys(createHarness().game.W)){const {game,g,enemy,tick,drawCalls,vectorCalls}=fixture(id,2,true,still);for(let i=0;i<12;i++)enemy(1.5+(i%4),((i/4|0)-1)*1.5);game.fireWeapon(id);for(let i=0;i<65;i++){if(id==='orbit')game.updateOrbit(.02);if(id==='vortex')game.updateVortex(.02);tick(.02);}game.drawBattle();assert(drawCalls.every(c=>c.args.every(Number.isFinite)),id);assert(g.shots.length<100&&g.zones.length<60&&g.effects.length<=100,id+' bounded objects');assert(vectorCalls.length<10000,id);}
 });
 check('five simultaneous second awakenings remain bounded through a sustained crowded fight',()=>{
  const {game,g,enemy,tick}=fixture('book'),ids=['book','bubble','bloom','feather','comet'];for(const id of ids)g.weapons[id]={lv:7,up:[0,0,0],evo:null,clock:0,awakened:game.AWAKENING_RECIPES.find(r=>r.weapon===id).id};
  for(let i=0;i<40;i++)enemy(1+(i%8)*.6,((i/8|0)-2)*.8);
  for(let frame=0;frame<600;frame++){for(const id of ids){const w=g.weapons[id];w.clock-=1/30;if(w.clock<=0)w.clock=game.fireWeapon(id)?game.cooldown(id):0;}tick(1/30);assert(g.shots.length<150&&g.zones.length<60&&g.effects.length<=100,'bounded concurrent effects');}
  for(let frame=0;frame<600;frame++)tick(1/30);assert.equal(g.shots.length,0);assert.equal(g.zones.length,0);
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'15 distinct second-stage attack signatures, unlimited nonrecursive star piercing, bounded direct-hit budgets, shared real field geometry and reduced-motion rendering'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
