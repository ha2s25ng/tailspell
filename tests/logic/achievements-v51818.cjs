'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../../assets/achievements-v51818/achievements.js'),V=require('../../assets/achievements-v51818/view.js'),{createHarness}=require('./harness.cjs');
const plain=x=>JSON.parse(JSON.stringify(x));
module.exports=async()=>{
 const results=[],check=async(name,fn)=>{try{await fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 await check('thirty reachable goals in six groups have a finite one-time reward budget and real icons',()=>{
  assert.equal(A.entries.length,30);assert.equal(new Set(A.entries.map(a=>a.id)).size,30);assert.equal(A.groups.length,6);
  for(const g of A.groups){assert.equal(A.entries.filter(a=>a.group===g.id).length,5);assert(fs.existsSync(path.join(__dirname,'../..',g.icon)));}
  assert.equal(A.entries.reduce((n,a)=>n+a.gold,0),15000);assert.equal(A.entries.reduce((n,a)=>n+a.tickets,0),20);
  const full={stagesCleared:30,photosOwned:Array.from({length:100},(_,i)=>'p'+i),costumesOwned:['default','a','b','c','d','e'],stats:{plays:30},drawCount:10,charactersOwned:['nemo','dori'],achievements:{kills:5000,bosses:10,survival:1200,blooms:['star','moon','frost'],awakenings:['star','moon','frost','seed','bell','orbit','bubble','bloom','cloud','book']}};
  assert.equal(A.list(full).filter(a=>a.complete).length,30);
  const claimed=A.claim(full,'all');assert.equal(claimed.gold,15000);assert.equal(claimed.tickets,20);assert.equal(A.claim(claimed.save,'all'),null);
 });
 await check('save normalization drops unknown IDs, duplicates and non-finite progress',()=>{
  const a=A.normalize({claimed:['plays-1','plays-1','unknown'],kills:Infinity,bosses:-1,survival:NaN,blooms:['moon','x','moon'],awakenings:['star','??'],legacyImported:'yes'});
  assert.deepEqual(a.claimed,['plays-1']);assert.equal(a.kills,0);assert.equal(a.bosses,0);assert.equal(a.survival,0);assert.deepEqual(a.blooms,['moon']);assert.deepEqual(a.awakenings,['star']);assert.equal(a.legacyImported,false);
  assert.deepEqual(A.normalize(a),a);
 });
 await check('old claimed rewards receive only the increase, once, even without retained combat totals',()=>{
  const old={gold:2370,capsuleTickets:6,achievements:{version:1,claimed:A.entries.map(e=>e.id),legacyImported:true}};
  const pending=A.list(old);assert.equal(pending.filter(a=>a.adjustment).length,30);
  const r=A.claim(old,'all');assert.equal(r.gold,12630);assert.equal(r.tickets,14);assert.equal(r.save.gold,15000);assert.equal(r.save.capsuleTickets,20);assert.equal(r.save.achievements.claimed.length,30);
  const reloaded={...r.save,achievements:A.normalize(JSON.parse(JSON.stringify(r.save.achievements)))};assert.equal(A.claim(reloaded,'all'),null);
  const view=V.render(pending,A.groups,'ready');assert(view.cards.includes('차액 받기'));assert(view.cards.includes('추가 보상'));
  const one=A.claim(old,'stage-1');assert.equal(one.gold,100);assert.equal(one.tickets,0);assert.equal(A.claim(one.save,'stage-1'),null);assert.equal(A.list(one.save).filter(a=>a.adjustment).length,29);
 });
 await check('retained survival and stage records migrate once without changing existing progress or exposing recipes',()=>{
  const old={gold:321,stagesCleared:10,stageRecords:{1:{clears:2}},recipeDiscoveries:['hidden-recipe'],awakeningDiscoveries:['star-piercing'],photosOwned:['photo'],stats:{plays:10}};
  const save=A.migrate(old,{recipes:[{id:'star-piercing',weapon:'star'}],runs:[{kills:150,survival_seconds:610,loadout:{weapons:[{id:'moon',level:7,stage:1}]}},{kills:9999,survival_seconds:9999,debug_used:true},{loadout:{weapons:{bad:true}}}]});
  assert.equal(save.achievements.kills,150);assert.equal(save.achievements.survival,610);assert.equal(save.achievements.bosses,6);assert.deepEqual(save.achievements.blooms,['star','moon']);assert.deepEqual(save.achievements.awakenings,['star']);
  assert.equal(A.migrate(save,{runs:[{kills:9999,survival_seconds:9999}]}),save);assert.equal(old.achievements,undefined);assert.equal(save.gold,321);assert.equal(save.stagesCleared,10);assert.deepEqual(save.recipeDiscoveries,['hidden-recipe']);
  assert.equal(A.list(save).find(a=>a.id==='stage-10').status,'ready');
 });
 await check('minute, card and final checkpoints add only new kills and never count stage time or debug runs',()=>{
  const base={achievements:A.normalize({legacyImported:true}),stats:{plays:1}},run={time:180,kills:100,bosses:1,blooms:['star'],awakenings:[]};
  const a=A.record(base,run),b=A.record(a.save,run,a.checkpoint);assert.deepEqual(b.save,a.save);
  const c=A.record(b.save,{...run,time:350,kills:140,bosses:2,stage:true,blooms:['star','moon']},b.checkpoint);
  assert.equal(c.save.achievements.kills,140);assert.equal(c.save.achievements.bosses,2);assert.equal(c.save.achievements.survival,180);assert.equal(c.save.achievements.blooms.length,2);
  assert.equal(A.record(c.save,{...run,debugUsed:true}).save,c.save);
  const nextRun=A.record(c.save,{...run,kills:5,bosses:0});assert.equal(nextRun.save.achievements.kills,145);
 });
 await check('claims require completion and preserve unrelated save fields across reloads and wallet caps',()=>{
  const save={gold:20,capsuleTickets:2,stats:{plays:1},photosOwned:['a'],upgrades:{attack:2},achievements:A.normalize({})};
  assert.equal(A.claim(save,'stage-30'),null);assert.equal(A.claim(save,'bogus'),null);
  const r=A.claim(save,'plays-1');assert.equal(r.save.gold,120);assert.equal(r.save.capsuleTickets,2);assert.equal(save.gold,20);assert.deepEqual(r.save.upgrades,{attack:2});
  assert.equal(A.claim({...r.save,achievements:A.normalize(r.save.achievements)},'plays-1'),null);
  const capped=A.claim({...save,gold:99999990},'plays-1');assert.equal(capped.save.gold,99999999);
 });
 await check('actual engine tracks card growth, boss kills, run checkpoints and menu badges',()=>{
  const {game,element}=createHarness(),hidden={};
  for(const id of ['hud','achievements','menu'])element(id).classList.toggle=(name,value)=>{if(name==='hidden')hidden[id]=value;};
  game.begin();const g=game.g;
  g.totalKills=123;g.t=190;g.weapons.star.lv=6;game.setScreen('cards');g.cards=[game.makeGrowth('star')];game.selectCard(0);
  assert.equal(game.saved.achievements.kills,123);assert.equal(game.saved.achievements.survival,190);assert(game.saved.achievements.blooms.includes('star'));
  game.checkpointAchievements();assert.equal(game.saved.achievements.kills,123);
  const boss=game.spawn('boss',{x:g.player.x+5,y:g.player.y},game.DATA.boss);g.boss=boss;game.kill(boss,false);game.checkpointAchievements();assert.equal(game.saved.achievements.bosses,1);
  game.openAchievements('challenge');assert.equal(game.screen,'achievements');assert.equal(hidden.hud,true);assert.equal(hidden.menu,true);assert.equal(hidden.achievements,false);assert.equal(element('achievements-ready').hidden,false);assert(element('achievement-list').innerHTML.includes('첫 개화'));
  game.closeAchievements();assert.equal(game.screen,'menu');assert.equal(hidden.achievements,true);assert.equal(hidden.menu,false);
 });
 await check('actual claims are atomic, repeat clicks are ignored and storage failures leave rewards claimable',async()=>{
  const {game,storage,element}=createHarness();game.saved=game.normalizeSave({version:1,gold:5,stats:{plays:1},achievements:{legacyImported:true}});storage.set(game.DATA.saveKey,JSON.stringify(game.saved));game.openAchievements();
  await Promise.all([game.claimAchievements('plays-1'),game.claimAchievements('plays-1')]);assert.equal(game.saved.gold,105);assert.equal(game.readSave().gold,105);assert.equal(game.saved.achievements.claimed.length,1);
  game.saved.stats.plays=10;storage.set(game.DATA.saveKey,JSON.stringify(game.saved));const before=storage.get(game.DATA.saveKey),original=storage.set;
  storage.set=()=>{throw Error('quota');};await game.claimAchievements('plays-10');assert.equal(game.saved.gold,105);assert(!game.saved.achievements.claimed.includes('plays-10'));assert.equal(storage.get(game.DATA.saveKey),before);assert(element('achievement-status').textContent.includes('다시 받을'));
  storage.set=original;await game.claimAchievements('plays-10');assert.equal(game.saved.gold,305);assert(game.saved.achievements.claimed.includes('plays-10'));
 });
 await check('debug checkpoints do not grant combat progress and normalized exports retain claims',()=>{
  const {game}=createHarness();game.begin();game.g.debugUsed=true;game.g.totalKills=999;game.g.t=999;game.g.achievementBossKills=10;game.g.weapons.star.lv=7;game.checkpointAchievements();assert.equal(game.saved.achievements.kills,0);assert.equal(game.saved.achievements.survival,0);assert.equal(game.saved.achievements.blooms.length,0);
  const restored=game.normalizeSave({...game.saved,achievements:{...game.saved.achievements,claimed:['plays-1'],kills:500}});assert.equal(restored.achievements.kills,500);assert.deepEqual(plain(restored.achievements.claimed),['plays-1']);
 });
 await check('view filters show correct progress, rewards and claimed states without revealing secret combinations',()=>{
  const save={stats:{plays:1},achievements:A.normalize({survival:190})},rows=A.list(save),full=V.render(rows,A.groups),ready=V.render(rows,A.groups,'ready'),magic=V.render(rows,A.groups,'magic');
  assert.equal((full.cards.match(/<article /g)||[]).length,30);assert.equal((magic.cards.match(/<article /g)||[]).length,5);assert.equal(ready.ready,2);assert.equal((ready.cards.match(/<article /g)||[]).length,2);assert(full.cards.includes('3:00 / 3:00'));assert(!full.cards.includes('행운의 리본'));assert(!full.cards.includes('Lv.5'));
  const claimed=A.claim(save,'all'),empty=V.render(A.list(claimed.save),A.groups,'ready');assert.equal(empty.ready,0);assert(empty.cards.includes('모두 챙겼어요'));
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'30 goals, 6 categories, finite rewards, legacy credit, actual combat/card tracking, atomic claims and rollback, save round-trips and isolated debug runs'};
};
if(require.main===module)module.exports().then(r=>{console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;});
