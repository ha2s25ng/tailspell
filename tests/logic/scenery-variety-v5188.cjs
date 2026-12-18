'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 const dir=path.join(__dirname,'../../assets/scenery-v5188'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const kinds=['well','camp','hollow','cottage'],modes=[0,1,6,11,14,17,20,23,26];
 check('32 new compositions preserve audited transparent high-resolution artwork within a bounded budget',()=>{
  assert.equal(manifest.files.length,8);assert.equal(Object.keys(manifest.frames).length,32);
  assert(manifest.files.reduce((n,f)=>n+f.bytes,0)<5000000);assert.equal(new Set(manifest.files.map(f=>f.sha256)).size,8);
  for(const file of manifest.files){assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir,file.file))).digest('hex'),file.sha256);assert(file.dimensions[0]>=1200&&file.dimensions[1]>=1200);assert.equal(file.alphaRange[0],0);}
  for(const [key,frame] of Object.entries(manifest.frames)){
   const file=manifest.files.find(f=>key.startsWith('scenery-'+f.region+'-')),[x,y,w,h]=frame.rect;
   assert(x>=0&&y>=0&&w>250&&h>250&&x+w<=file.dimensions[0]&&y+h<=file.dimensions[1]);assert.equal(frame.aspect,w/h);assert.equal(frame.alphaRange[0],0);assert(frame.bakedShadow);
  }
 });
 check('every mode has eight scenery types without adding density or replacing the starting gate',()=>{
  const {game}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of [0,...game.NEMO_STAGES.map(s=>s.id)]){
   game.begin(id);const g=game.g,props=g.deco.trees;
   assert.equal(props.length,id?16:17);assert.equal(new Set(props.map(p=>p.sceneKind)).size,8);
   for(const kind of kinds)assert(props.some(p=>p.sceneKind===kind));
   assert(props.some(p=>p.primary&&p.sceneKind==='gate'));assert(props.some(p=>p.sceneKind==='wall'&&Math.hypot(p.x-80,p.y-80)<16));
   assert.equal(props.filter(p=>p.sceneKind==='well').length,1);assert(props.find(p=>p.sceneKind==='well').x!==80);
   assert(g.map.landmarks.every(p=>p.sceneKind&&p.rx>0&&p.ry>0));
  }
 });
 check('new scene atlases load once per entered region and are reused across its stages',()=>{
  const {game,imageLoads}=createHarness();game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  const loaded=()=>imageLoads.filter(src=>src.includes('/scenery-v5188/'));
  assert.equal(loaded().length,1);assert(loaded()[0].endsWith('/garden.webp'));
  game.begin(6);assert.equal(loaded().length,2);assert(loaded()[1].endsWith('/twilight.webp'));
  game.begin(7);game.begin(6);assert.equal(loaded().length,2,'same chapter must reuse decoded art');
  game.begin(14);assert.equal(loaded().length,3);assert(loaded()[2].endsWith('/frost.webp'));
 });
 check('all new regional landmarks render real finite frames and keep monsters visible above scenery',()=>{
  const {game,drawCalls}=createHarness(5188,true);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of modes)for(const kind of kinds){
   game.begin(id);const g=game.g,prop=g.deco.trees.find(p=>p.sceneKind===kind),frame=manifest.frames[prop.artKey],atlas=game.ASSET_DATA[frame.sheet];
   g.enemies=[];g.player.x=prop.x+40;g.player.y=prop.y+30;g.camera={x:prop.x,y:prop.y-prop.h*.4};
   const enemy=game.spawn('green',{x:prop.x+prop.w*.03125*prop.flip,y:prop.y-prop.h*.28}),columnX=frame.rect[0]+Math.round(8*frame.rect[2]/16);
   function order(){
    const actor=drawCalls.findIndex(c=>c.src===game.ASSET_DATA.renewalEnemy_green),upright=drawCalls.findIndex(c=>c.src===atlas&&c.args[0]===columnX&&c.args[1]===frame.rect[1]);
    const floors=drawCalls.map((c,i)=>c.src===atlas&&c.args[1]>frame.rect[1]&&c.args[1]+c.args[3]===frame.rect[1]+frame.rect[3]?i:-1).filter(i=>i>=0);
    assert(actor>=0&&upright>=0&&floors.length>0,id+' '+kind+' not rendered');assert(Math.max(...floors)<actor,'ground details obscure enemy');
    assert(drawCalls.length<350);assert(drawCalls.every(c=>c.args.every(Number.isFinite)));
    return{actor,upright};
   }
   drawCalls.length=0;game.drawBattle();let o=order();assert(o.actor>o.upright,'rear actor must remain visible above '+kind);
   enemy.y=prop.y+.4;drawCalls.length=0;game.drawBattle();o=order();assert(o.actor>o.upright,'front actor must sort in front of '+kind);
  }
 });
 check('enemies can chase around each added landmark without getting stuck or jumping',()=>{
  const {game}=createHarness(37);game.saved=game.normalizeSave({...game.saved,stagesCleared:30});
  for(const id of modes)for(const kind of kinds){
   game.begin(id);const g=game.g,prop=g.deco.trees.find(p=>p.sceneKind===kind),y=prop.y-prop.h*.14;
   g.player.x=prop.x-prop.w/2-2;g.player.y=y;g.enemies=[];
   const enemy=game.spawn('green',{x:prop.x+prop.w/2+2,y});enemy.speed=2.5;let nearest=100;
   for(let i=0;i<2000;i++){const x=enemy.x,py=enemy.y;g.worldClock=i/60;game.updateMonster(enemy,1/60);assert(Math.hypot(enemy.x-x,enemy.y-py)<.065,'jump near '+id+' '+kind);nearest=Math.min(nearest,Math.hypot(enemy.x-g.player.x,enemy.y-g.player.y));if(nearest<.8)break;}
   assert(nearest<.8,'pursuer stuck at '+id+' '+kind);
  }
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'32 audited compositions, eight scenery types per field, bounded density, per-region loading and 36 landmark pursuit/depth cases'};
};
if(require.main===module){const r=module.exports();console.log(r.passed+'/'+r.total+' '+r.detail);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
