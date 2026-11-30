'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.join(__dirname,'harness.cjs');
const source=fs.readFileSync(file,'utf8').replace('globalThis.__logicGame = {',`let paintCount=0;const testDraw=draw;draw=function(){paintCount++;return testDraw();};globalThis.__logicGame = {frame,resizePlayfield,sampleRenderPerformance,get paintCount(){return paintCount;},get renderSize(){return [VW,VH,SCREEN_W,SCREEN_H];},`);
const loader=new Module(file,module);loader.filename=file;loader.paths=Module._nodeModulePaths(__dirname);loader._compile(source,file);
const {createHarness}=loader.exports;
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 const naivePoint=(obs,x,y,r)=>obs.find(o=>((x-o.x)/(o.rx+r*.65))**2+((y-o.y)/(o.ry+r*.65))**2<1)??null;
 const naiveClear=(obs,x,y,tx,ty,r)=>{
  for(const o of obs){const rx=o.rx+r*.65,ry=o.ry+r*.65;
   if(Math.max(x,tx)<o.x-rx||Math.min(x,tx)>o.x+rx||Math.max(y,ty)<o.y-ry||Math.min(y,ty)>o.y+ry)continue;
   const ax=(x-o.x)/rx,ay=(y-o.y)/ry,dx=(tx-x)/rx,dy=(ty-y)/ry,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
   if((ax+t*dx)**2+(ay+t*dy)**2<1)return false;
  }return true;
 };
 check('indexed point and swept tests match the original geometry including overlaps and cell edges',()=>{
  const {game}=createHarness();game.begin();const obs=Array.from(game.g.map.landmarks);
  // Include overlapping footprints near exact bin boundaries and negative coordinates.
  obs.push({x:6,y:6,rx:1.3,ry:.7},{x:6.3,y:6,rx:1.3,ry:.7},{x:-6,y:0,rx:.8,ry:1.1});
  let seed=5184;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<6000;i++){
   const o=obs[i%obs.length],r=[.2,.4,.8,1.55][i%4],x=o.x+(rand()-.5)*(o.rx*4+6),y=o.y+(rand()-.5)*(o.ry*4+6),span=i%7===0?60:4,tx=x+(rand()-.5)*span,ty=y+(rand()-.5)*span;
   assert.equal(game.NEMO_PURSUIT.terrainAt(obs,x,y,r),naivePoint(obs,x,y,r),'point '+i);
   assert.equal(game.NEMO_PURSUIT.clear(obs,x,y,tx,ty,r),naiveClear(obs,x,y,tx,ty,r),'sweep '+i);
  }
  assert.equal(game.NEMO_PURSUIT.clear([],0,0,5,5,.4),true);
  assert.equal(game.NEMO_PURSUIT.terrainAt([],0,0,.4),null);
 });
 check('terrain cache follows replaced arrays and footprint insertions/removals',()=>{
  const {game}=createHarness();const obs=Array.from({length:15},(_,i)=>({x:i*12,y:0,rx:1,ry:1}));
  assert.equal(game.NEMO_PURSUIT.terrainAt(obs,6,0,.4),null);
  const added={x:6,y:0,rx:1,ry:1};obs.push(added);assert.equal(game.NEMO_PURSUIT.terrainAt(obs,6,0,.4),added);
  obs.pop();assert.equal(game.NEMO_PURSUIT.terrainAt(obs,6,0,.4),null);
  assert.equal(game.NEMO_PURSUIT.terrainAt([{...added}],6,0,.4)?.x,6);
 });
 check('30–240 Hz displays keep simulation time while painting at most about 60 times per second',()=>{
  for(const hz of [30,60,90,120,144,165,240]){
   const {game}=createHarness();game.begin();game.g.spawnClock=-1e6;
   for(let i=0;i<=hz;i++)game.frame(1000+i*1000/hz);
   assert(game.paintCount>=Math.min(hz,60)-1&&game.paintCount<=Math.min(hz,60)+2,hz+' Hz paint count '+game.paintCount);
   assert(Math.abs(game.g.worldClock-1)<=1/60+1e-8,hz+' Hz simulation time');
  }
 });
 check('paused screens redraw immediately when changed and remain idle otherwise',()=>{
  const {game}=createHarness();game.begin();game.frame(1000);game.pause();const initial=game.paintCount;
  game.frame(1100);assert.equal(game.paintCount,initial+1);game.frame(1200);assert.equal(game.paintCount,initial+1);
 });
 check('desktop raster matches the displayed size and adapts without changing world size or hitboxes',()=>{
  const {game,element}=createHarness();game.begin();const p=game.g.player,reach=game.weaponReach('star'),radius=p.r;
  element('canvas').clientWidth=800;element('canvas').clientHeight=450;game.resizePlayfield();
  assert.equal(game.renderSize[0],800);assert.equal(game.renderSize[1],450);assert.equal(game.renderSize[2],28);
  for(let i=0;i<115;i++)game.sampleRenderPerformance(1000+i*40,40);
  assert(game.renderSize[0]<800&&game.renderSize[0]>=600);assert.equal(game.renderSize[2],28);
  assert.equal(p.r,radius);assert.equal(game.weaponReach('star'),reach);
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'6000 geometry comparisons, cache refresh, 30–240 Hz timing, idle redraws and desktop resolution without combat changes'};
};
if(require.main===module){const result=module.exports();console.log(`${result.passed}/${result.total} performance checks passed`);for(const failure of result.failures)console.error(failure.name+'\n'+failure.error);process.exitCode=result.failures.length?1:0;}
