'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 check('eight chapters have stable shared geography and all nine layouts differ',()=>{
  const {game}=createHarness(),layouts=new Map();
  for(const map of [...game.CAMPAIGN_MAPS,game.SURVIVAL_MAP]){
   const signature=JSON.stringify([map.rawPaths,map.terrainAreas,map.dressing.map(p=>({...p,key:p.key===map.key?'regional-monument':p.key}))]);
   for(const p of map.terrainAreas)assert(/^#[0-9a-f]{6}$/i.test(p.color),'terrain color must be a real color');
   if(layouts.has(map.layoutId))assert.equal(signature,layouts.get(map.layoutId),'same chapter must not shuffle its places');else layouts.set(map.layoutId,signature);
   assert.equal(map.places.length,map.id?4:5);assert.equal(map.dressing.filter(p=>p.key===map.key).length,1);
  }
  assert.equal(layouts.size,9);assert.equal(new Set(layouts.values()).size,9);
 });
 check('actual curved route samples and spawn clearing avoid water and authored solid objects',()=>{
  const {game}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,1,6,11,14,17,20,23,26]){
   game.begin(id);const map=game.g.map;
   const blocked=(x,y)=>map.landmarks.some(p=>((x-p.x)/(p.rx+.27))**2+((y-p.y)/(p.ry+.27))**2<1);
   for(const s of map.sections)for(const t of [0,.5,1])assert.equal(blocked(s.x+s.dx*t,s.y+s.dy*t),false,map.layoutId+' curved trail blocked');
   const radius=map.layeredWorld?2:4;
   for(let x=80-radius;x<=80+radius;x++)for(let y=80-radius;y<=80+radius;y++)assert.equal(blocked(x,y),false);
   // Every authored route joins the network containing the starting point.
   const connected=new Set(['0,0']);let changed=true;
   while(changed){changed=false;for(const route of map.rawPaths)if(route.some(p=>connected.has(p.join(','))))for(const p of route){const key=p.join(',');if(!connected.has(key)){connected.add(key);changed=true;}}}
   for(const route of map.rawPaths)assert(route.every(p=>connected.has(p.join(','))),map.layoutId+' disconnected trail');
  }
 });
 check('known recipe appears below weapon effects without leaking undiscovered combinations',()=>{
  const {game,element}=createHarness();game.begin();
  for(const recipe of game.AWAKENING_RECIPES){
   game.saved.recipeDiscoveries=[];game.saved.awakeningDiscoveries=[];game.g.cards=[{type:'new',id:recipe.weapon,name:game.W[recipe.weapon].name,ico:'',desc:''}];game.renderCards();assert.equal(element('card-options').innerHTML.includes('choice-known-recipe'),!!recipe.starter);
   game.saved.recipeDiscoveries=[recipe.id];game.renderCards();let html=element('card-options').innerHTML;assert(html.includes('choice-known-recipe'));assert(html.includes(game.DATA.passives[recipe.passive][0]));assert(!/Lv\.[57]/.test(html.slice(html.indexOf('choice-known-recipe'),html.indexOf('choice-meta'))));
   assert(html.indexOf('choice-known-recipe')<html.indexOf('choice-meta'));
   game.saved.recipeDiscoveries=[];game.saved.awakeningDiscoveries=[recipe.id];game.renderCards();assert(element('card-options').innerHTML.includes('choice-known-recipe'));
   game.g.cards=[{type:'passive',id:recipe.passive,name:'패시브',ico:'',desc:''}];game.renderCards();assert(!element('card-options').innerHTML.includes('choice-known-recipe'));
  }
 });
 check('region scenery keeps sparse small trees and finite ground marks in every mode',()=>{
  const {game}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,1,6,11,14,17,20,23,26]){
   game.begin(id);const map=game.g.map,trees=game.g.deco.trees.filter(p=>p.key.endsWith('-tree'));
   if(map.layeredWorld){assert.equal(map.groundMarks.length,0);assert.equal(game.g.deco.trees.length,id?16:17);game.drawBattle();continue;}
   assert(trees.length>15&&trees.length<90,'sparse bounded groves');
   assert(trees.every(p=>p.h>=2.8&&p.h<=3.5),'tree sizes match the playable character scale');
   assert(map.groundMarks.length>400&&map.groundMarks.length<3000,'bounded ground-paint budget');
   assert(map.groundMarks.every(p=>[p.x,p.y,p.s,p.a].every(Number.isFinite)));
   assert(map.groundMarks.every(p=>!map.terrainColliders.some(l=>((p.x-l.x)/(l.rx+1.2))**2+((p.y-l.y)/(l.ry+1.2))**2<1)),'grass and stepping stones remain outside water');
   game.drawBattle();
  }
 });
 check('prop shadows reuse alpha masks and trail texture caches stay bounded',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  let allocations=0;const calls=[];
  const context=()=>new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({}),drawImage:(...a)=>calls.push(a)},{get:(o,k)=>k in o?o[k]:()=>{}});
  const sandbox={Map,Math,document:{createElement:()=>{allocations++;return{getContext:context};}}};
  vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../../assets/regions-v5150/terrain.js'),'utf8')+';this.art=NEMO_REGION_ART;',sandbox);
  const ctx=context(),img={complete:true,naturalWidth:512,naturalHeight:512};
  sandbox.art.propShadow(ctx,'tree',img,[0,0,256,256],80,80,3,3,1);
  sandbox.art.propShadow(ctx,'tree',img,[0,0,256,256],90,80,3,3,-1);
  assert.equal(allocations,1,'one reusable silhouette per asset');
  assert.equal(calls.filter(a=>a[0]===img).length,1,'source alpha rasterized once');
  const maps=[{},{},{}],routes=[{width:3,outline:{}}];
  for(const map of maps)sandbox.art.trailTexture(ctx,map,img,routes);
  const count=allocations;sandbox.art.trailTexture(ctx,maps[2],img,routes);assert.equal(allocations,count);
  sandbox.art.trailTexture(ctx,maps[0],img,routes);assert.equal(allocations,count+1,'oldest of three trail surfaces was evicted');
 });
 check('campaign rewards are bounded and tickets stay at chapter endpoints',()=>{
  const {game}=createHarness();const stages=game.NEMO_STAGES;
  assert.equal(stages.reduce((n,s)=>n+s.firstClearTickets,0),8);
  assert(stages.reduce((n,s)=>n+s.reward,0)<15000);
  assert.equal(stages[22].reward,550);assert.equal(stages[29].reward,745);
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'9 authored layouts, shared chapter geography, actual curved paths, hidden/known recipe hints and bounded campaign economy'};
};
