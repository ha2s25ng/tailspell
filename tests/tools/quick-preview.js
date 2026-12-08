// Injected inside the engine closure of isolated test pages only.
const TEST_GOLD_CAP=99999999;
let testInfiniteGold=false,testPreviousGold=0,testLastBoss=null;
const testOriginalPersist=persist;
persist=function(){if(testInfiniteGold)saved.gold=TEST_GOLD_CAP;return testOriginalPersist();};
function testWalletRefresh(){if(screen==='menu')renderMenu();updateDrawWallet();if(screen==='school')updateSchool();if(screen==='costume-shop')shopRender();}
function testSetInfiniteGold(enabled){
 if(drawBusy)return {ok:false,message:'뽑기가 끝난 뒤 다시 눌러 주세요.'};
 if(enabled&&!testInfiniteGold)testPreviousGold=saved.gold;
 if(!enabled&&testInfiniteGold)saved.gold=testPreviousGold;
 testInfiniteGold=!!enabled;persist();testWalletRefresh();return {ok:true,enabled:testInfiniteGold,message:testInfiniteGold?'골드 무한 ON':'골드 무한 OFF'};
}
function testLevelUp(){
 if(!g||g.done||!['playing','pause'].includes(screen))return {ok:false,message:screen==='cards'?'카드를 먼저 선택해 주세요.':'모험을 시작한 뒤 눌러 주세요.'};
 if(screen==='pause')resume();g.player.xp=Math.max(g.player.xp,getLevelNeed());maybeCards();return {ok:true,message:'레벨업! 카드를 선택해 주세요.'};
}
function testCatalog(){
 const {flower,horn}=DATA.elites,forms={flower,horn,crown:DATA.boss,thorn:LATE_BOSSES[0],moon:LATE_BOSSES[1],owl:LATE_BOSSES[2]};
 return {weapons:Object.entries(W).map(([id,w])=>({id,name:w.name})),stages:STAGES.map(s=>({id:s.id,name:s.name,title:s.title})),
  bosses:Array.from({length:12},(_,index)=>{const def=NEMO_SURVIVAL_BOSSES.definition(index,forms);return {index,name:def.name,at:index===0?flower.at:index===1?horn.at:index===2?480:660+(index-3)*180};}),
  outcomes:TAILSPELL_SLOT.outcomes.map(o=>({id:o.id,name:o.name,weight:o.weight}))};
}
function testBeginWeapon(id='star',level=7,stageId=0){
 if(drawBusy||!W[id])return false;
 saved.charactersOwned=Array.from(new Set([...saved.charactersOwned,'dori']));saved.characterEquipped=id==='cannon'?'dori':'nemo';
 const progress=saved.stagesCleared;saved.stagesCleared=Math.max(progress,stageId);
 try{begin(stageId);}finally{saved.stagesCleared=progress;persist();}
 const w={lv:level,up:[0,0,0],break:false,evo:null,clock:.1};g.weapons={[id]:w};g.passives={};
 g.enemies=[];g.enemyShots=[];g.loot=[];g.spawnClock=-1e6;g.nextForestEvent=1e9;
 g.milestones={first:true,second:true,mastery:true};g.rushFired={sporeRush:true,finalRush:true,trailRush:true,groveRush:true,ridgeRush:true,campaignFrenzy:true};
 return w;
}
function testPartner(id){const recipe=AWAKENING_RECIPES.find(r=>r.weapon===id),before=passiveValue('cloak');g.passives[recipe.passive]=5;const extra=passiveValue('cloak')-before;g.player.maxHp+=extra;g.player.hp=Math.min(g.player.maxHp,g.player.hp+extra);return recipe;}
function testAwakenWeapon(id){const recipe=testPartner(id);return NEMO_AWAKENING.apply(g,AWAKENING_RECIPES,recipe.id);}
function testWeaponPreview(id='star',mode='awake-skill'){
 if(!['bloom-card','awake-card','bloom-skill','awake-skill'].includes(mode)||!W[id])return {ok:false,message:'무기를 선택해 주세요.'};
 const w=testBeginWeapon(id,mode==='bloom-card'?6:7);if(!w)return {ok:false,message:'뽑기가 끝난 뒤 다시 눌러 주세요.'};testLastBoss=null;
 const p=g.player;p.invuln=1e9;g.bossRestUntil=1e9;
 for(let i=0;i<12;i++){const a=i*TAU/12,e=spawn('armor',{x:p.x+Math.cos(a)*4.3,y:p.y+Math.sin(a)*4.3});e.hp=e.maxHp=1e6;e.speed=.55;}
 if(mode==='awake-skill')testAwakenWeapon(id);
 if(mode.endsWith('-card')){
  g.cardReason='awakening';
  if(mode==='bloom-card')g.cards=[makeGrowth(id)];
  else{testPartner(id);g.cards=[NEMO_AWAKENING.next(g,AWAKENING_RECIPES,'ready')];}
  setScreen('cards');renderCards();$('cards-title').textContent=(mode==='bloom-card'?'1차 개화':'2차 각성')+' · 카드 미리보기';$('choice-description').textContent='선택하면 해당 스킬을 바로 사용합니다.';
 }else syncBloomWeapons();
 updateHUD();return {ok:true,message:W[id].name+' · '+(mode.startsWith('bloom')?'개화':'각성')+(mode.endsWith('card')?' 카드':' 스킬 · 무적 미리보기')};
}
function testBossPreview(input={}){
 const mode=input.mode==='campaign'?'campaign':'survival',index=Math.max(0,Math.min(mode==='campaign'?29:11,Math.floor(Number(input.index)||0))),wave=Math.max(0,Math.min(2,Math.floor(Number(input.wave)||0))),phase=Math.max(0,Math.min(2,Math.floor(Number(input.phase)||0)));
 const id=W[input.weapon]?input.weapon:'star',build=['basic','bloom','awake'].includes(input.build)?input.build:'awake';
 const w=testBeginWeapon(id,build==='basic'?4:7,mode==='campaign'?index+1:0);if(!w)return {ok:false,message:'뽑기가 끝난 뒤 다시 눌러 주세요.'};
 if(build==='awake')testAwakenWeapon(id);else syncBloomWeapons();
 const count=mode==='campaign'?wave:index;
 g.t=g.worldClock=mode==='campaign'?stageBossTime(g.stage,wave):testCatalog().bosses[index].at;
 g.bossEncounters=count;g.nextForestEvent=g.t+1e6;g.achievedMinutes=Math.floor(g.t/60);g.lateWave=Math.floor(Math.max(0,g.t-480)/90);
 updateBossEncounter(0);const b=g.boss,p=g.player;if(!b)return {ok:false,message:'보스를 배치할 공간을 찾지 못했어요.'};g.bossRestUntil=1e9;
 const entry=Array.from({length:24},(_,i)=>({x:p.x+Math.cos(i*TAU/24)*6.5,y:p.y+Math.sin(i*TAU/24)*6.5})).find(at=>!blockedByTerrain(at.x,at.y,b.r));
 if(entry){b.x=entry.x;b.y=entry.y;}
 b.hp=b.maxHp*[1,.5,.2][phase];b.spawnedAt=g.t-phase*60;b.hitLast=g.worldClock;b.specialClock=.7;
 if(!input.escorts)g.enemies=[b];p.invuln=input.invincible===false?1.2:1e9;
 testLastBoss={mode,index,wave,phase,weapon:id,build,escorts:!!input.escorts,invincible:input.invincible!==false};
 updateHUD();return {ok:true,message:(mode==='campaign'?'스테이지 '+(index+1)+' · '+(wave+1)+'차':'생존 '+(index+1)+'번째')+' · '+b.bossDef.name+' · '+['시작','중반','최종'][phase]+' 패턴',spec:{...testLastBoss}};
}
function testBossEncounter(index){return testBossPreview({index,build:index?'bloom':'basic',invincible:false,escorts:true});}
function testNextBoss(){
 const next={...(testLastBoss||{mode:'survival',index:-1,wave:0,phase:0,weapon:'star',build:'awake'})};
 if(next.mode==='campaign'){if(next.wave<2)next.wave++;else{next.wave=0;next.index=(next.index+1)%STAGES.length;}}
 else next.index=(next.index+1)%12;
 return testBossPreview(next);
}
function testSlotItem(outcome){
 const forced=outcome?TAILSPELL_SLOT.outcomes.find(o=>o.id===outcome):null;
 if(outcome&&!forced)return {ok:false,message:'슬롯 보상을 선택해 주세요.'};
 if(drawBusy)return {ok:false,message:'뽑기가 끝난 뒤 다시 눌러 주세요.'};
 if(!g||g.done||screen!=='playing')testBeginWeapon('star',4);
 if(forced?.heal)g.player.hp=Math.min(g.player.hp,g.player.maxHp*.3);
 loot(g.player.x,g.player.y,0,'slotMachine',0,45);collect(g.loot.at(-1));if(forced&&g.slotSpin)g.slotSpin.outcome=forced;
 return {ok:true,message:forced?forced.name+' · 보상 테스트':'실제 슬롯 아이템 획득'};
}
let testGearOutcome='random';
gearEnhancementRandom=purpose=>testGearOutcome==='random'?Math.random():testGearOutcome==='success'?0:purpose==='success'?.999999999:purpose==='failure'?({failure:.99,downgrade:.2,destroyed:.05}[testGearOutcome]):0;
function testSetGearOutcome(mode){if(drawBusy||gearBusy)return {ok:false,message:'진행 중인 처리를 먼저 마쳐 주세요.'};testGearOutcome=['random','success','failure','downgrade','destroyed'].includes(mode)?mode:'random';return {ok:true,message:'강화 테스트: '+({random:'실제 확률',success:'성공 고정',failure:'실패·유지 고정 (+1 제외)',downgrade:'단계 하락 고정 (+1 제외)',destroyed:'장비 파괴 고정 (+1 제외)'}[testGearOutcome])};}
async function testChestPreview(grade='S'){
 if(drawBusy||gearBusy||!TAILSPELL_EQUIPMENT.grades.includes(grade))return {ok:false,message:'진행 중인 처리를 먼저 마쳐 주세요.'};
 if(g&&!g.done){g.debugUsed=true;menu();}setScreen('menu');openLuckyDraw('equipment');
 const before=saved,r=TAILSPELL_EQUIPMENT.add(saved,'bone:'+grade);saved=r.save;
 if(!persist()){saved=before;return {ok:false,message:'테스트 장비를 저장하지 못했어요.'};}
 drawPending={type:'equipment',item:r.item,duplicate:false,count:1,refund:0};drawBusy=true;NEMO_CAPSULE.ready();$('test-quick-panel').open=false;await openDrawCapsule();
 return {ok:true,message:grade+'등급 연출 테스트 · 실제 확률과 무관한 강제 지급'};
}
function testEquipmentPreview(grade='C'){
 if(drawBusy||gearBusy)return {ok:false,message:'진행 중인 처리가 끝난 뒤 눌러 주세요.'};
 const E=TAILSPELL_EQUIPMENT;if(!E.grades.includes(grade))return {ok:false,message:'등급을 선택해 주세요.'};
 if(g&&!g.done){g.debugUsed=true;menu();}
 const before=saved;for(const item of E.entries)for(let i=0;i<6;i++)saved=E.add(saved,item.id+':'+grade).save;
if(!persist()){saved=before;return {ok:false,message:'테스트 장비를 저장하지 못했어요.'};}
 setScreen('menu');openEquipment('inventory');gearState={tab:'inventory',slot:'all',grade,selected:'bone:'+grade};renderEquipment();
 return {ok:true,message:grade+'등급 장비 10종을 6개씩 지급했어요.'};
}
globalThis.NEMO_TEST_CONTROLS={chestPreview:testChestPreview,enhancementOutcome:testSetGearOutcome,equipment:testEquipmentPreview,openEquipment:()=>openEquipment('inventory'),setInfiniteGold:testSetInfiniteGold,levelUp:testLevelUp,slotItem:testSlotItem,bossEncounter:testBossEncounter,bossPreview:testBossPreview,nextBoss:testNextBoss,weaponPreview:testWeaponPreview,catalog:testCatalog,get infiniteGold(){return testInfiniteGold;}};
function testShowResult(result){$('test-status').textContent=result.message;$('test-boss-next-quick').disabled=!testLastBoss;if(result.ok){const panel=$('test-quick-panel');if(panel)panel.open=false;if(screen==='playing')document.activeElement?.blur?.();}}
window.addEventListener('nemo-test-infinite-gold',()=>{const result=testSetInfiniteGold(!testInfiniteGold),button=$('test-infinite-gold');button.setAttribute('aria-pressed',String(testInfiniteGold));button.textContent='골드 무한 '+(testInfiniteGold?'ON':'OFF');testShowResult(result);});
window.addEventListener('nemo-test-chest-preview',async event=>testShowResult(await testChestPreview(event.detail)));
window.addEventListener('nemo-test-enhance-outcome',event=>{$('test-status').textContent=testSetGearOutcome(event.detail).message;});
window.addEventListener('nemo-test-equipment',event=>testShowResult(testEquipmentPreview(event.detail)));
window.addEventListener('nemo-test-gear-open',()=>{openEquipment('inventory');testShowResult({ok:true,message:'장비실을 열었어요.'});});
window.addEventListener('nemo-test-level-up',()=>testShowResult(testLevelUp()));
window.addEventListener('nemo-test-slot',event=>testShowResult(testSlotItem(event.detail)));
window.addEventListener('nemo-test-boss',event=>testShowResult(testBossEncounter(event.detail)));
window.addEventListener('nemo-test-weapon',event=>testShowResult(testWeaponPreview(event.detail.id,event.detail.mode)));
window.addEventListener('nemo-test-boss-preview',event=>testShowResult(testBossPreview(event.detail)));
window.addEventListener('nemo-test-next-boss',()=>{const result=testNextBoss();if(result.ok){$('test-boss-mode').value=result.spec.mode;testFillBossOptions();$('test-boss-select').value=String(result.spec.index);$('test-boss-wave').value=String(result.spec.wave);}testShowResult(result);});
function testFillBossOptions(){const catalog=testCatalog(),campaign=$('test-boss-mode').value==='campaign';$('test-boss-select').innerHTML=(campaign?catalog.stages:catalog.bosses).map((r,i)=>'<option value="'+i+'">'+(campaign?'스테이지 '+r.id+' · '+r.name:(i+1)+' · '+r.name+' · '+fmt(r.at))+'</option>').join('');$('test-boss-wave-label').hidden=!campaign;}
window.addEventListener('load',()=>{
 const catalog=testCatalog();$('test-weapon').innerHTML=catalog.weapons.map(w=>'<option value="'+w.id+'">'+w.name+'</option>').join('');
 $('test-slot-outcome').innerHTML='<option value="">실제 확률 추첨</option>'+catalog.outcomes.map(o=>'<option value="'+o.id+'">'+o.name+' · '+o.weight+'%</option>').join('');testFillBossOptions();
 $('test-boss-mode').onchange=testFillBossOptions;
 if(new URLSearchParams(location.search).get('slot')==='1'){$('test-quick-panel').open=false;begin();testSlotItem();}
});
