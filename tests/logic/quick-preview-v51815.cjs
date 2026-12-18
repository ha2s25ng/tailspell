'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),{createHarness}=require('./harness.cjs');
const root=path.resolve(__dirname,'../..');
function testPage(name){const source=fs.readFileSync(path.join(__dirname,'harness.cjs'),'utf8').replace('if (code.includes(ENGINE_MARKER))', `for (const [from,to] of require('./'+${JSON.stringify(name.replace('.html',''))}+'-fixture.json')) code=code.replaceAll('\\r\\n','\\n').replace(from,()=>to); if (code.includes(ENGINE_MARKER))`).replace('  weaponStage,','  testControls:globalThis.NEMO_TEST_CONTROLS, weaponStage,');const filename=path.join(__dirname,'quick-preview-harness.cjs'),loader=new Module(filename,module);loader.filename=filename;loader.paths=Module._nodeModulePaths(__dirname);loader._compile(source,filename);return loader.exports.createHarness(51815,true);}
module.exports=()=>{
 const checks=[],check=(name,fn)=>{try{fn();checks.push({name});}catch(e){checks.push({name,error:e.stack});}};
 check('both isolated pages expose every weapon and all boss choices without production hooks',()=>{
  for(const page of ['test.html','test-1000.html']){const {game,storage}=testPage(page),c=game.testControls.catalog();assert.equal(c.weapons.length,15);assert.equal(c.stages.length,30);assert.equal(c.bosses.length,12);assert.equal(c.outcomes.length,6);assert([...storage.keys()].every(k=>!k.startsWith('nemo_strange_adventure_FULL_v1')));}
  const live=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(!live.includes('NEMO_TEST_CONTROLS'));assert(!live.includes('testBossPreview'));
 });
 check('equipment controls grant isolated stacks and support real merge and equipped combat',()=>{
  for(const page of ['test.html','test-1000.html']){const {game}=testPage(page),tools=game.testControls;
   for(const grade of ['C','B','A','S']){game.menu();assert(tools.equipment(grade).ok);assert.equal(game.screen,'equipment');for(const e of game.TAILSPELL_EQUIPMENT.entries)assert.equal(game.saved.equipment.inventory[e.id+':'+grade],6);}
   game.closeEquipment();assert.equal(game.screen,'menu');assert(game.saved.equipment.inventory['tag:S']===6);
  }
 });
 check('all fifteen weapons have one-click real bloom and awakening cards and playable skills',()=>{
  const {game,element}=testPage('test.html'),tools=game.testControls;
  for(const {id} of tools.catalog().weapons)for(const mode of ['bloom-card','awake-card','bloom-skill','awake-skill']){
   assert(tools.weaponPreview(id,mode).ok,id+' '+mode);const w=game.g.weapons[id];assert(w);assert.equal(game.activeCharacter().id,id==='cannon'?'dori':'nemo');
   if(mode.endsWith('card')){assert.equal(game.screen,'cards');assert.equal(game.g.cards.length,1);assert.equal(game.g.cards[0].type,mode==='bloom-card'?'growth':'awakening');assert(element('cards-title').textContent.includes('미리보기'));game.selectCard(0);assert.equal(game.screen,'playing');}
   assert.equal(game.weaponStage(w),mode.startsWith('bloom')?1:2);assert.equal(w.lv,7);assert(game.g.player.invuln>100);game.fireWeapon(id);game.update(1/60);
  }
 });
 check('all 30 stages times three bosses and twelve survival encounters support three actual pattern phases',()=>{
  const {game}=testPage('test.html'),tools=game.testControls,cleared=game.saved.stagesCleared;
  for(const mode of ['survival','campaign'])for(let index=0;index<(mode==='survival'?12:30);index++)for(let wave=0;wave<(mode==='survival'?1:3);wave++)for(let phase=0;phase<3;phase++){
   const result=tools.bossPreview({mode,index,wave,phase,weapon:'star',build:'awake',invincible:true});assert(result.ok,JSON.stringify({mode,index,wave,phase,result}));const g=game.g,b=g.boss;
   assert(b);assert.equal(game.bossPhase(b),phase);assert.equal(g.stage?.id||0,mode==='campaign'?index+1:0);assert.equal(game.saved.stagesCleared,cleared);assert.equal(g.enemies.length,1);assert(game.weaponStage(g.weapons.star)===2);
   assert(Number.isFinite(b.maxHp)&&b.maxHp>0);assert(Math.hypot(b.x-g.player.x,b.y-g.player.y)<=6.51);assert(g.bossRestUntil>g.t+1000);game.update(1/60);assert.equal(game.screen,'playing');
  }
 });
 check('next-boss navigation crosses stage waves and survival rounds with the selected build',()=>{
  const {game}=testPage('test-1000.html'),tools=game.testControls;
  tools.bossPreview({mode:'campaign',index:9,wave:2,phase:1,weapon:'cannon',build:'bloom',invincible:false});let next=tools.nextBoss();assert.equal(next.spec.index,10);assert.equal(next.spec.wave,0);assert.equal(next.spec.weapon,'cannon');assert.equal(game.weaponStage(game.g.weapons.cannon),1);assert(game.g.player.invuln<2);
  tools.bossPreview({index:11,weapon:'moon',build:'awake'});next=tools.nextBoss();assert.equal(next.spec.index,0);assert.equal(next.spec.weapon,'moon');
 });
 check('six real slot rewards have exact disclosed probabilities and matching jackpot symbols',()=>{
  const api=require('../../assets/slot-machine-v51815/model.js');assert.equal(api.outcomes.reduce((s,o)=>s+o.weight,0),100);let start=0;
  for(const o of api.outcomes){assert.equal(api.roll(()=>start/100).id,o.id);assert.equal(api.roll(()=>(start+o.weight-.00001)/100).id,o.id);start+=o.weight;}
  for(const id of ['jackpot','skill','heal','gold']){const o=api.outcomes.find(o=>o.id===id);assert.equal(new Set(o.symbols).size,1);}
  let seed=51815;const counts={};for(let i=0;i<100000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const id=api.roll(()=>seed/4294967296).id;counts[id]=(counts[id]||0)+1;}
  for(const o of api.outcomes)assert(Math.abs(counts[o.id]/1000-o.weight)<.5,o.id);
 });
 check('bone jackpot restores full health, smaller rewards and full-health conversions grant exactly once after confirmation',()=>{
  for(const id of ['heal','snack','gold','pocket'])for(const full of [false,true]){
   const {game}=createHarness(51815,true);game.begin();const g=game.g,p=g.player,o=game.TAILSPELL_SLOT.outcomes.find(o=>o.id===id);p.hp=full?p.maxHp:5;
   game.startSlotMachine();const token=g.slotSpin.token;g.slotSpin.outcome=o;game.spinSlotMachine(token);const result=game.finishSlotMachine(token);assert.equal(p.hp,full?p.maxHp:5);assert.equal(g.gold,0);game.continueSlotMachine(token);assert.equal(game.continueSlotMachine(token),false);
   if(o.heal&&!full){assert.equal(p.hp,id==='heal'?p.maxHp:30);assert.equal(g.gold,0);}else assert.equal(g.gold,o.gold||o.fallbackGold);if(id==='gold')assert.equal(result.gold,100);
  }
 });
 check('quick slot preview prepares recovery tests and supports all six rewards from the menu',()=>{
  const {game}=testPage('test.html'),tools=game.testControls;
  for(const o of tools.catalog().outcomes){game.menu();assert(tools.slotItem(o.id).ok);const g=game.g;assert.equal(game.screen,'slot-reward');assert.equal(g.slotSpin.phase,'waiting');assert.equal(g.slotSpin.outcome.id,o.id);if(g.slotSpin.outcome.heal)assert(g.player.hp<=g.player.maxHp*.3);}
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'15 real card/skill previews, 306 boss phase cases, next navigation, isolated saves, 100000 probability draws and full-heal/gold reward accounting'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
