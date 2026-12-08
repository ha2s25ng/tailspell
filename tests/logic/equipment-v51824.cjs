'use strict';
const assert=require('node:assert/strict'),E=require('../../assets/equipment-v51821/model.js'),B=require('../../assets/equipment-v51821/box.js'),V=require('../../assets/equipment-v51821/view.js'),{createHarness}=require('./harness.cjs');
const plain=x=>JSON.parse(JSON.stringify(x)),near=(a,b)=>assert(Math.abs(a-b)<.001,`${a} != ${b}`);
function state(rows,gold=50000){let save={version:1,gold};for(const row of rows){const x=typeof row==='string'?{key:row}:row;save=E.add(save,x.key,x).save;}return save;}
function ready(save){const h=createHarness(51824);h.game.saved=h.game.normalizeSave(save);h.storage.set(h.game.DATA.saveKey,JSON.stringify(h.game.saved));h.game.setScreen('menu');return h;}
function battle(rows,character='nemo',stage=0){const save=state(rows);save.charactersOwned=['nemo','dori'];save.characterEquipped=character;save.stagesCleared=30;for(const e of E.instances(save))Object.assign(save,E.equip(save,e.uid));const h=ready(save);h.game.begin(stage);return h;}
function enemy(game,dx=3){const e=game.spawn('green',{x:game.g.player.x+dx,y:game.g.player.y});e.hp=e.maxHp=100000;return e;}
module.exports=async()=>{
 const checks=[],check=async(name,fn)=>{try{await fn();checks.push({name});}catch(e){checks.push({name,error:e.stack});}};
 await check('legacy stacks migrate into stable individual IDs with no duplicate grants',()=>{
  const legacy={inventory:{'tag:S':3,'bone:C':2},equipped:{tag:'tag:S'},dryCount:87,draws:10},n=E.normalize(legacy);assert.equal(n.items.length,5);assert.equal(new Set(n.items.map(e=>e.uid)).size,5);assert.equal(n.version,2);assert.equal(n.dryCount,39);assert.equal(n.draws,10);assert.equal(n.items.find(e=>e.uid===n.equippedInstances.tag).key,'tag:S');assert.deepEqual(E.normalize(n),n);
  const tampered=E.normalize({...n,inventory:{'tag:S':999}});assert.equal(tampered.items.length,5);assert.equal(tampered.inventory['tag:S'],3);
 });
 await check('only the exact selected copy is equipped and new IDs are not recycled after merges',()=>{
  let save=state(['tag:C','tag:C','tag:C']);const third=E.instances(save)[2];save=E.equip(save,third.uid);assert.equal(E.instances(save).filter(e=>e.equipped).length,1);assert(E.get(save,third.uid).equipped);const merged=E.merge(save,third.uid);assert.equal(merged.save.equipment.equippedInstances.tag,third.uid);const added=E.add(merged.save,'tag:C');assert.equal(added.item.uid,'eq4');
 });
 await check('enhancement spends one unenhanced matching copy plus exact gold and changes only the target',()=>{
  let save=state(['tag:S','tag:S','tag:A']);const [target,material]=E.instances(save).filter(e=>e.grade==='S'),before=JSON.stringify(save),q=E.enhanceQuote(save,target.uid);assert.equal(q.cost,400);const r=E.enhance(save,target.uid,()=>0);assert.equal(r.item.enhance,1);assert.equal(r.item.affixes[0],'power');assert.equal(r.save.gold,49600);assert.equal(r.save.equipment.items.length,2);assert(!E.get(r.save,material.uid));assert(E.instances(r.save).find(e=>e.grade==='A'));assert.equal(JSON.stringify(save),before);near(E.numbers(r.item).xp,.3328);
  assert.equal(E.enhance({...save,gold:399},target.uid),null);assert.equal(E.enhance(state(['tag:S','bone:S']),'tag:S'),null);
 });
 await check('five upgrades consume five copies, retain distinct saved effects and stop at +5',()=>{
  let save=state(Array(6).fill('bone:C')),target=E.instances(save)[0],spent=0;for(let i=0;i<5;i++){const q=E.enhanceQuote(save,target.uid),r=E.enhance(save,target.uid,()=>0);spent+=q.cost;assert(r);save=r.save;target=r.item;}
  assert.equal(target.enhance,5);assert.equal(target.affixes.length,5);assert.equal(new Set(target.affixes).size,5);assert.equal(save.gold,50000-spent);assert.equal(E.instances(save).length,1);assert.equal(E.enhance(save,target.uid),null);assert.equal(E.enhanceQuote(save,target.uid),null);assert.deepEqual(plain(E.get({equipment:E.normalize(JSON.parse(JSON.stringify(save.equipment)))},target.uid).affixes),plain(target.affixes));
 });
 await check('enhanced or equipped spares cannot be silently consumed as enhancement materials',()=>{
  const save=state([{key:'tag:S',enhance:1,affixes:['power']},{key:'tag:S',enhance:2,affixes:['echo','edge']}]);assert.equal(E.enhance(save,E.instances(save)[0].uid),null);
  let two=state(['tag:S','tag:S']);const [a,b]=E.instances(two);two=E.equip(two,b.uid);assert.equal(E.enhanceQuote(two,a.uid).material,undefined);
 });
 await check('grade merge never refunds gold and resets levels so S needs S materials',()=>{
  let save=state(Array(8).fill('star:A')),uid=E.instances(save)[0].uid;save=E.equip(save,uid);let spent=0;for(let i=0;i<5;i++){const r=E.enhance(save,uid,()=>0);spent+=r.cost;save=r.save;}assert.equal(E.get(save,uid).enhance,5);const r=E.merge(save,uid);assert.equal(r.item.grade,'S');assert.equal(r.item.enhance,0);assert.equal(r.item.affixes.length,0);assert.equal(r.refund,0);assert.equal(r.save.gold,50000-spent);assert.equal(r.save.equipment.equippedInstances.collar,uid);assert.equal(r.save.equipment.items.length,1);assert.equal(E.enhance(r.save,uid),null);
 });
 await check('individual inventory is paginated and never presents copies as a stack',()=>{
  const save={equipment:{inventory:{'tag:C':70}}},hero={art:'hero.webp',name:'니모'};const one=V.render(E,save,{tab:'inventory',slot:'all',grade:'all',page:0},hero),last=V.render(E,save,{tab:'inventory',slot:'all',grade:'all',page:2},hero);assert.equal((one.match(/data-gear-select=/g)||[]).length,30);assert.equal((last.match(/data-gear-select=/g)||[]).length,10);assert.equal(new Set([...one.matchAll(/data-gear-select="([^"]+)"/g)].map(m=>m[1])).size,30);assert(!one.includes('보유 70개'));assert(one.includes('1 / 3'));
 });
 await check('forge transactions are atomic, block repeated operations and retain results after reload',async()=>{
  const h=ready(state(['tag:S','tag:S','tag:S'])),{game,storage,element}=h;game.openEquipment('enhance');const uid=E.instances(game.saved)[0].uid;await Promise.all([game.changeEquipment('enhance',uid),game.changeEquipment('enhance',uid)]);assert.equal(E.get(game.saved,uid).enhance,1);assert.equal(game.saved.gold,49600);assert.equal(E.instances(game.saved).length,2);assert(element('gear-forge-content').innerHTML.includes('새로운 추가 효과'));assert.equal(E.get(game.readSave(),uid).enhance,1);game.finishGearForge();const before=JSON.stringify(game.saved);storage.set=()=>{throw Error('quota');};await game.changeEquipment('enhance',uid);assert.equal(JSON.stringify(game.saved),before);assert(element('gear-status').textContent.includes('유지'));
 });
 await check('all random options have real bounded stats or implemented procs and no untrusted names survive',()=>{
  assert.equal(E.affixes.length,18);assert.equal(E.affixes.filter(a=>a.proc).length,6);const n=E.normalize({version:2,items:[{uid:'eq1',key:'bone:S',enhance:99,affixes:['echo','<script>','echo','power']}],equippedInstances:{toy:'eq1'}});assert.equal(n.items[0].enhance,5);assert.deepEqual(n.items[0].affixes,['echo','power']);const totals=E.totals({equipment:n});assert.equal(totals.procs.echo,1);near(totals.attack,.212);
 });
 await check('rare grades use 85/12/2.9/0.1 odds and a 40-item A-or-better guarantee',()=>{
  assert.deepEqual(E.weights,[85,12,2.9,.1]);const old=E.normalize({inventory:{'tag:C':1},dryCount:99});assert.equal(old.dryCount,39);assert.equal(E.grant({equipment:old},()=>0).reward.item.grade,'A');assert.equal(E.grant({equipment:{dryCount:39}},()=>.9999).reward.item.grade,'S');
  let seed=51824,counts={C:0,B:0,A:0,S:0};for(let i=0;i<50000;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const r=E.grant({},()=>seed/4294967296);counts[r.reward.item.grade]++;}assert(counts.C>42000&&counts.C<43000);assert(counts.S>20&&counts.S<90);assert(counts.A>counts.S*10&&counts.B>counts.A*3);
 });
 await check('A or S drops restart the forty-item guarantee and reloading preserves progress',()=>{
  assert.equal(E.pity,40);let save={};for(let i=0;i<17;i++)save=E.grant(save,()=>0).save;
  save=E.grant(save,()=>.98).save;assert.equal(save.equipment.dryCount,0);
  for(let i=0;i<39;i++)save=E.grant(save,()=>0).save;
  save=JSON.parse(JSON.stringify(save));assert.equal(E.normalize(save.equipment).dryCount,39);assert.deepEqual(E.drawWeights(save),[0,0,99.9,.1]);
  const guaranteed=E.grant(save,()=>0);assert.equal(guaranteed.reward.item.grade,'A');assert.equal(guaranteed.save.equipment.dryCount,0);
  const next=E.grant(guaranteed.save,()=>0);assert.equal(next.reward.item.grade,'C');assert.equal(next.save.equipment.dryCount,1);
  const rare=E.grant(next.save,()=>.9999);assert.equal(rare.reward.item.grade,'S');assert.equal(rare.save.equipment.dryCount,0);assert.deepEqual(E.drawWeights(rare.save),E.weights);
 });
 await check('ten-item boxes apply the guarantee at its exact position then restart within the same receipt',()=>{
  const save={gold:20000,equipment:{dryCount:35}},before=JSON.stringify(save),r=B.purchaseMany(save,[],[],10,()=>0);
  assert.equal(r.rewards.map(x=>x.item.grade).join(''),'CCCCACCCCC');assert.equal(r.rewards.filter(x=>x.guaranteed).length,1);assert.equal(r.save.equipment.dryCount,5);assert.equal(r.save.gold,11000);assert.equal(JSON.stringify(save),before);
 });
 await check('invalid or failed purchases and test grants cannot advance or reset the guarantee',()=>{
  const save={gold:999,equipment:{dryCount:12}},before=JSON.stringify(save);assert.equal(B.purchaseMany(save,[],[],1,()=>0),null);assert.equal(JSON.stringify(save),before);
  const added=E.add(save,'tag:A');assert.equal(added.save.equipment.dryCount,12);assert.equal(added.save.equipment.draws,0);
 });
 await check('permanent growth keeps old prices, has strictly increasing extension costs and mode-neutral attack',()=>{
  const h=ready({version:1,gold:100000,stagesCleared:30,upgrades:{attack:20,hp:30}}),{game}=h;assert.equal(game.DATA.economy.upgrades.attack[2],50);assert.equal(game.DATA.economy.upgrades.hp[2],50);assert.equal(game.DATA.economy.upgrades.reroll[2],1);assert.deepEqual(Array.from(game.DATA.economy.costs.attack.slice(0,10)),[110,170,250,350,490,660,870,1120,1430,1800]);for(const [key,rows] of Object.entries(game.DATA.economy.costs)){assert.equal(rows.length,game.DATA.economy.upgrades[key][2]);for(let i=1;i<rows.length;i++)assert(rows[i]>rows[i-1]);}game.begin();const attack=game.g.player.attack;game.begin(1);assert.equal(game.g.player.attack,attack);assert.equal(attack,140);assert.equal(game.saved.upgrades.hp,30);
 });
 await check('high permanent purchases charge exact gold, enforce maxima and roll back storage failure',async()=>{
  const {game,storage}=ready({version:1,gold:50000,upgrades:{attack:10}});game.setScreen('school');await game.buySchool('attack');assert.equal(game.saved.upgrades.attack,11);assert.equal(game.saved.gold,47890);const before=JSON.stringify(game.saved);storage.set=()=>{throw Error('quota');};await game.buySchool('attack');assert.equal(JSON.stringify(game.saved),before);
 });
 await check('burst, heal, boss strike and push affixes trigger once per cooldown without recursive hits',()=>{
  const game=battle([{key:'bone:C',enhance:1,affixes:['burst']},{key:'walk:C',enhance:1,affixes:['leech']},{key:'star:C',enhance:1,affixes:['mark']},{key:'tag:C',enhance:1,affixes:['push']}]).game,g=game.g,target=enemy(game),others=Array.from({length:5},(_,i)=>enemy(game,3.05+i*.02));g.player.hp=10;game.deal(target,100,'star',{critAllowed:false});assert.equal(others.filter(e=>e.hp<e.maxHp).length,3);near(others.reduce((s,e)=>s+e.maxHp-e.hp,0),60);near(g.player.hp,10+g.player.maxHp*.01);assert.equal(g.gearTimers.affixPush,6);game.deal(target,100,'star',{critAllowed:false});near(others.reduce((s,e)=>s+e.maxHp-e.hp,0),60);target.isBoss=true;const before=target.hp;game.deal(target,100,'star',{critAllowed:false});near(before-target.hp,130);
 });
 await check('echo and shield affixes work for both starters and timers do not bypass pause',()=>{
  for(const character of ['nemo','dori']){const game=battle([{key:'bone:C',enhance:2,affixes:['echo','barrier']}],character).game,g=game.g;enemy(game);g.shots=[];g.worldClock=12;game.updateEquipment();assert(g.shots.length);assert(g.shots.every(s=>s.gearProc));const shots=g.shots.length;game.updateEquipment();assert.equal(g.shots.length,shots);g.worldClock=24;game.updateEquipment();near(g.gearShield,g.player.maxHp*.05);game.pause();const clock=g.worldClock;game.update(.1);assert.equal(g.worldClock,clock);}
 });

 await check('equipment boxes use separate prices and cannot consume collection tickets',async()=>{
  const {game}=ready({version:1,gold:9000,capsuleTickets:12});game.openLuckyDraw('equipment');await game.buyLuckyDraw(10);assert.equal(game.saved.gold,0);assert.equal(game.saved.capsuleTickets,12);assert.equal(game.saved.equipment.draws,10);assert.equal(game.saved.equipment.items.length,10);assert.equal(game.saved.photosOwned.length,0);assert.equal(game.saved.drawCount,10);
 });
 await check('insufficient box gold and failed storage consume no gold, tickets or equipment',async()=>{
  for(const fail of [false,true]){const {game,storage}=ready({version:1,gold:fail?1000:999,capsuleTickets:100});game.openLuckyDraw('equipment');if(fail)storage.set=()=>{throw Error('quota');};const before=JSON.stringify(game.saved);await game.buyLuckyDraw(1);assert.equal(JSON.stringify(game.saved),before);}
 });
 await check('collection rolls have no equipment and completed finite collections stop cleanly',()=>{
  const {game}=ready({version:1,gold:10000}),d=game.NEMO_DRAW;assert.equal(d.rates(game.saved,game.DRAW_PHOTOS,game.drawCostumes(),game.AWAKENING_RECIPES).equipment,0);const full={...game.saved,photosOwned:game.DRAW_PHOTOS.map(p=>p.id),costumesOwned:['default',...game.drawCostumes().map(c=>c.id)],recipeDiscoveries:game.AWAKENING_RECIPES.map(r=>r.id)};assert.equal(d.purchaseMany(full,game.DRAW_PHOTOS,game.drawCostumes(),10,Math.random,1,game.AWAKENING_RECIPES),null);
 });

 await check('enhancement success boundaries are exact at every target rank',()=>{
  assert.deepEqual(E.successRates,[100,70,50,30,20]);
  for(let level=0;level<5;level++){
   const save=state([{key:'tag:C',enhance:level,affixes:['power','haste','focus','edge'].slice(0,level)},'tag:C']),uid=E.instances(save).find(e=>e.enhance===level).uid,rate=E.successRates[level]/100;
   assert(E.enhance(save,uid,()=>Math.max(0,rate-.000001)).success);
   if(rate<1){const r=E.enhance(save,uid,p=>p==='success'?rate:.99);assert.equal(r.success,false);assert.equal(r.item.enhance,level);}
  }
 });
 await check('failed enhancement consumes gold and material while early ranks remain unchanged',()=>{
  const save=state([{key:'tag:S',enhance:1,affixes:['power']},'tag:S']),target=E.instances(save).find(e=>e.enhance===1),q=E.enhanceQuote(save,target.uid),r=E.enhance(save,target.uid,()=>.99);
  assert(!r.success);assert.equal(r.outcome,'failure');assert.equal(r.item.enhance,1);assert.deepEqual(r.item.affixes,['power']);assert.equal(r.save.gold,save.gold-q.cost);assert.equal(E.instances(r.save).length,1);assert.equal(r.save.equipment.enhancementAttempts,1);
 });
 await check('downgrade locks history and recovery restores the same effect without rerolling',()=>{
  let save=state([{key:'tag:S',enhance:3,affixes:['power','haste','echo']},'tag:S','tag:S']),target=E.instances(save).find(e=>e.enhance===3);save=E.equip(save,target.uid);
  const down=E.enhance(save,target.uid,p=>p==='success'?.99:.2);assert.equal(down.outcome,'downgrade');assert.equal(down.item.enhance,2);assert.deepEqual(down.item.affixes,['power','haste','echo']);assert.equal(E.totals(down.save).procs.echo,undefined);
  const reload={...down.save,equipment:E.normalize(JSON.parse(JSON.stringify(down.save.equipment)))},up=E.enhance(reload,target.uid,()=>0);assert(up.success&&up.reactivated);assert.equal(up.affix.id,'echo');assert.equal(up.item.enhance,3);assert.equal(E.totals(up.save).procs.echo,1);assert.equal(up.item.affixes.length,3);
 });
 await check('success and failure views disclose risks and distinguish dormant effects and lost levels',()=>{
  const save=state([{key:'tag:C',enhance:3,affixes:['power','haste','echo']},'tag:C']),uid=E.instances(save).find(e=>e.enhance===3).uid,preview=V.render(E,save,{tab:'enhance',slot:'all',grade:'all',selected:uid},{art:'hero.webp',name:'니모'});
  assert(preview.includes('성공 확률 30%'));assert(preview.includes('파괴 10% · 하락 30% · 유지 60%'));assert(preview.includes('실패해도 재료·골드는 소모'));const r=E.enhance(save,uid,p=>p==='success'?.99:.2),body=V.render(E,r.save,{tab:'inventory',slot:'all',grade:'all',selected:uid},{art:'hero.webp',name:'니모'});assert(body.includes('data-locked="true"'));assert(body.includes('+3에서 활성화'));assert(V.forge(E,r,'enhance').includes('강화 단계 하락'));
 });
 await check('all probability ranks follow their rates in deterministic sampled attempts',()=>{
  let seed=51825;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  for(let level=1;level<5;level++){const save=state([{key:'tag:C',enhance:level,affixes:['power','haste','focus','edge'].slice(0,level)},'tag:C']),uid=E.instances(save).find(e=>e.enhance===level).uid;let count=0;for(let i=0;i<4000;i++)if(E.enhance(save,uid,random).success)count++;assert(Math.abs(count/40-E.successRates[level])<3);}
 });

 await check('failure outcomes use disjoint conditional 10 percent destruction, 30 downgrade, 60 retention',()=>{
  for(const [roll,outcome] of [[0,'destroyed'],[.099999,'destroyed'],[.1,'downgrade'],[.39999,'downgrade'],[.4,'failure'],[.99999,'failure']]){
   let save=state([{key:'tag:S',enhance:2,affixes:['power','echo']},'tag:S','walk:B']),target=E.instances(save).find(e=>e.key==='tag:S'&&e.enhance===2);save=E.equip(save,target.uid);const cost=E.enhanceQuote(save,target.uid).cost,r=E.enhance(save,target.uid,p=>p==='success'?.999999:roll);
   assert.equal(r.outcome,outcome);assert.equal(r.save.gold,save.gold-cost);assert(E.instances(r.save).some(e=>e.key==='walk:B'));
   if(outcome==='destroyed'){assert.equal(r.item,null);assert.equal(E.instances(r.save).length,1);assert.equal(r.save.equipment.equippedInstances.tag,undefined);}
   else{assert.equal(r.item.enhance,outcome==='downgrade'?1:2);assert.deepEqual(r.item.affixes,['power','echo']);assert.equal(E.instances(r.save).length,2);}
  }
 });
 await check('downgrade to zero preserves inactive options but the copy cannot be used as a pristine material',()=>{
  let save=state([{key:'tag:C',enhance:1,affixes:['echo']},'tag:C','tag:C']),uid=E.instances(save).find(e=>e.enhance===1).uid;const down=E.enhance(save,uid,p=>p==='success'?.99:.2);assert.equal(down.item.enhance,0);assert.deepEqual(down.item.affixes,['echo']);const newTarget=E.instances(down.save).find(e=>e.uid!==uid).uid;assert.equal(E.enhanceQuote(down.save,newTarget).material,undefined);const restored=E.enhance(down.save,uid,()=>0);assert(restored.success&&restored.reactivated);assert.equal(restored.affix.id,'echo');
 });
 await check('destruction commits atomically, clears the equipped slot and is rolled back on failed storage',async()=>{
  let save=state([{key:'tag:S',enhance:1,affixes:['echo']},'tag:S']);const uid=E.instances(save).find(e=>e.enhance===1).uid;save=E.equip(save,uid);const {game,storage,element}=ready(save);game.setEnhanceRandom(p=>p==='success'?.99:.05);game.openEquipment('enhance');const oldSet=storage.set,before=JSON.stringify(game.saved);storage.set=()=>{throw Error('quota');};await game.changeEquipment('enhance',uid);assert.equal(JSON.stringify(game.saved),before);assert(E.get(game.saved,uid));storage.set=oldSet;await game.changeEquipment('enhance',uid);assert.equal(E.get(game.saved,uid),null);assert.equal(game.saved.equipment.equippedInstances.tag,undefined);assert(element('gear-forge-content').innerHTML.includes('장비 파괴'));assert.equal(game.readSave().equipment.items.length,0);game.finishGearForge();
 });
 await check('conditional failure sampling follows the requested 10/30/60 split',()=>{
  const save=state([{key:'tag:C',enhance:1,affixes:['power']},'tag:C']),uid=E.instances(save).find(e=>e.enhance===1).uid;let seed=51826,counts={destroyed:0,downgrade:0,failure:0};for(let i=0;i<10000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const r=E.enhance(save,uid,p=>p==='success'?.99999:seed/4294967296);counts[r.outcome]++;}assert(Math.abs(counts.destroyed-1000)<130);assert(Math.abs(counts.downgrade-3000)<180);assert(Math.abs(counts.failure-6000)<200);
 });
 const failures=checks.filter(c=>c.error);return {passed:checks.length-failures.length,total:checks.length,failures,detail:'stable per-copy migration, +5 exact duplicate/gold costs, persistent random effects, no-refund grade merges and probabilistic downgrades, animated transaction locks, 50000 rare rolls, long permanent growth and six real proc mechanics'};
};
if(require.main===module)module.exports().then(r=>{console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;});
