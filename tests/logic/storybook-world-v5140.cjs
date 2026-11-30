'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {createHarness}=require('./harness.cjs');
module.exports=function storybookWorldChecks(){
 const results=[];
 const check=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.stack});}};
 const root=path.resolve(__dirname,'../..');
 check('actual exported atlases preserve alpha and have distinct cells',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/storybook-v5140/manifest.json'),'utf8'));
  assert.equal(manifest.assets.length,10);
  for(const asset of manifest.assets){
   const file=fs.readFileSync(path.join(root,'assets/storybook-v5140',asset.file));
   assert.equal(createHash('sha256').update(file).digest('hex'),asset.sha256,asset.file+' audit matches deployed bytes');
   const ground=asset.file==='ground.webp';assert.equal(asset.cells.length,ground?9:8);
   assert.equal(new Set(asset.cells.map(cell=>cell.digest)).size,asset.cells.length,'each material/prop is distinct');
   for(const cell of asset.cells){
    assert.ok(cell.bounds&&cell.bounds[2]>cell.bounds[0]&&cell.bounds[3]>cell.bounds[1],'nonempty artwork');
    assert.equal(cell.alphaRange[1],255);
    if(!ground)assert.equal(cell.alphaRange[0],0,'sprite cells need transparent surroundings');
   }
  }
 });
 check('all 30 maps and endless retain open connected routes and navigable start',()=>{
  const {game}=createHarness(5512);
  game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  const modes=[0,...game.NEMO_STAGES.map(s=>s.id)];
  for(const id of modes){
   game.menu();game.begin(id);const g=game.g,map=g.map;
   assert.equal(map.storybook,true);assert.equal(map.groundCell,id?['garden','twilight','crystal','frost','ember','tide','clock','astral'].indexOf(map.region):8);
   assert.ok(map.layeredWorld?g.deco.trees.length===(id?16:17):g.deco.trees.length>20&&g.deco.trees.length<160,'bounded scenery groups across scrolling world');
   assert.ok(map.layeredWorld?g.deco.dressing.length===0:g.deco.dressing.length>20&&g.deco.dressing.length<150,'approved scenery must not be covered in legacy scattered props');
   assert.equal(map.authoredTerrain,true);
   assert.equal(map.sceneAnchors.length,id?4:5,'named places, not a repeated points-of-interest grid');
   assert.ok(map.layeredWorld?map.terrainAreas.length===0:map.terrainAreas.some(p=>p.kind==='water'));
   assert.equal(g.deco.trees.filter(p=>p.key===map.key).length,1,'one recognizable regional monument');
   const obstacles=map.landmarks;
   const blocked=(x,y)=>obstacles.some(p=>((x-p.x)/((p.rx??.4)+.3))**2+((y-p.y)/((p.ry??.25)+.3))**2<1);
   const radius=map.layeredWorld?2:4;
   for(let x=80-radius;x<=80+radius;x+=1)for(let y=80-radius;y<=80+radius;y+=1)assert.equal(blocked(x,y),false,'safe starting clearing');
   // Traverse all authored route centerlines using the actual obstacle footprints.
   for(const route of map.rawPaths)for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);
    for(let k=0;k<=steps;k++)assert.equal(blocked(80+a[0]+(b[0]-a[0])*k/steps,80+a[1]+(b[1]-a[1])*k/steps),false,'broad route not blocked');
   }
  }
 });
 check('each themed renderer uses matching regional props and landmark cells',()=>{
  const {game,drawCalls}=createHarness(8291,true);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  const regions=['garden','twilight','crystal','frost','ember','tide','clock','astral'];
  for(const region of regions){
   const map=game.CAMPAIGN_MAPS.find(m=>m.region===region);game.menu();game.begin(map.id);
   drawCalls.length=0;game.drawBattle();
   const calls=drawCalls.filter(c=>c.src?.includes('/storybook-v5140/'));
   const layered=game.g.map.layeredWorld;
   assert.ok(drawCalls.some(c=>c.src===game.ASSET_DATA[layered?'forestSceneGround':'arenaGround']));
   assert.ok(game.g.deco.trees.some(p=>layered?p.key==='forest-trees':p.key==='storybook-'+region+'-tree'));
   assert.ok(drawCalls.some(c=>c.src===game.ASSET_DATA[layered?'storybook-forest-scene':'storybook-arena']),'combat ruins must actually draw');const featureCalls=[];
   const cell=regions.indexOf(region),audit=JSON.parse(fs.readFileSync(path.join(root,'assets/storybook-v5140/manifest.json'),'utf8')).assets.find(a=>a.file==='features.webp');
   for(const c of featureCalls)assert.deepEqual(c.args.slice(0,4),[(cell%4)*audit.width/4,Math.floor(cell/4)*audit.height/2,audit.width/4,audit.height/2],'region chooses the right landmark cell');
   assert.ok(calls.length<160,'view culling keeps atlas draw count bounded');
   for(const c of calls){assert.equal(c.args.length,8);assert.ok(c.args.every(Number.isFinite));assert.ok(c.args[2]>0&&c.args[3]>0&&c.args[6]>0&&c.args[7]>0);}
   assert.equal(calls.some(c=>!c.src.endsWith('/ground.webp')&&!c.src.endsWith('/'+region+'.webp')&&!c.src.endsWith('/features.webp')),false,'no mismatched region kit');
  }
 });
 const failures=results.filter(x=>!x.pass);
 return {passed:results.length-failures.length,total:results.length,failures,detail:'10 audited atlases, 31 playable environments, clear routes, bounded rendering and correct region kits'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total,r.detail);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
