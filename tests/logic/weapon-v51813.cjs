'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 function setup(id){const h=createHarness(51813),{game}=h;game.begin();const g=game.g,p=g.player;p.x=p.y=80;p.crit=-1;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.weapons={[id]:{lv:7,up:[0,0,0],evo:null,clock:0,awakened:game.AWAKENING_RECIPES.find(r=>r.weapon===id).id}};g.passives={};
  const enemy=(dx,dy=0)=>{const e=game.spawn('armor',{x:p.x+dx,y:p.y+dy});e.hp=e.maxHp=1e6;return e;};return {...h,g,p,enemy};}
 check('all fourteen non-frisbee weapons gain damage, while the benchmark frisbee stays unchanged',()=>{
  const {game}=createHarness();game.begin();const old={star:.70,cannon:1.18,orbit:.32,bubble:1.03,bloom:.32,cloud:1.75,ribbon:1.02,book:.98,comet:1.48,frost:.74,vortex:.24,feather:.76,seed:1.50,bell:.93};
  for(const [id,coef]of Object.entries(old))assert(game.W[id].coef>coef,id);
  assert.equal(game.W.moon.coef,1.08);assert.equal(game.W.moon.cd,1.58);assert.equal(game.W.star.cd,.85);assert.equal(game.W.cannon.cd,1.4);
 });
 check('book chains strike four distinct targets and then stop',()=>{
  const {game,g,enemy}=setup('book');const targets=[2,2.9,3.8,4.7,5.6,6.5].map(x=>enemy(x));game.fireWeapon('book');g.shots=[g.shots[0]];
  for(let i=0;i<400;i++)game.updateShots(.01,false);
  assert.equal(targets.filter(e=>e.hp<1e6).length,4);assert.equal(g.shots.length,0);
 });
 check('frost shatter splashes at most four neighbors without recursive bursts or boss freezing',()=>{
  const {game,g,enemy}=setup('frost'),primary=enemy(1),neighbors=Array.from({length:8},(_,i)=>enemy(1+.1*i,.5));primary.kind='boss';primary.isBoss=true;
  const hit=()=>{g.shots=[{kind:'frost',weapon:'frost',x:primary.x,y:primary.y,vx:0,vy:0,r:.2,life:1,damage:100,chains:0,hit:new Set(),trail:[],dead:false}];game.updateShots(.001,false);};
  hit();hit();hit();assert.equal(primary.hp,999645);assert.equal(neighbors.filter(e=>e.hp<1e6).length,4);assert(neighbors.every(e=>e.hp>=999955));assert(!primary.frozenUntil);
  const before=neighbors.map(e=>e.hp);hit();hit();hit();assert.deepEqual(neighbors.map(e=>e.hp),before);assert.equal(g.effects.filter(e=>e.kind==='frostBurst').length,1);
 });
 check('frost can pierce four enemies, bubble children stay capped at six and cannot split again',()=>{
  {const {game,g,enemy}=setup('frost');enemy(3);game.fireWeapon('frost');assert(g.shots.every(s=>s.chains===3));}
  {const {game,g,p,enemy}=setup('bubble');for(let i=0;i<8;i++)enemy(4+i*.1,1);game.explodeBubble({x:p.x,y:p.y,damage:100,dead:false});assert.equal(g.pendingShots.length,6);assert(g.pendingShots.every(s=>s.small));const child=g.pendingShots[0];g.pendingShots=[];game.explodeBubble(child);assert.equal(g.pendingShots.length,0);}
 });
 check('seed codex damage matches traps before awakening and planted blooms after awakening',()=>{
  for(const second of [false,true]){const {game,g,enemy}=setup('seed');if(!second)delete g.weapons.seed.awakened;enemy(2);game.fireWeapon('seed');const attack=second?g.zones.find(z=>z.kind==='seedBud'):g.traps[0];assert(attack);assert.equal(Number(game.weaponNumbers('seed')[0].v.replaceAll(',','')),Math.round(attack.damage*100)/100);}
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'14 damage buffs, unchanged frisbee, distinct four-target planes, capped nonrecursive frost/bubbles and actual seed tooltip damage'};
};
