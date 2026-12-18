'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../../assets/equipment-v51821/model.js'),V=require('../../assets/equipment-v51821/view.js'),{createHarness}=require('./harness.cjs');
const plain=x=>JSON.parse(JSON.stringify(x));
function gearSave(keys,more={}){const inventory=Object.fromEntries(keys.map(k=>[k,3])),equipped={};for(const key of keys)equipped[E.item(key).slot]=key;return {version:1,gold:500,equipment:{inventory,equipped},...more};}
function run(keys=[],character='nemo',stage=0){const h=createHarness();h.game.saved=h.game.normalizeSave(gearSave(keys,{charactersOwned:['nemo','dori'],characterEquipped:character,stagesCleared:30}));h.game.begin(stage);h.game.g.player.invuln=0;return h;}
function enemy(game,kind='slime',dx=3){const g=game.g,e=game.spawn(kind,{x:g.player.x+dx,y:g.player.y});e.hp=e.maxHp=100000;e.dead=false;return e;}
module.exports=async()=>{
 const results=[],check=async(name,fn)=>{try{await fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 await check('ten complete art-backed designs, four slots and monotonically stronger grades',()=>{
  assert.equal(E.entries.length,10);assert.deepEqual(E.slots.map(s=>E.entries.filter(e=>e.slot===s.id).length),[3,3,3,1]);
  for(const e of E.entries){const bytes=fs.readFileSync(path.join(__dirname,'../..',e.art));assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');const dimensions=bytes.readUInt32LE(21);assert((dimensions&16383)+1>=1024);assert(dimensions & 0x10000000,'WebP must have alpha');for(const values of Object.values(e.stats)){assert.equal(values.length,4);for(let i=1;i<4;i++)assert(values[i]>=values[i-1]);}}
  assert.equal(E.item('tag:Z'),null);assert.equal(E.item('bad:S'),null);assert.equal(E.item('bone:C:x'),null);
 });
 await check('untrusted saves cannot equip unowned, invalid or wrong-slot gear and normalize idempotently',()=>{
  const n=E.normalize({inventory:{'bone:C':3.8,'star:S':1,'tag:A':Infinity,'bogus:S':5},equipped:{toy:'bone:C',collar:'star:S',harness:'bone:C',tag:'tag:A'},dryCount:999});
  assert.deepEqual(n.inventory,{'bone:C':3,'star:S':1});assert.deepEqual(n.equipped,{toy:'bone:C',collar:'star:S'});assert.equal(n.dryCount,39);assert.deepEqual(E.normalize(n),n);
 });
 await check('equip, swap and remove exactly one per slot without consuming inventory',()=>{
  const save=gearSave(['bone:C','tennis:A','walk:B','tag:S']);let r=E.equip(save,'bone:C');assert.equal(r.equipment.equipped.toy,'bone:C');r=E.equip(r,'tennis:A');assert.equal(r.equipment.equipped.toy,'tennis:A');r=E.equip(r,'tennis:A');assert.equal(r.equipment.equipped.toy,undefined);assert.deepEqual(r.equipment.inventory,save.equipment.inventory);assert.equal(E.equip(r,'duck:S'),null);
 });
 await check('three identical copies merge, upgrade equipped gear and preserve unrelated progress immutably',()=>{
  const save=gearSave(['bone:C'],{stagesCleared:17,photosOwned:['p'],achievements:{kills:55}}),before=JSON.stringify(save),r=E.merge(save,'bone:C');
  assert.equal(r.save.equipment.inventory['bone:C'],undefined);assert.equal(r.save.equipment.inventory['bone:B'],1);assert.equal(r.save.equipment.equipped.toy,'bone:B');assert.equal(r.save.gold,500);assert.equal(r.save.stagesCleared,17);assert.deepEqual(r.save.photosOwned,['p']);assert.equal(JSON.stringify(save),before);assert.equal(E.merge(r.save,'bone:B'),null);assert.equal(E.merge(gearSave(['tag:S']),'tag:S'),null);
 });
 await check('conditional grade boundaries, duplicate stacks and the fortieth A-or-better gear guarantee',()=>{
  for(const [r,grade] of [[0,'C'],[.8499,'C'],[.85,'B'],[.9699,'B'],[.97,'A'],[.9989,'A'],[.999,'S'],[.9999,'S']])assert.equal(E.grant({},()=>r).reward.item.grade,grade);
  let save={};for(let i=0;i<39;i++)save=E.grant(save,()=>0).save;assert.equal(save.equipment.dryCount,39);assert.equal(save.equipment.inventory['bone:C'],39);const r=E.grant(save,()=>0);assert.equal(r.reward.item.grade,'A');assert(r.reward.guaranteed);assert.equal(r.save.equipment.dryCount,0);assert.equal(r.save.equipment.draws,40);
 });
 await check('collection capsules stay separate from equipment boxes and preserve unique finite rewards',()=>{
  const {game}=createHarness(),d=game.NEMO_DRAW,photos=[{id:'p',rank:'R'}],costumes=[{id:'c',drawWeight:1}],recipes=[{id:'r'}],save={gold:10000};const rates=d.rates(save,photos,costumes,recipes);assert.equal(rates.equipment,0);assert.equal(rates.photo,.85);assert.equal(rates.recipe,.1);assert.equal(rates.costume,.05);
  for(const [r,type] of [[.01,'costume'],[.1,'recipe'],[.3,'photo'],[.9,'photo']])assert.equal(d.purchase(save,photos,costumes,()=>r,1,recipes).reward.type,type);
  const full={...save,photosOwned:['p'],costumesOwned:['c'],recipeDiscoveries:['r']};assert.equal(d.remainingCount(full,photos,costumes,recipes),0);const box=game.TAILSPELL_EQUIPMENT_BOX.purchaseMany(full,[],[],10,()=>0);assert.equal(box.cost,9000);assert.equal(box.save.gold,1000);assert(box.rewards.every(r=>r.type==='equipment'));assert.equal(box.save.equipment.draws,10);
 });
 await check('actual normalization and reload retain equipment and all old progress',()=>{
  const {game,storage}=run(['bone:A','walk:B','star:S','tag:C']);game.saved.photosOwned=[game.DRAW_PHOTOS[0].id];game.saved.achievements.kills=123;game.saved.upgrades.attack=4;storage.set(game.DATA.saveKey,JSON.stringify(game.saved));const r=game.readSave();assert.deepEqual(plain(r.equipment),plain(game.saved.equipment));assert.equal(r.achievements.kills,123);assert.equal(r.upgrades.attack,4);assert.equal(r.stagesCleared,30);assert.equal(r.photosOwned.length,1);
 });
 await check('actual equip/merge commits atomically and storage failure restores inventory and slot',async()=>{
  const {game,storage,element}=createHarness();game.saved=game.normalizeSave(gearSave(['bone:C']));storage.set(game.DATA.saveKey,JSON.stringify(game.saved));game.setScreen('menu');game.openEquipment('merge');
  const dialog=element('gear-protection');
  let close,decision='cancel';
  dialog.addEventListener=(event,cb)=>{assert.equal(event,'close');close=cb;};
  dialog.showModal=()=>{dialog.returnValue=decision;close();};
  await game.changeEquipment('merge','bone:C');
  assert(element('protected-items').textContent.includes('장착 중'));
  assert(!game.readSave().equipment.inventory['bone:B']);decision='merge';await game.changeEquipment('merge','bone:C');game.finishGearForge();assert.equal(game.readSave().equipment.inventory['bone:B'],1);assert.equal(game.saved.equipment.equipped.toy,'bone:B');await game.changeEquipment('merge','bone:C');assert.equal(game.saved.equipment.merges,1);
  const before=JSON.stringify(game.saved);storage.set=()=>{throw Error('quota');};await game.changeEquipment('equip','bone:B');assert.equal(JSON.stringify(game.saved),before);assert(element('gear-status').textContent.includes('維持')||element('gear-status').textContent.includes('유지'));
 });
 await check('four slots snapshot HP, attack speed, crit, XP and range for both heroes and both modes',()=>{
  for(const character of ['nemo','dori'])for(const stage of [0,1]){const base=run([],character,stage),h=run(['bone:S','walk:A','star:S','tag:S'],character,stage),b=base.game,a=h.game;
   assert.equal(a.g.player.maxHp,b.g.player.maxHp+72);assert.equal(a.g.player.crit,b.g.player.crit+.128);assert(a.weaponPower(character==='dori'?'cannon':'star',1,a.g.weapons[character==='dori'?'cannon':'star'])>b.weaponPower(character==='dori'?'cannon':'star',1,b.g.weapons[character==='dori'?'cannon':'star']));assert(a.clockMult()>b.clockMult());assert(a.radiusMult()>b.radiusMult());assert.equal(a.gearValue('xp'),.32);a.saved.equipment.equipped={};assert.equal(a.gearValue('xp'),.32,'loadout applies at next run');
  }
 });
 await check('damage reduction applies to melee and bullets, immunity and fatal save are real',()=>{
  const {game}=run(['walk:S']);const p=game.g.player;game.damagePlayer(20,'melee');assert.equal(p.hp,p.maxHp-16.8);p.invuln=0;p.hp=5;game.damagePlayer(100,'fatal');assert.equal(p.hp,1);assert.equal(p.invuln,2);assert(game.g.lastStandUsed);p.invuln=0;game.damagePlayer(100,'fatal');assert(game.g.done);
  const b=run(['bell:A']).game;const hp=b.g.player.hp;b.damagePlayer(100,'bullet',true);assert(Math.abs(b.g.player.hp-(hp-88.30))<.001);
  const r=run(['ribbon:S']).game;r.damagePlayer(1,'hit');assert.equal(r.g.player.invuln,r.DATA.player.invuln+.4);
 });
 await check('periodic shield expires and overheal shield is capped and absorbs damage',()=>{
  const b=run(['bell:S']).game;b.g.worldClock=20;b.updateEquipment();assert.equal(b.g.gearShield,b.g.player.maxHp*.15);const hp=b.g.player.hp;b.damagePlayer(10,'hit');assert.equal(b.g.player.hp,hp);b.g.worldClock=31;b.updateEquipment();assert.equal(b.g.gearShield,0);
  const r=run(['ribbon:S']).game;r.healPlayer(1000);assert.equal(r.g.gearShield,r.g.player.maxHp*.15);r.healPlayer(2);assert.equal(r.g.gearShield,r.g.player.maxHp*.15);assert.equal(r.healingMultiplier(),1.96);
 });
 await check('S extra hits and critical splashes have cooldowns, target limits and no recursion',()=>{
  const game=run(['tennis:S','fang:S']).game,g=game.g,target=enemy(game);const nearby=Array.from({length:8},(_,i)=>enemy(game,'slime',3.05+i*.02));
  game.deal(target,100,'star',{critForced:true});assert.equal(nearby.filter(e=>e.hp<e.maxHp).length,5);const sum=nearby.reduce((s,e)=>s+e.maxHp-e.hp,0);assert(Math.abs(sum-632.5)<.001);game.deal(target,100,'star',{critForced:true});assert.equal(nearby.reduce((s,e)=>s+e.maxHp-e.hp,0),sum);
  const bossGame=run(['duck:S']).game,b=enemy(bossGame);b.isBoss=true;bossGame.deal(b,100,'star',{critAllowed:false});assert(Math.abs(b.maxHp-b.hp-234)<.001);bossGame.deal(b,100,'star',{critAllowed:false});assert(Math.abs(b.maxHp-b.hp-390)<.001);
 });
 await check('S finisher increases only low-health normal targets',()=>{
  const game=run(['leaf:S']).game,e=enemy(game);e.hp=30000;const d=game.deal(e,100,'star',{critAllowed:false});assert.equal(d,120);e.isBoss=true;const boss=game.deal(e,100,'star',{critAllowed:false});assert.equal(boss,116);
 });
 await check('S echo repeats actual Nemo and Dori starters at half damage without recursively triggering gear',()=>{
  for(const character of ['nemo','dori']){const game=run(['bone:S','star:S'],character).game,g=game.g,id=character==='dori'?'cannon':'star';enemy(game);g.shots=[];assert(game.fireWeapon(id));const damage=g.shots[0].damage;g.shots=[];g.worldClock=8;game.updateEquipment();assert(g.shots.length);assert(g.shots.every(s=>s.gearProc&&s.damage===damage*.5));const count=g.shots.length;game.updateEquipment();assert.equal(g.shots.length,count);}
 });
 await check('S bone grants bounded timed offense instead of automatic experience collection',()=>{
  const game=run(['bone:S']).game,g=game.g,w=g.weapons.star,power=game.weaponPower('star',1,w),speed=game.clockMult('star',w);g.worldClock=12;game.updateEquipment();assert(game.gearSurging());assert(Math.abs(game.weaponPower('star',1,w)/power-1.2)<1e-8);assert(Math.abs(game.clockMult('star',w)/speed-1.15)<1e-8);g.worldClock=16;assert(!game.gearSurging());assert.equal(game.weaponPower('star',1,w),power);
 });
 await check('view shows stack counts, filters, selected details, grade colors and honest merge requirements',()=>{
  const save=gearSave(['bone:C','walk:A','tag:S']),hero={art:'hero.webp',name:'니모'};let html=V.render(E,save,{tab:'inventory',slot:'all',grade:'all'},hero);assert.equal((html.match(/data-gear-select=/g)||[]).length,9);assert(!html.includes('보유 3개'));html=V.render(E,save,{tab:'inventory',slot:'toy',grade:'all'},hero);assert.equal((html.match(/data-gear-select=/g)||[]).length,3);html=V.render(E,save,{tab:'merge',slot:'all',grade:'C',selected:'bone:C'},hero);assert(html.includes('B등급으로 합성'));assert.equal((html.match(/class="gear-icon /g)||[]).length>=3,true);assert(V.render(E,save,{tab:'loadout'},hero).includes('S · 발바닥 인식표'));assert(V.render(E,{}, {tab:'inventory',slot:'all',grade:'all'},hero).includes('아직 장비가 없어요'));
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'catalog/art, safe saves, four slots, exact merges, capsule buckets/pity, atomic transactions, both heroes/modes, real bounded S effects and inventory views'};
};
if(require.main===module)module.exports().then(r=>{console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;});
