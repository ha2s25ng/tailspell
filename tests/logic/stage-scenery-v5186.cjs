'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 const root=path.resolve(__dirname,'../..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/stage-v5186/manifest.json'),'utf8'));
 check('seven independent regional kits have audited high-resolution frames and a bounded download',()=>{
  assert.equal(manifest.files.length,14);assert.equal(Object.keys(manifest.frames).length,28);
  assert(manifest.files.reduce((n,f)=>n+f.bytes,0)<6500000);
  for(const file of manifest.files){assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,'assets/stage-v5186',file.file))).digest('hex'),file.sha256);assert(file.dimensions[0]>=990);}
  assert.equal(new Set(manifest.files.map(f=>f.sha256)).size,14);
  for(const [key,frame] of Object.entries(manifest.frames)){
   const atlas=manifest.files.find(f=>f.file===key.split('-')[1]+'-scenery.webp'),[x,y,w,h]=frame.rect;
   assert(atlas.transparent&&atlas.dimensions[0]>=1200);assert(x>=0&&y>=0&&w>200&&h>200&&x+w<=atlas.dimensions[0]&&y+h<=atlas.dimensions[1]);assert.equal(frame.aspect,w/h);assert(frame.bakedShadow);
  }
 });
 check('only the entered region loads its new floor and scenery, with no old arena fallback',()=>{
  const {game,imageLoads}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  assert(!imageLoads.some(src=>src.includes('/stage-v5186/')),'regional images must not preload at startup');
  game.begin(6);const regional=imageLoads.filter(src=>src.includes('/stage-v5186/'));
  assert.equal(regional.length,2);assert(regional.every(src=>src.includes('/twilight-')));
  assert(!imageLoads.some(src=>/arena-ground|arena-paving|arena-props/.test(src)),'obsolete arena art must not load for layered regions');
  game.begin(14);assert.equal(imageLoads.filter(src=>src.includes('/stage-v5186/')).length,4);
 });
 check('all 30 stages render their own floor and depth-sorted regional art at correct aspect',()=>{
  const {game,drawCalls}=createHarness(5186,true);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const stage of game.NEMO_STAGES){
   game.begin(stage.id);const m=game.g.map;assert(m.layeredWorld);assert.equal(m.dressing.length,16);
   drawCalls.length=0;game.drawBattle();const floor=drawCalls.filter(c=>c.src===game.ASSET_DATA[m.sceneGroundKey]);assert(floor.length>0);
   assert(drawCalls.some(c=>c.src===game.ASSET_DATA[m.sceneSheetKey]));
   assert(!drawCalls.some(c=>/arena-ground|arena-paving|arena-props/.test(c.src??'')));
   const sheets=drawCalls.filter(c=>c.src?.includes('/stage-v5186/'));assert(sheets.every(c=>c.src.includes('/'+m.region+'-')));
   for(const c of floor)assert(Math.abs(c.args[2]/c.args[3]-c.args[6]/c.args[7])<.001,'ground material must not stretch');
   assert(drawCalls.length<350,'visible scenery draw work must remain bounded');
   assert(drawCalls.every(c=>c.args.every(Number.isFinite)));
  }
 });
 check('every regional doorway is traversable while its upright bases stay solid',()=>{
  const {game}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [6,11,14,17,20,23,26]){
   game.begin(id);const gate=game.g.deco.trees.find(p=>p.primary),p=game.g.player;
   for(const [u,v] of [[.12,.88],[.25,.94],[.38,.94],[.62,.83],[.77,.78]])assert(game.blockedByTree(gate.x+(u-.5)*gate.w*gate.flip,gate.y+(v-1)*gate.h,p.r));
   p.x=gate.x;p.y=gate.y-gate.h*.55;p.moveX=p.moveY=0;assert(!game.blockedByTree(p.x,p.y,p.r));
   game.keys.add('KeyS');const frames=Math.ceil((gate.h*.55+1)/p.speed*60)+30;
   for(let i=0;i<frames;i++)game.updateMovement(1/60);game.keys.clear();assert(p.y>gate.y+.4,'blocked regional doorway '+id);
  }
 });
 check('pursuers pass complete regional walls without getting stuck or jumping',()=>{
  const {game}=createHarness(37);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [6,11,14,17,20,23,26]){
   game.begin(id);const g=game.g,wall=g.deco.trees.find(p=>p.sceneKind==='wall'),y=wall.y-wall.h*.21;
   g.player.x=wall.x-wall.w/2-2;g.player.y=y;g.enemies=[];
   const enemy=game.spawn('green',{x:wall.x+wall.w/2+2,y});enemy.speed=2.5;let nearest=100;
   for(let i=0;i<2400;i++){const x=enemy.x,py=enemy.y;g.worldClock=i/60;game.updateMonster(enemy,1/60);assert(Math.hypot(enemy.x-x,enemy.y-py)<.065,'jump at regional wall '+id);nearest=Math.min(nearest,Math.hypot(enemy.x-g.player.x,enemy.y-g.player.y));if(nearest<.8)break;}
   assert(nearest<.8,'pursuer stuck in regional wall '+id);
  }
 });
 check('regional gate paving stays below enemies while upright barrel columns change occlusion',()=>{
  const {game,drawCalls}=createHarness(22,true);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [6,11,14,17,20,23,26]){
   game.begin(id);const g=game.g,gate=g.deco.trees.find(p=>p.primary),frame=manifest.frames[gate.artKey];
   g.enemies=[];g.camera={x:gate.x,y:gate.y-2};g.player.x=gate.x+20;g.player.y=gate.y+20;
   const enemy=game.spawn('green',{x:gate.x-gate.w*.22*gate.flip,y:gate.y-gate.h*.32}),atlas=game.ASSET_DATA[g.map.sceneSheetKey],barrelX=frame.rect[0]+Math.round(4*frame.rect[2]/16);
   function order(){
    const actor=drawCalls.findIndex(c=>c.src===game.ASSET_DATA.renewalEnemy_green),upright=drawCalls.findIndex(c=>c.src===atlas&&c.args[0]===barrelX&&c.args[1]===frame.rect[1]);
    const floor=drawCalls.map((c,i)=>c.src===atlas&&c.args[1]>frame.rect[1]&&c.args[1]+c.args[3]===frame.rect[1]+frame.rect[3]?i:-1).filter(i=>i>=0);
    assert(actor>=0&&upright>=0&&floor.length>0);assert(Math.max(...floor)<actor,'paving covers enemy '+id);return{actor,upright};
   }
   drawCalls.length=0;game.drawBattle();let o=order();assert(o.actor<o.upright,'rear enemy occlusion '+id);
   enemy.y=gate.y+.35;drawCalls.length=0;game.drawBattle();o=order();assert(o.actor>o.upright,'front enemy occlusion '+id);
  }
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'14 audited assets, 30 layered stages, lazy region loads, 7 traversable gateways, wall pursuit and local depth sorting'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total+' '+r.detail);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
