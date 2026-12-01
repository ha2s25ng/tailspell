'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 check('stationary players behind compound walls can be reached from either side',()=>{
  const {game}=createHarness(37);game.begin(1);let cases=0;
  for(const prop of game.g.deco.trees.slice(0,4))for(const side of [-1,1])for(const offset of [-.3,0,.3]){
   const p=game.g.player;p.x=prop.x+prop.w*offset;p.y=prop.y-prop.h*.15+side*2;
   if(game.blockedByTerrain(p.x,p.y,p.r))continue;
   const e={id:1,x:p.x,y:prop.y-prop.h*.15-side*3,r:.4,speed:2.5,slowUntil:0,slowAmount:0};
   if(game.blockedByTerrain(e.x,e.y,e.r))continue;
   cases++;let nearest=Infinity;
   for(let i=0;i<2400;i++){
    const x=e.x,y=e.y;game.g.worldClock=i/60;game.chase(e,1/60);
    assert(Math.hypot(e.x-x,e.y-y)<=2.5/60+1e-8,'pursuit must not teleport');
    assert(game.NEMO_PURSUIT.clear(game.g.map.landmarks,x,y,e.x,e.y,e.r),'route crosses a wall');
    nearest=Math.min(nearest,Math.hypot(e.x-p.x,e.y-p.y));if(nearest<.57)break;
   }
   assert(nearest<.57,prop.sceneKind+' leaves a permanent safe pocket');
  }
  assert(cases>=20,'must cover both sides of all four compound structures');
 });
 check('a crowd shares its flow field and new runs do not inherit a stale target clock',()=>{
  const {game}=createHarness();game.begin(1);const g=game.g,wall=g.deco.trees.find(p=>p.sceneKind==='wall');
  g.player.x=wall.x-7;g.player.y=wall.y-wall.h*.21;g.worldClock=500;
  const first={id:1,x:wall.x+7,y:g.player.y,r:.4,speed:2.5,slowUntil:0,slowAmount:0};game.chase(first,1/60);
  const count=game.NEMO_PURSUIT.stats.fields;
  for(let i=0;i<50;i++)game.chase({...first,id:i+2},1/60);
  assert.equal(game.NEMO_PURSUIT.stats.fields,count,'must not calculate one path per monster');
  game.begin(1);game.g.player.x=wall.x+7;game.g.player.y=wall.y-wall.h*.21;game.g.worldClock=0;
  const next={...first,x:wall.x-7,y:game.g.player.y};game.chase(next,1/60);
  assert(game.NEMO_PURSUIT.stats.fields>count,'fresh run must rebuild a changed goal immediately');
 });
 check('larger pursuers take a wide route around the arch instead of jamming in the door',()=>{
  const {game}=createHarness();game.begin(1);const g=game.g,gate=g.deco.trees.find(p=>p.sceneKind==='gate');
  g.player.x=gate.x;g.player.y=gate.y+2;
  for(const radius of [.8,1.2]){
   const e={id:3,x:gate.x,y:gate.y-gate.h-2,r:radius,speed:2.5,slowUntil:0,slowAmount:0};let nearest=99;
   for(let i=0;i<3000;i++){g.worldClock=i/60;const x=e.x,y=e.y;game.chase(e,1/60);assert(Math.hypot(e.x-x,e.y-y)<.043);nearest=Math.min(nearest,Math.hypot(e.x-g.player.x,e.y-g.player.y));if(nearest<radius+.25)break;}
   assert(nearest<radius+.25,'large enemy cannot approach the camper');
  }
 });
 check('walkable wall pockets across the full composition remain reachable',()=>{
  const {game}=createHarness(37);game.begin(1);let cases=0;
  const representatives=game.g.deco.trees.filter((prop,i,all)=>all.findIndex(p=>p.sceneKind===prop.sceneKind)===i);
  for(const prop of representatives)for(const u of [.15,.3,.45,.6,.75,.9])for(const v of [.7,.85,1,1.15]){
   const p=game.g.player;p.x=prop.x+(u-.5)*prop.w;p.y=prop.y+(v-1)*prop.h;if(game.blockedByTerrain(p.x,p.y,p.r))continue;
   for(const side of [-1,1]){
    const e={id:1,x:prop.x+side*(prop.w/2+2),y:p.y,r:.4,speed:2.5,slowUntil:0,slowAmount:0};
    if(game.blockedByTerrain(e.x,e.y,e.r))continue;cases++;let nearest=Infinity;
    for(let i=0;i<2400;i++){game.g.worldClock=i/60;game.chase(e,1/60);nearest=Math.min(nearest,Math.hypot(e.x-p.x,e.y-p.y));if(nearest<.57)break;}
    assert(nearest<.57,prop.sceneKind+' permanent pocket at '+u+','+v+' side '+side);
   }
  }
  assert(cases>=140);
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'stationary-player approaches across every scenery silhouette, swept movement, shared paths, new-run clocks and large arch pursuers'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
