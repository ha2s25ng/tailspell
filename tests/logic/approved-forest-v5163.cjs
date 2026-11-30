'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 check('approved art is split into a ground plate and four transparent depth layers',()=>{
  const dir=path.join(__dirname,'../../assets/forest-v5163'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  assert.equal(m.files.length,2);assert.equal(Object.keys(m.frames).length,4);assert(m.files.reduce((n,f)=>n+f.bytes,0)<1000000);
  for(const f of m.files)assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir,f.file))).digest('hex'),f.sha256);
  const atlas=m.files.find(f=>f.file==='compositions.webp');
  for(const f of Object.values(m.frames)){const [x,y,w,h]=f.rect;assert(x>=0&&y>=0&&x+w<=atlas.dimensions[0]&&y+h<=atlas.dimensions[1]);assert.equal(f.aspect,w/h);assert.equal(f.bakedShadow,true);}
 });
 check('forest stages and survival draw approved layers with real actors and original floor aspect',()=>{
  const {game,drawCalls}=createHarness(8,true);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,1,2,3,4,5]){
   game.begin(id);const g=game.g;assert.equal(g.map.layeredWorld,true);assert.equal(g.map.artDirection,'approved-v5162');assert(g.deco.trees.every(p=>p.solid===false));
   assert(g.map.landmarks.length>60);assert(g.map.landmarks.every(p=>p.sceneKind&&p.rx>0&&p.ry>0));
   drawCalls.length=0;game.drawBattle();const floor=drawCalls.filter(c=>c.src===game.ASSET_DATA.forestSceneGround);assert(floor.length>0);
   for(const c of floor){assert.deepEqual(c.args.slice(0,4),[0,0,1672,941]);assert(Math.abs(c.args[6]/c.args[7]-1672/941)<.001);}
   assert(drawCalls.some(c=>c.src===game.ASSET_DATA['storybook-forest-scene']));
   assert(!drawCalls.some(c=>c.src===game.ASSET_DATA.arenaPaving||c.src===game.ASSET_DATA['storybook-arena']));
  }
  game.begin(6);assert.equal(game.g.map.layeredWorld,undefined,'other biomes keep their distinct environment');
 });
 check('the player walks through the gate opening while physical columns remain solid',()=>{
  const {game}=createHarness();game.begin(1);const g=game.g,gate=g.deco.trees.find(p=>p.primary),p=g.player;
  const column=g.map.landmarks.find(p=>p.sceneKind==='gate');assert(game.blockedByTree(column.x,column.y,p.r));
  p.x=gate.x;p.y=gate.y-gate.h*.55;p.moveX=p.moveY=0;
  assert(!game.blockedByTree(p.x,p.y,p.r),'opening approach is not blocked by the art bounding box');
  const frames=Math.ceil(((gate.h*.55+1)/p.speed+.4)*60);game.keys.add('KeyS');
  for(let i=0;i<frames;i++)game.updateMovement(1/60);game.keys.clear();
  assert(p.y>gate.y+.4,'gate threshold contains an invisible collision');
 });
 check('an enemy travels around the complete connected wall without stopping or jumping',()=>{
  const {game}=createHarness(37);game.begin(1);const g=game.g,wall=g.deco.trees.find(p=>p.key==='forest-wall');
  const y=wall.y-wall.h*.21;g.player.x=wall.x-wall.w/2-2;g.player.y=y;g.enemies=[];
  const e=game.spawn('green',{x:wall.x+wall.w/2+2,y});e.speed=2.5;let nearest=100;
  for(let i=0;i<2400;i++){const x=e.x,py=e.y;g.worldClock=i/60;game.updateMonster(e,1/60);assert(Math.hypot(e.x-x,e.y-py)<.065);nearest=Math.min(nearest,Math.hypot(e.x-g.player.x,e.y-g.player.y));if(nearest<.8)break;}
  assert(nearest<.8,'enemy stuck between connected footprint sections');
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'approved floor and four depth layers, 6 modes, source aspect, passable gate and joined-wall detours'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
