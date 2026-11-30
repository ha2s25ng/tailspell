'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 check('new combat material and eight trimmed obstacles match deployed bytes',()=>{
  const root=path.join(__dirname,'../../assets/regions-v5150'),manifest=JSON.parse(fs.readFileSync(path.join(root,'arena-art-manifest.json'),'utf8'));
  for(const f of manifest.files)assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,f.file))).digest('hex'),f.sha256);
  const atlas=manifest.files.find(f=>f.file==='arena-props.webp');assert.equal(Object.keys(manifest.frames).length,8);
  for(const frame of Object.values(manifest.frames)){const [x,y,w,h]=frame.rect;assert(w>50&&h>50&&x>=0&&y>=0&&x+w<=atlas.dimensions[0]&&y+h<=atlas.dimensions[1]);assert.equal(frame.aspect,w/h);}
  assert(manifest.files.reduce((n,f)=>n+f.bytes,0)<400000);
 });
 check('every mode uses combat geometry and removes flower-road compositions',()=>{
  const {game,drawCalls}=createHarness(12,true),geometries=new Set();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,...game.NEMO_STAGES.map(s=>s.id)]){
   game.begin(id);const m=game.g.map;assert.equal(m.arenaTerrain,true);assert.equal(m.primaryLandmarkKey,m.layeredWorld?'forest-gate':'arena-arch');
   geometries.add(JSON.stringify(m.places.map(p=>[p.x,p.y])));
   assert(m.dressing.some(p=>p.key===(m.layeredWorld?'forest-wall':'arena-wall')));assert(m.dressing.some(p=>p.key===(m.layeredWorld?'forest-trees':'arena-pillar')));
   assert(!game.g.deco.dressing.some(p=>/flowers|mushrooms|lantern/.test(p.key)));
   assert(m.layeredWorld?m.terrainAreas.length===0:m.terrainAreas.some(p=>p.kind==='paving'));assert(m.terrainAreas.filter(p=>p.kind==='water').every(p=>Math.hypot(p.x,p.y)>70));
   drawCalls.length=0;game.drawBattle();assert(drawCalls.some(c=>c.src===game.ASSET_DATA[m.layeredWorld?'forestSceneGround':'arenaGround']));assert(drawCalls.some(c=>c.src===game.ASSET_DATA[m.layeredWorld?'storybook-forest-scene':'storybook-arena']));
   assert(!drawCalls.some(c=>c.src===game.ASSET_DATA.storybookTrail),'no road texture painted over the arena');
  }
  assert.equal(geometries.size,9,'regional layouts must differ in geography, not just ground color');
 });
 check('spawn connects to all four field edges and all landmark approaches',()=>{
  const {game}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,1,6,11,14,17,20,23,26]){
   game.begin(id);const map=game.g.map,obs=map.landmarks;
   const blocked=(x,y)=>obs.some(p=>((x-p.x)/(p.rx+.26))**2+((y-p.y)/(p.ry+.26))**2<1);
   const seen=new Set([40*80+40]),queue=[[40,40]];
   for(let head=0;head<queue.length;head++){
    const [ix,iy]=queue[head],x=1+ix*2,y=1+iy*2;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const nx=ix+dx,ny=iy+dy,key=ny*80+nx;if(nx<0||ny<0||nx>=80||ny>=80||seen.has(key))continue;
     const xx=1+nx*2,yy=1+ny*2;if(blocked(xx,yy)||blocked((x+xx)/2,(y+yy)/2))continue;seen.add(key);queue.push([nx,ny]);
    }
   }
   assert(seen.size>5600,'most of the world remains connected combat floor');
   const reached=(x,y)=>seen.has(Math.round((y-1)/2)*80+Math.round((x-1)/2));
   for(const [x,y] of [[12,80],[148,80],[80,12],[80,148]])assert(reached(x,y),map.layoutId+' blocked field exit');
   for(const p of map.places)assert([[0,4],[4,0],[-4,0],[0,-4]].some(([dx,dy])=>reached(p.x+80+dx,p.y+80+dy)),p.name+' cannot be approached');
  }
 });
 check('ordinary enemies route around the low wall without teleporting',()=>{
  const {game}=createHarness(37);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});game.begin(6);const g=game.g,wall=g.deco.trees.find(p=>p.key==='arena-wall');
  g.player.x=wall.x-5;g.player.y=wall.y;g.enemies=[];const e=game.spawn('green',{x:wall.x+5,y:wall.y});e.speed=2.5;
  let nearest=10;
  for(let i=0;i<1800;i++){const x=e.x,y=e.y;g.worldClock=i/60;game.updateMonster(e,1/60);assert(Math.hypot(e.x-x,e.y-y)<.065,'enemy jumped near a wall');nearest=Math.min(nearest,Math.hypot(e.x-g.player.x,e.y-g.player.y));if(nearest<.8)break;}
  assert(nearest<.8,'enemy became permanently stuck on the new barrier');
 });
 const failures=results.filter(x=>x.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'3 audited material/obstacle assets, 31 combat layouts, 9 field connectivity floods, actual wall detours and no roads'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
