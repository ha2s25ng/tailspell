function begin(stageId=0){
 raidWarning([]);
 const stage=typeof stageId==='number'&&stageId>0?STAGES[stageId-1]:null;
 if(stageId>0&&(!stage||stageId>saved.stagesCleared+1))return;
 syncAchievementHistory();
 rngState=(Math.random()*0x100000000)>>>0;
 const outfit=activeCostume();
 loadCostumeAtlas(outfit);
 const gear=TAILSPELL_EQUIPMENT.totals(saved),hp=DATA.player.hp+saved.upgrades.hp*5+outfit.hp+gear.hp;
 g={gear,gearTimers:{echo:8,shield:20,splash:0,crit:0,boss:0,surge:12,affixEcho:12,affixShield:24,affixBurst:0,affixHeal:0,affixBoss:0,affixPush:0},gearSurgeUntil:0,gearShield:0,gearShieldUntil:0,lastStandUsed:false,stage,stageBossKills:[],endlessIntroduced:new Set(),map:stage?CAMPAIGN_MAPS[stage.id-1]:SURVIVAL_MAP,t:0,bossTime:0,runCostume:outfit.id,runCharacter:activeCharacter().id,player:{x:WORLD_CENTER,y:WORLD_CENTER,r:.40,hp,maxHp:hp,level:1,xp:0,attack:DATA.player.attack+saved.upgrades.attack*2+outfit.attack,face:1,direction:'down',moving:false,moveX:0,moveY:0,stepDistance:0,gait:0,castTimer:0,castFacing:'down',castAngle:0,invuln:0,crit:DATA.player.crit+saved.upgrades.crit*.01+gear.crit,
  speed:DATA.player.speed*(1+saved.upgrades.speed*.02+gear.speed),pickup:DATA.player.pickup*(1+saved.upgrades.pickup*.10)},
  weapons:{[activeCharacter().starter]:{lv:1,up:[0,0,0],break:false,evo:null,clock:.2}},passives:{},
  enemies:[], shots:[], enemyShots:[], zones:[],traps:[],effects:[],scheduledEvents:[],bellEchoes:[],numbers:[],loot:[], particles:[], n:0,spawnClock:0, spawnCount:0, waveIndex:0,
  boss:null,bossEncounters:0,bossRestUntil:0,nextForestEvent:66,forestEventBag:[],lastForestEvent:null,frenzyStarts:0,frenzyUntil:0,freeCards:0,slotSpin:null,slotRewards:null,nextSlotDrop:0,slotDropCount:0,slotSpins:0,cardReason:'level',cards:[],rareCard:null, cardOffers:[],rerolls:DATA.player.rerolls+saved.upgrades.reroll,
  gold:0, achievedMinutes:0,eliteGold:0,bossGold:0, firstGold:0,done:false,blessings:{},milestones:{},rushUntil:0,rushFired:{}, totalKills:0, totalDamage:0, totalXP:0,earnedXP:0,hitCount:0,hitReasons:{},
  metrics:{weaponDamage:{},weaponKills:{},cardPicks:{},aliveByMinute:[],firstEvolution:null,killsByType:{},skipped:0,invalidSpawns:0,bossSeconds:null},
  lastSample:0,magnetCount:0, healTimer:0, camera:{x:WORLD_CENTER,y:WORLD_CENTER},worldClock:0};
 g.metrics.aliveByMinute=[];g.metrics.bloomAt={};g.metrics.awakeningAt={};g.metrics.hitDamage={};
 g.missionCheckpoint=TAILSPELL_MISSIONS.checkpoint();g.missionResetAt=TAILSPELL_MISSIONS.nextReset();
 // Monster attacks use travelling projectiles and contact, never hidden floor damage.
 loadCampaignMap(g.map);
 if(stage){
  for(const id of Object.keys({...stage.enemies,...stage.openingEnemies})){
   if(CAMPAIGN_CREATURE_ART[id])loadCampaignCreature(id);
  }
  for(let wave=0;wave<3;wave++){
   const def=stageBossDefinition(stage,wave);
   if(CAMPAIGN_CREATURE_ART[def.art])loadCampaignCreature(def.art);
  }
 }
 syncCostumeVisual();
 saved.stats.plays++;persist();
 g.deco=campaignDecor(g.map,stage?.id??0);g.treeDecor=g.deco.trees;g.camera=calcCamera();setScreen('playing');
 const touchControls=touchDisplay.matches;
 if(saved.stats.plays===1){
  $('toast').classList.add('move-coach');
  showToast(touchControls?'전투 화면을 누른 채 끌어 이동하세요. 마법은 자동으로 시전돼요.':'WASD 또는 방향키로 이동하세요. 마법은 자동으로 시전돼요.',4.5);
  setTimeout(()=>$('toast').classList.remove('move-coach'),4500);
 }
 else if(stage){showToast(`스테이지 ${stage.id} · ${stage.name}`,2.6);revealHeading($('toast'));}
 else{toastTimer=0;$('toast').classList.add('hidden');}
 updateHUD();
}
function menu(){if(g&&!g.done){checkpointAchievements();saveCombatReport('exit');}g=null;setScreen('menu');renderMenu();}
function resume(){setScreen(pausedFrom||'playing');}
function pause(){
 if(screen!=='playing'&&screen!=='intro')return;
 pausedFrom=screen;
 renderPausePassives();
 setScreen('pause');
}
function renderPausePassives(){
 const p=g.player;
 $('pause-stats').textContent='Lv.'+p.level+' · 체력 '+Math.ceil(p.hp)+' / '+p.maxHp+' · 기본 공격력 '+p.attack+' · 치명타 '+Math.round((p.crit+passiveValue('lucky'))*100)+'%';
 const rare=RARE_CARDS[g.rareCard];
 $('pause-rare-gear').hidden=!rare;
 $('pause-rare').innerHTML=rare?`<li>${skillIcon(rare.weapon,W[rare.weapon].icon)}<span>${rare.name}</span></li>`:'';
 const passives=ownedPassives();
 $('pause-passive-gear').hidden=!passives.length;
 $('pause-passives').innerHTML=passives.map(([id,rank])=>{
  const [name,icon]=DATA.passives[id];
  return `<li>${skillIcon(id,icon)}<span>${name}</span><small>Lv.${rank}</small></li>`;
 }).join('');
}
function ownedPassives(){
 return Object.entries(g.passives).filter(([id,rank])=>Object.hasOwn(DATA.passives,id)&&rank>0);
}
// XP curve is game data, with linear early levels and accelerated later growth.
function xpNeedForLevel(level){
 const c=DATA.progression.xpToNext,late=Math.max(0,level-c.curveStart);
 const growthSteps=Math.max(0,level-2);
 const earlyGrowth=Math.min(36,Math.ceil(growthSteps*3+growthSteps*growthSteps*.5));
 return Math.ceil(c.base+c.linear*level+c.curve*late*late+earlyGrowth);
}
function getLevelNeed(){return xpNeedForLevel(g.player.level);}
function maxWeaponSlots(){return g?.stage?.weaponSlots??DATA.player.weaponSlots;}
function maxPassiveSlots(){return DATA.player.passiveSlots;}
function pcount(){return Object.values(g.passives).filter(v=>v>0).length;}
function getPassive(k){return g?.passives?.[k]||0;}
const PASSIVE_MAX_LEVEL=5;
// Every passive adds one fifth of its existing maximum at each rank.
const PASSIVE_LEVELS={
 coin:[0,.04,.08,.12,.16,.20],claw:[0,.10,.20,.30,.40,.50],courage:[0,.03,.06,.09,.12,.15],jelly:[0,.10,.20,.30,.40,.50],
 magic:[0,.02,.04,.06,.08,.10],quick:[0,.02,.04,.06,.08,.10],
 lucky:[0,.04,.08,.12,.16,.20],big:[0,.04,.08,.12,.16,.20],
 cloak:[0,12,24,36,48,60],shoes:[0,.06,.12,.18,.24,.30],
 insight:[0,.06,.12,.18,.24,.30],magnet:[0,.40,.80,1.20,1.60,2],
 windstep:[0,.03,.06,.09,.12,.15],leafguard:[0,.06,.12,.18,.24,.30],
 emberheart:[0,.06,.12,.18,.24,.30],honeypouch:[0,.10,.20,.30,.40,.50]
};
function passiveValue(id,rank=getPassive(id)){
 return PASSIVE_LEVELS[id]?.[clamp(Math.floor(rank)||0,0,PASSIVE_MAX_LEVEL)]??0;
}
function scaledPassive(id){return passiveValue(id);}
function passiveOffer(id){
 const rank=Math.min(PASSIVE_MAX_LEVEL,getPassive(id)),next=Math.min(PASSIVE_MAX_LEVEL,rank+1);
 const value=n=>['cloak','jelly'].includes(id)?fmtN(passiveValue(id,n)):fmtN(passiveValue(id,n)*100);
 const labels={coin:'전투 골드',claw:'치명타 피해',courage:'보스 피해',jelly:'피격 후 무적시간',magic:'공격력',quick:'공격 속도',lucky:'치명타 확률',big:'범위 공격 크기',cloak:'최대 체력',shoes:'이동 속도',insight:'경험치 획득량',magnet:'경험치 획득 반경',windstep:'이동 중 공격 속도',leafguard:'적 탄환 피해 감소',emberheart:'체력 절반 이하 공격력',honeypouch:'회복 아이템 회복량'};
 const unit=id==='cloak'?'':id==='jelly'?'초':['lucky','claw'].includes(id)?'%p':'%';
 return labels[id]+' 총 +'+value(rank)+unit+' → +'+value(next)+unit;
}
function passiveEffectMarkup(id){
 const [rawLabel,values]=passiveOffer(id).split(' 총 ');
 const [before,after]=values.split(' → ');
 const condition=id==='emberheart'?'체력 50% 이하':id==='windstep'?'이동 중':'';
 const label=id==='emberheart'?'공격력':id==='windstep'?'공격 속도':id==='honeypouch'?'아이템 회복량':id==='leafguard'?'탄환 피해 감소':rawLabel;
 return '<span class="passive-effect-label">'+label+(condition?'<span class="passive-effect-condition">('+condition+')</span>':'')+'</span>'+
  '<span class="passive-effect-values"><span>'+before+'</span><span aria-hidden="true">→</span><span>'+after+'</span></span>';
}
function radiusMult(){return 1+passiveValue('big')+gearValue('area');}
const DAMAGE_RANK={orbit:1,moon:0,bubble:1,bloom:0,cloud:0,ribbon:0,book:1,comet:1,frost:1,feather:1,vortex:1,seed:1,bell:1};
const SPEED_RANK={moon:1,cloud:1,ribbon:2,book:2,feather:2,bell:2};
const EXTRA_DAMAGE={orbit:[1.10,1.25],moon:[1,1.6],bloom:[1.3,1.20],ribbon:[1.10,1.22],book:[.85,1.4],comet:[.7,1.4],vortex:[1.3,1],feather:[.90,1]};
const SPREAD_DAMAGE={bubble:.8,book:.85,comet:.75,frost:.85,feather:.85};
function rageActive(){return !!g&&g.worldClock<(g.player.rageUntil||0);}
function rageRate(){return rageActive()?RAGE.tempo:1;}
function spellTravelRate(){return rageActive()?RAGE.spell:1;}
function moveCastRate(){return g?.player.moving?1+passiveValue('windstep'):1;}
function masteryBonus(w,branch,additionalRank=0){
 const rank=(w?.mastery?.[branch]??0)+additionalRank;
 return WEAPON_MASTERY[branch].limit*rank/(rank+4);
}
function weaponRankProgress(w){return (clamp(w?.lv||1,1,7)-1)/6;}
function clockMult(id,w=g?.weapons[id]){
 const speed=1+saved.upgrades.tempo*.03+passiveValue('quick')+gearValue('tempo')+.08*(g?.blessings?.breeze||0)+(TAILSPELL_BATTLE_FLOW.rankTempo(w?.lv)-1);
 return speed*(1+masteryBonus(w,'tempo'))*(gearSurging()?1.15:1)*NEMO_AWAKENING_STAGES.castScale(w);
}
function cooldown(id,w=g?.weapons[id]){
 return Math.max(.08,W[id].cd/clockMult(id,w)*(id==='moon'&&w?.evo===1?1.2:1));
}
function starShotCount(w,id='star'){return id==='cannon'?(weaponStage(w)===2?1:w.lv>=4?3:1):weaponStage(w)===2?4:w.lv>=4?3:1;}
function weaponPower(id,coefficient,w){
 const low=!!g&&g.player.hp<=g.player.maxHp*.5;
 const magic=1+passiveValue('magic')+gearValue('attack')+(low?passiveValue('emberheart'):0);
 const brave=1+.12*(g?.blessings?.brave||0);
 const level=clamp(w.lv||1,1,7);
 // Equal stat increments at all six upgrades; Lv.4 retains its separate gimmick.
 const power=TAILSPELL_BATTLE_FLOW.rankPower(id,level);
 return (g?.player.attack??DATA.player.attack)*1.16*coefficient*magic*brave*power*(gearSurging()?1.20:1)*(rageActive()?RAGE.power:1)*(1+masteryBonus(w,'power'))*NEMO_AWAKENING_STAGES.damageScale(id,w);
}
function wpBase(id,coefficient){return weaponPower(id,coefficient,g.weapons[id]);}
function weaponReach(id,w=g?.weapons[id]){
 const d=W[id],rm=radiusMult(),wide=w?.lv>=4?1.12:1;
 switch(id){
  case 'cannon':return (weaponStage(w)===2?1.85:1.30)*rm;
  case 'orbit':return d.range*rm;
  case 'ribbon':case 'vortex':return d.range*wide*rm;
  case 'bell':return d.range*(w.lv>=5?1.12:w.lv>=4?1.06:1)*rm*(weaponStage(w)===2?1.35:1);
  case 'bloom':return 1.85*wide*rm;
  case 'comet':return 1.58*rm;
  case 'bubble':return 1.50*rm;
  case 'seed':return (weaponStage(w)===2?TAILSPELL_SEED_BLOOM.radius:1.40)*rm;
  default:return d.range;
 }
}
function weaponStage(w){return NEMO_AWAKENING_STAGES.stage(w);}
function awakened(id){return weaponStage(g?.weapons[id])>=1;}
function fullyAwakened(id){return weaponStage(g?.weapons[id])===2;}
function weaponStageName(w){return NEMO_AWAKENING_STAGES.names[weaponStage(w)];}
function readyAwakeningAttack(id){const w=g.weapons[id];w.clock=0;if(id==='vortex')w.vortexTick=0;if(id==='book'&&g.bookFamiliar)g.bookFamiliar.wait=0;}
let revealUntil=0;
function revealMagic(id,tier){
 if(!$('app').ownerDocument)return;
 $('magic-reveal')?.remove();
 const banner=document.createElement('div');
 banner.id='magic-reveal';banner.setAttribute('role','status');
 banner.innerHTML=skillIcon(id,W[id].icon)+'<strong>'+W[id].name+' · '+tier+'</strong>';
 $('app').append(banner);
 if(!reducedMotion.matches)revealUntil=performance.now()+260;
 setTimeout(()=>banner.remove(),1100);
}
function syncBloomWeapons(){
 if(!g||g.done)return;
 for(const id of NEMO_AWAKENING_STAGES.syncFirst(g,AWAKENING_RECIPES)){
  (g.metrics.bloomAt??={})[id]=g.t;
  readyAwakeningAttack(id);
  g.effects.push({kind:'stageBloom',spell:id,x:g.player.x,y:g.player.y-.5,r:1.25,life:.85,max:.85});
  revealMagic(id,'1차 개화');playSound('reward');
 }
}
function burstAwakening(id,x,y,r=.6){g.effects.push({kind:'awakeningPuff',spell:id,x,y,r,life:.40,max:.40});}
const SECOND_PROJECTILES=Object.freeze({orbit:6,book:5,bubble:1,comet:5,frost:5,feather:4}),SECOND_SHOT_SCALE=Object.freeze({bubble:1.80,comet:1,frost:1,feather:.78});
function projectileCount(id,w){if(id==='star'||id==='cannon')return starShotCount(w,id);if(weaponStage(w)===2&&Object.hasOwn(SECOND_PROJECTILES,id))return SECOND_PROJECTILES[id];if(id==='book'||id==='orbit')return w.lv>=4?3:2;return w.lv>=4?2:1;}
function multiShotScale(id,w){if(weaponStage(w)===2&&Object.hasOwn(SECOND_SHOT_SCALE,id))return SECOND_SHOT_SCALE[id];return w.lv>=4?({bubble:.80,book:.85,comet:.65,frost:.70,feather:.65}[id]??1):1;}
function vortexSatellites(w){if(weaponStage(w)!==2)return [];const p=g.player,base=weaponReach('vortex',w),a=g.worldClock*1.8;return [0,Math.PI].map(turn=>({x:p.x+Math.cos(a+turn)*base*1.08,y:p.y+Math.sin(a+turn)*base*1.08,r:base*.52}));}
function vortexReach(w){const base=weaponReach('vortex',w),stage=weaponStage(w);return base*(stage?1+(stage===2?.35:.25)*Math.max(0,Math.sin(g.worldClock*TAU/3))**4:1);}
function wpCrit(id){let chance=g.player.crit+passiveValue('lucky');chance+=({star:.10,cannon:.05}[id]||0)*weaponRankProgress(g.weapons[id]);if(id==='cloud')chance+=.10*g.weapons.cloud.up[2];return Math.min(.75,chance);}
function deal(e,raw,id,settings={}){if(!e||e.dead||screen!=='playing')return 0;
 let value=raw,crit=false;
 if(!settings.finalDamage){
 if(e.vulnerableUntil>g.worldClock)value*=1.15;
 if(e.kind==='bramble'&&g.worldClock>=(e.guardUntil||0)){
  value*=.38;e.guardUntil=g.worldClock+3.2;
  g.effects.push({kind:'shellSpark',x:e.x,y:e.y-.29,life:.26,max:.26});
 }
 if(id==='book'&&g.weapons.book.evo===1&&e.kind==='boss')value*=1.2;
 if(id==='bubble'&&g.weapons.bubble.evo===1&&e.kind==='boss')value*=1.5;
 if(e.isBoss)value*=1+masteryBonus(g.weapons[id],'boss');
 crit=settings.critForced===true||(settings.critAllowed!==false)&&rand()<wpCrit(id);
 if(e.isBoss||e.kind==='boss')value*=1+passiveValue('courage')+gearValue('boss');
 if(hasGear('finisher')&&!e.isBoss&&e.kind!=='boss'&&e.hp<=e.maxHp*.30)value*=1.20;
 if(crit)value*=1.5+passiveValue('claw')+gearValue('critDamage');
 }
 value=Math.round(value*100)/100;const actual=Math.min(e.hp,value);
 e.hp-=value;e.flash=.13;e.hitLast=g.worldClock;
 if(visible(e.x,e.y,0))playSound('hit');
 g.metrics.weaponDamage[id]=(g.metrics.weaponDamage[id]||0)+actual;g.totalDamage+=actual;
 if(opts.numbers&&!settings.hideNumber&&g.numbers.length<160)g.numbers.push({x:e.x,y:e.y-.55,text:String(Math.round(value)),crit,emphasis:settings.emphasis==='flower',ttl:.69,color:crit?'#f9b64a':settings.emphasis==='flower'?'#ffe3f0':'#fffefa'});
 const paint=SPELL_EFFECT_PAINT[id];
 if(paint&&g.worldClock>=(e.spellFlashUntil??0)&&g.effects.length<180){
  e.spellFlashUntil=g.worldClock+.18;
  g.effects.push({kind:'spellContact',spell:id,x:e.x,y:e.y-.18,crit,life:.23,max:.23});
 }
 if(opts.particles)burst(e.x,e.y,paint?.[1]??(e.kind==='boss'?'#f9add3':'#fff2a1'),5);
 if(e.hp<=0 && !e.dead){e.dead=true;g.totalKills++;g.metrics.weaponKills[id]=(g.metrics.weaponKills[id]||0)+1;g.metrics.killsByType[e.kind]=(g.metrics.killsByType[e.kind]||0)+1;kill(e);}
 if(!settings.gearProc)equipmentHit(e,actual,id,crit);
 return actual;
}
function forestFrenzied(){
 return !!g&&g.worldClock>=g.frenzyStarts&&g.worldClock<g.frenzyUntil;
}
function enemyPace(){return forestFrenzied()?1.30:1;}
function damagePlayer(value,reason,projectile=false){const p=g.player;if(p.invuln>0||screen!=='playing')return;
 value=Math.round(value*(projectile?(1-passiveValue('leafguard'))*(1-gearValue('bulletGuard')):1)*(1-saved.upgrades.guard*.03)*(1-gearValue('guard'))*(forestFrenzied()?1.20:1)*100)/100;
 const absorbed=Math.min(value,g.gearShieldUntil>g.worldClock?g.gearShield:0);g.gearShield=Math.max(0,g.gearShield-absorbed);value=Math.max(0,Math.round((value-absorbed)*100)/100);
 p.hp=Math.max(0,p.hp-value);p.invuln=DATA.player.invuln+passiveValue('jelly')+gearValue('immunity');
 if(p.hp<=0&&hasGear('lastStand')&&!g.lastStandUsed){g.lastStandUsed=true;p.hp=1;p.invuln=Math.max(2,p.invuln);gearSpark('walk');}
 g.hitCount++;g.hitReasons[reason]=(g.hitReasons[reason]||0)+1;
 const label=combatHitLabel(reason);g.metrics.lastHit={reason:label,at:g.t,damage:value};
 const damage=g.metrics.hitDamage??={};damage[label]=(damage[label]||0)+value;
 playSound('hurt');p.hurtTimer=.24;if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.75,text:'-'+Math.round(value),ttl:.8,color:'#e84779'});if(opts.particles)burst(p.x,p.y,'#ff9fbd',13);if(p.hp<=0)finish(false);}
function slow(e,amount,duration){if(e.isBoss||e.kind==='boss'){amount=Math.min(amount,.2);duration=Math.min(duration,.6);}if(amount>e.slowAmount||e.slowUntil<g.worldClock){e.slowAmount=amount;e.slowUntil=g.worldClock+duration;}else if(e.slowUntil<g.worldClock+duration)e.slowUntil=g.worldClock+duration;}
function burst(x,y,color,n=7){if(!opts.particles)return;for(let i=0;i<n&&g.particles.length<320;i++){let a=rand()*TAU,sp=range(.4,2.8),ttl=range(.20,.70);g.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:ttl,max:ttl,color,r:range(.035,.12)});}}
function statusReady(e){if(!e.isBoss&&e.kind!=='boss'&&(e.frozenUntil||0)>g.worldClock)return 0;const support=e.supportSource&&!e.supportSource.dead&&!e.supportSource.retreat&&(e.supportUntil||0)>g.t?TAILSPELL_BATTLE_FLOW.supportSpeed:1;return enemyPace()*(e.slowUntil>g.worldClock?1-e.slowAmount:1)*support;}
function pushEnemy(e,dx,dy){
 if(e.dead||e.isBoss||(e.attackState?.travel!==undefined&&e.attackState.type.startsWith('campaign-')))return;
 e.pushX=clamp((e.pushX||0)+dx,-1.45,1.45);
 e.pushY=clamp((e.pushY||0)+dy,-1.45,1.45);
 e.pushTime=.17;
}
function applyEnemyPush(e,dt){
 if(!(e.pushTime>0))return;
 const used=Math.min(dt,e.pushTime),portion=used/e.pushTime,dx=e.pushX*portion,dy=e.pushY*portion;
 e.pushTime-=used;e.pushX-=dx;e.pushY-=dy;
 const x=clamp(e.x+dx,e.r,DATA.world-e.r),y=clamp(e.y+dy,e.r,DATA.world-e.r);
 if(!blockedByTerrain(x,y,e.r)){e.x=x;e.y=y;}
}
function knock(e,a,r){
 const force=r*(e.kind==='fat'?.5:1);
 pushEnemy(e,Math.cos(a)*force,Math.sin(a)*force);
}
// Gameplay timers must never be truncated with cosmetic effects.
function schedule(delay,fn,hostile=false){
 if(!g||g.done||typeof fn!=='function')return;
 (g.scheduledEvents??=[]).push({life:Math.max(0,Number(delay)||0),fn,hostile:!!hostile});
}
function updateScheduledEvents(dt){
 if(!g||g.done||screen!=='playing')return;
 const run=g,pending=run.scheduledEvents||[],due=[];
 run.scheduledEvents=[];
 const frozen=timeIsSealed();
 // Snapshot processing keeps callbacks created by callbacks for the next tick.
 for(const event of pending){
  if(!(event.hostile&&frozen))event.life-=dt;
  if(event.life<=1e-9)due.push(event);else run.scheduledEvents.push(event);
 }
 for(let i=0;i<due.length;i++){
  if(g!==run||run.done)break;
  if(screen!=='playing'){
   run.scheduledEvents.push(...due.slice(i));break;
  }
  due[i].fn();
 }
}

let slotMachineView=null,slotMachineSerial=0;
function getSlotMachineView(){
 return slotMachineView??=TAILSPELL_SLOT_VIEW.create({document,motion:TAILSPELL_REELS,reduced:()=>reducedMotion.matches,onSpin:spinSlotMachine,onSettled:finishSlotMachine,onContinue:continueSlotMachine,sound:playSound});
}
function trySlotMachineDrop(e,allow=true){
 if(!TAILSPELL_SLOT_DROPS.roll(g,e,allow,rand))return false;
 let at={x:e.x,y:e.y};
 if(blockedByTerrain(at.x,at.y,.44))at={x:g.player.x,y:g.player.y};
 loot(at.x,at.y,0,'slotMachine',0,TAILSPELL_SLOT_DROPS.rules.life);return true;
}
function startSlotMachine(){
 if(!g||g.done||screen!=='playing'||g.slotSpin||g.slotRewards?.remaining)return false;
 const token=++slotMachineSerial;
 g.slotSpin={token,outcome:null,phase:'waiting',applied:false};
 setScreen('slot-reward');getSlotMachineView().prepare(token);$('loot-slot-title').focus({preventScroll:true});return true;
}
function spinSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='waiting'||g.done||screen!=='slot-reward')return false;
 spin.phase='spinning';spin.outcome??=TAILSPELL_SLOT.roll(rand);getSlotMachineView().spin(token,spin.outcome);return true;
}
function finishSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='spinning'||g.done||screen!=='slot-reward')return false;
 spin.phase='result';const o=spin.outcome,p=g.player;
 const healed=o.heal?Math.min(p.maxHp-p.hp,p.maxHp*o.heal*healingMultiplier()):0;
 const fallback=!!o.heal&&healed<=0;
 const result={id:o.id,choices:o.choices||0,healed,gold:(o.gold||fallback)?quoteGold(o.gold||o.fallbackGold||100).value:0,fallback};
 spin.result=result;getSlotMachineView().reveal(token,result);return result;
}
function continueSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='result'||spin.applied||g.done||screen!=='slot-reward')return false;
 spin.applied=true;g.slotSpins++;const o=spin.outcome,p=g.player;
 if(o.choices)g.slotRewards={remaining:o.choices,total:o.choices,shown:0,jackpot:o.id==='jackpot'};
 if(o.heal){const before=p.hp;healPlayer(p.maxHp*o.heal*healingMultiplier());
  if(p.hp>before){p.healUntil=g.worldClock+.68;g.effects.push({kind:'healingPickup',life:.68,max:.68});}else awardGold(o.fallbackGold||100);}
 if(o.gold){const value=awardGold(o.gold);burst(p.x,p.y,'#f4d17f',18);if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.65,text:'+'+value+' G',ttl:1.05,color:'#ad762d'});}
 g.slotSpin=null;setScreen('playing');maybeCards();updateHUD();return true;
}
function loot(x,y,xp,kind='xp',healAmount=0,life){if(kind==='xp')g.earnedXP+=xp;g.loot.push({x,y,xp,kind,healAmount,ttl:life??(kind==='slotMachine'?45:kind==='rage'?RAGE.dropLife:RARE_PICKUPS[kind]?RARE_DROP.life:95),r:kind==='xp'?0.2:(kind==='slotMachine'||RARE_PICKUPS[kind])?0.44:0.33,phase:range(0,TAU)});}
function quoteGold(amount){const base=Math.round(amount*((g.player.fortuneUntil||0)>g.worldClock?2:1)),extra=base*(passiveValue('coin')+gearValue('gold'))+(g.coinGoldRemainder||0),bonus=Math.floor(extra+1e-9);return {value:base+bonus,remainder:extra-bonus};}
function awardGold(amount){const quote=quoteGold(amount);g.coinGoldRemainder=quote.remainder;g.gold+=quote.value;g.combatGold=(g.combatGold||0)+quote.value;return quote.value;}
function kill(e,allowRareDrop=true){
 if(e.rewarded)return;e.rewarded=true;
 if(e.conductor){
  g.supportRefreshAt=0;g.metrics.conductorsDefeated=(g.metrics.conductorsDefeated||0)+1;
  if(allowRareDrop)loot(e.x+.2,e.y,3,'coin');
  g.effects.push({kind:'flowerBurst',spell:'seed',x:e.x,y:e.y,r:.65,life:.45,max:.45});
 }
 const finalBoss=!!(g.stage&&e===g.boss&&e.bossDef.final);
 if(!finalBoss)trySlotMachineDrop(e,allowRareDrop);
 if(e===g.boss){
  g.boss=null;
  g.bossRestUntil=g.t+(g.stage?6:18);
  startCombatRecovery(g.stage?6:8);
  g.enemyShots=g.enemyShots.filter(shot=>shot.sourceId!==e.id);
 }
 if(e.isBoss||e.kind==='boss'){
  g.achievementBossKills=(g.achievementBossKills||0)+1;
  g.metrics.bossSeconds=g.bossTime;
  if(g.stage){const seconds=g.t-(e.spawnedAt??g.t);g.stageBossKills.push({seconds,swift:!e.enraged&&seconds<=g.stage.bossEnrageSeconds});}
  const def=e.bossDef||DATA.boss,reward=awardGold(def.gold*(hasGear('bossGold')?1.5:1));
  if(!finalBoss){loot(e.x,e.y,Math.floor(getLevelNeed()*.5));loot(e.x+.7,e.y+.6,0,'snack',g.stage?.10:.2);}
  if(finalBoss){finish(true);return;}
  g.freeCards++;
  showToast(`${def.name} 격파! +${reward} 골드 · 성장 카드`,3.2);
  return;
 }
 if(e.kind==='thief'){
  const value=awardGold(40+Math.min(40,Math.floor(g.t/180)*5));
  loot(e.x,e.y,8);loot(e.x+.45,e.y+.2,0,'bone',.10);
  showToast('도토리 도둑 격파! +'+value+' 골드',2.3);
  return;
 }
 let cfg=MD[e.kind];if(e.kind==='flower'||e.kind==='horn'){
  let el=DATA.elites[e.kind];loot(e.x,e.y,Math.min(el.xp,Math.floor(getLevelNeed()*.5)));loot(e.x+.7,e.y+.6,0,'snack',.15);awardGold(el.gold);g.freeCards++;showToast(`${el.name} 격파! +${el.gold} 골드 · 성장 카드`,3.2);
 }else if(cfg){
  const [common,uncommon,rare]=CAMPAIGN_MONSTERS[e.kind]?.xp??DATA.progression.xpDrops[e.kind];
  const roll=rand(),xp=roll<rare?8:roll<rare+uncommon?3:roll<rare+uncommon+common?1:0;
  if(xp)loot(e.x,e.y,xp);
  if(allowRareDrop&&e.kind!=='petal'&&g.worldClock>=(g.nextCoinDrop||0)&&rand()<.065){
   g.nextCoinDrop=g.worldClock+2;loot(e.x-.2,e.y,3+Math.min(3,Math.floor(g.t/300)),'coin');
  }
  const lateSupport=handleLateSurvivalKill(e,allowRareDrop);
  if(!lateSupport&&e.kind!=='petal'&&rand()<.01&&g.loot.filter(z=>z.kind==='bone'&&!z.dead).length<3)loot(e.x+.2,e.y+.15,0,'bone',.10);
  if(allowRareDrop&&e.kind!=='petal'&&g.t>=RAGE.unlock&&g.worldClock>=(g.nextRageDrop||0)&&!rageActive()&&rand()<RAGE.chance){
   g.nextRageDrop=g.worldClock+RAGE.dropGap;
   loot(e.x-.24,e.y+.16,0,'rage');
  }
  if(!lateSupport&&allowRareDrop&&e.kind!=='petal')tryRarePickup(e);
 }
}
function tryRarePickup(e){
 if(g.t<RARE_DROP.unlock||g.t<(g.nextRareDrop??0)||g.loot.some(item=>!item.dead&&RARE_PICKUPS[item.kind]))return;
 if(rand()>=RARE_DROP.chance)return;
 g.nextRareDrop=g.t+RARE_DROP.cooldown;
 loot(e.x,e.y,0,choose(RARE_PICKUP_KINDS));
}
function sweepNonBosses(x,y){
 const travel=.55, fade=.29, radius=Math.hypot(Math.abs(x-g.camera.x)+SCREEN_W*.5,
  Math.abs(y-g.camera.y)+SCREEN_H*.5);
 const targets=[];
 let removed=0;
 for(const e of g.enemies){
  if(e.dead||e===g.boss||e.isBoss)continue;
  if(visible(e.x,e.y,1)){
   targets.push({x:e.x,y:e.y,r:e.r,at:Math.min(1,distance(x,y,e.x,e.y)/radius)*travel,phase:e.phase});
  }
  e.hp=0;e.dead=true;g.totalKills++;removed++;
  g.metrics.killsByType[e.kind]=(g.metrics.killsByType[e.kind]||0)+1;
  kill(e,false);
 }
 g.effects.push({kind:'pickupSweep',x,y,radius,targets,travel,fade,life:travel+fade,max:travel+fade});
 return removed;
}
function timeIsSealed(){return !!g&&g.worldClock<(g.timeSealUntil??0);}
function collect(item){if(item.dead)return;if(item.kind==='slotMachine'&&screen!=='playing')return;item.dead=true;
 playSound(item.kind==='xp'?'pickup':item.kind==='sweepStar'?'sweep':'reward');
 const p=g.player;if(item.kind==='xp'){
  if(g.totalXP===0&&saved.stats.plays===1)showToast('경험치 보석을 모으면 레벨이 오르고 새 마법을 고를 수 있어요.',3.5);
  p.xp=Math.round((p.xp+item.xp*(1+scaledPassive('insight')+gearValue('xp')))*100)/100;g.totalXP+=item.xp;
  if(combatRecovering())g.metrics.recoveryXP=(g.metrics.recoveryXP||0)+item.xp;
 }else if(item.kind==='slotMachine'){
  if(!startSlotMachine())item.dead=false;
 }else if(item.kind==='coin'){
  const value=awardGold(item.xp);burst(p.x,p.y,'#f4d17f',5);
  if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.65,text:'+'+value+' G',ttl:.75,color:'#ad762d'});
 }else if(item.kind==='ward'){
  p.wardUntil=g.worldClock+4;p.invuln=Math.max(p.invuln,4);burst(p.x,p.y,'#bfecff',18);
  showToast('수호 발자국 · 4초 동안 피해를 받지 않아요',2.7);
 }else if(item.kind==='peaceHorn'){
  for(const enemy of g.enemies){
   if(enemy.dead||enemy.isBoss||enemy===g.boss||distance(enemy.x,enemy.y,p.x,p.y)>8)continue;
   const angle=atan(p.x,p.y,enemy.x,enemy.y);pushEnemy(enemy,Math.cos(angle)*1.2,Math.sin(angle)*1.2);slow(enemy,.65,3);
  }
  g.enemyShots=g.enemyShots.filter(shot=>!visible(shot.x,shot.y,0));
  burst(p.x,p.y,'#f5c7aa',22);showToast('평화의 나팔 · 주변 잡몹을 밀치고 화면의 탄환 제거',2.7);
 }else if(item.kind==='fortune'){
  p.fortuneUntil=g.worldClock+20;burst(p.x,p.y,'#f5d181',18);
  showToast('행운의 클로버 · 20초 동안 전투 골드 2배',2.7);
 }else if(item.kind==='rage'){
  p.hp=Math.max(1,p.hp*(1-RAGE.healthCost));
  p.rageUntil=g.worldClock+RAGE.duration;
  burst(p.x,p.y,'#ed777a',15);
  showToast('광견병 · 12초 동안 마법 폭주',2.3);
 }else if(item.kind==='snack'||item.kind==='bone'){
  const previous=p.hp;
  healPlayer(p.maxHp*item.healAmount*healingMultiplier());
  if(p.hp>previous){
   const duration=.68;
   p.healUntil=g.worldClock+duration;
   g.effects.push({kind:'healingPickup',life:duration,max:duration});
  }
 }else if(item.kind==='timeSeal'){
  g.timeSealUntil=g.worldClock+RARE_DROP.freeze;
  burst(p.x,p.y,RARE_PICKUPS.timeSeal.color,18);
  showToast('시간 봉인 · 5초 동안 적과 탄환 정지',3);
 }else if(item.kind==='sweepStar'){
  const removed=sweepNonBosses(p.x,p.y);
  showToast(`마법 빗자루 · 일반 몬스터 ${removed}마리 제거`,2.7);
 }else if(item.kind==='magnet'){
  g.magnetCount++;
  for(const drop of g.loot){
   if(drop.kind==='xp'&&!drop.dead&&drop.ttl>0)drop.pullSpeed??=0;
  }
  burst(p.x,p.y,RARE_PICKUPS.magnet.color,18);
  showToast('보석 소집 · 경험치 보석이 니모에게 모여요!',2.7);
 }
}
function maybeCards(){if(screen!=='playing'||!g||g.done)return false;
 syncBloomWeapons();
 const ready=NEMO_AWAKENING.next(g,AWAKENING_RECIPES,'ready');
 if(ready){g.cardReason='awakening';g.cards=[ready];renderCards();setScreen('cards');playSound('reward');return true;}
 if(g.slotRewards?.remaining>0){
  g.cardReason='slot';const cards=rollCards(null);
  if(cards.some(card=>['new','growth','passive'].includes(card.type))){g.slotRewards.remaining--;g.slotRewards.shown++;g.cards=cards;renderCards();setScreen('cards');playSound('level');return true;}
  const value=awardGold(g.slotRewards.remaining*100);g.slotRewards=null;showToast('모든 강화 완료 · 행운의 선물 +'+value+' 골드',3);
 }
 if(g.slotRewards)g.slotRewards=null;
 let p=g.player,need=getLevelNeed();
 if(p.xp>=need){p.xp-=need;p.level++;g.cardReason='level';openCards();return true;}
 if(g.freeCards>0){g.freeCards--;g.cardReason='bonus';openCards();return true;}
 return false;}
function hasGrowth(id){let w=g.weapons[id];if(!w||w.lv>=7)return false;if(W[id].steps)return true;return w.up.reduce((a,b)=>a+b,0)<6&&w.up.some(v=>v<2);}
function makeGrowth(id){let w=g.weapons[id],def=weaponRule(id);

 if(def.steps){
  if(w.lv===6)return {type:'growth',id,name:def.name+' · 개화',ico:def.icon,desc:NEMO_AWAKENING_STAGES.first[id],meta:'Lv.6 → Lv.7 · 개화',firstBloom:true,feature:true};
  const [name,desc]=def.steps[w.lv+1];
  return {type:'growth',id,name,ico:def.icon,desc,meta:`${def.name} · Lv.${w.lv} → ${w.lv+1}`,feature:true};
 }
 const choices=[0,1,2].filter(i=>w.up[i]<2);
 if(!choices.length)return null;const i=choose(choices);
 return {type:'growth',id,up:i,name:def.up[i][0],ico:def.icon,desc:def.up[i][1],meta:`${def.name} · Lv.${w.lv} → ${w.lv+1} · 중첩 ${w.up[i]}/2`,feature:true};}
const RARE_CARDS={
 bookFamiliar:{weapon:'book',name:'꿈결 정령',desc:'금빛 종이비행기 1대 · 적을 쫓아 반복 공격',lore:'금빛 비행기가 적을 맞힌 뒤 다른 적을 우선 추적해요. 적이 한 마리면 잠시 돌아 나와 다시 공격해요.'},
 starLegacy:{weapon:'star',name:'별의 유산',desc:'가운데 별이 첫 적을 관통 · 작은 별 2발로 갈라짐',lore:'작은 별은 각각 원래 탄환 피해의 40%를 주며 다시 갈라지지 않아요.'},
 orbitBloom:{weapon:'orbit',name:'별자리 개화',desc:'회전 별 3회 적중 시 별꽃 폭발 · 회전 별 피해의 75%',lore:'세 번째로 맞은 적 주변에 폭발이 일어나요. 폭발 후 2초 뒤부터 다시 충전돼요.'},
 cloudChain:{weapon:'cloud',name:'요정 번개',desc:'낙뢰가 다른 적에게 최대 2번 연결 · 50% → 30% 피해',lore:'이번 시전에서 주 낙뢰가 떨어진 적은 건너뛰어요.'},
 cometEmbers:{weapon:'comet',name:'별불 파편',desc:'첫 운석이 잔불 3개를 흩뿌림 · 운석 피해의 45%',lore:'잔불은 떨어진 자리에서 터져요. 적 한 마리당 한 번만 잔불 피해를 받아요.'},
 twinBell:{weapon:'bell',name:'달빛 쌍종',desc:'0.55초 뒤 같은 자리에 추가 울림 · 원래 피해의 50%',lore:'추가 울림은 적에게 피해를 줘요. 탄환 제거, 넉백, 둔화는 기존 울림에 적용돼요.'}
};
function rollRareCard(){return null;
 /* Legacy cards remain readable for historical records only. */
 if(g.rareCard)return null;
 const eligible=Object.entries(RARE_CARDS).filter(([,card])=>g.weapons[card.weapon]?.lv>=4);
 if(!eligible.length||rand()>=(g.cardReason==='bonus'?.15:.05))return null;
 const [id,card]=choose(eligible);
 return {type:'rare',id,...card,ico:W[card.weapon].icon,meta:'모험당 희귀 카드 1장'};
}
function makeMastery(id,w){
 const branch=choose(W[id].cd>0?['power','tempo','boss']:['power','boss']);
 const config=WEAPON_MASTERY[branch],rank=w.mastery?.[branch]??0;
 const before=fmtN(100*masteryBonus(w,branch)),after=fmtN(100*masteryBonus(w,branch,1));
 return {
  type:'mastery',id,branch,name:config.name,ico:W[id].icon,
  desc:`${config.effect} +${before}% → +${after}%`,meta:`연마 ${rank} → ${rank+1}`
 };
}
function weaponAvailableForCharacter(id,character=g?.runCharacter??activeCharacter().id){return id==='star'?character==='nemo':id==='cannon'?character==='dori':true;}
// Approved one-passive awakening per weapon; starter weapons share an exclusive material.
function knownAwakeningRecipes(){
 return new Set([...AWAKENING_RECIPES.filter(recipe=>recipe.starter).map(recipe=>recipe.id),...(saved.recipeDiscoveries||[]),...(saved.awakeningDiscoveries||[])]);
}
function rollCards(rare){
 const awakening=NEMO_AWAKENING.next(g,AWAKENING_RECIPES,g.cardReason);
 const out=awakening?[awakening,...(rare?[rare]:[])]:rare?[rare]:[],owned=Object.keys(g.weapons);
 const pool=[],attackOnly=g.cardReason==='level'&&g.player.level===2;
 if(owned.length<maxWeaponSlots())for(const id of weaponKeys){if(!weaponAvailableForCharacter(id))continue;if(!g.weapons[id])pool.push({type:'new',id,name:W[id].name,ico:W[id].icon,desc:weaponGuide(id).role,meta:'무기 슬롯 사용 · Lv.1'});}
 const passiveOwned=pcount();for(const id of passiveKeys){if(getPassive(id)>=PASSIVE_MAX_LEVEL)continue;if(!getPassive(id)&&passiveOwned>=maxPassiveSlots())continue;
  pool.push({type:'passive',id,name:DATA.passives[id][0],ico:DATA.passives[id][1],desc:passiveOffer(id),meta:`패시브 · Lv.${Math.min(PASSIVE_MAX_LEVEL,getPassive(id)+1)}`});}
 // One entry per eligible weapon or passive, sampled without replacement.
 for(const id of owned){
  const w=g.weapons[id];
  const mastered=false;
  const card=hasGrowth(id)?makeGrowth(id):mastered?makeMastery(id,w):null;
  if(card)pool.push(card);
 }
 // The Lv.2 opening choice and its rerolls use the same offensive pool.
 const choices=attackOnly?pool.filter(card=>card.type==='new'||card.type==='growth'):pool;
 while(out.length<3&&choices.length)out.push(choices.splice(Math.floor(rand()*choices.length),1)[0]);
 // No duplicate fallback rewards. If only two distinct choices exist, show two.
 const fallback=[{type:'heal',id:'heal',name:'달콤한 간식',ico:'🍰',desc:'최대 체력 20% 회복',meta:'대체 카드'},
 {type:'gold',id:'gold',name:'반짝이는 주머니',ico:'🪙',desc:'이번 판 골드 10 추가',meta:'대체 카드'}];
 for(const reward of fallback){if(out.length>=3)break;if(!out.some(c=>c.id===reward.id))out.push(reward);}

 return out;}
function openCards(){g.cards=rollCards(rollRareCard());renderCards(true);setScreen('cards');playSound('level');}
function openForestChoice(stage){g.milestoneStage=stage;g.cardReason='milestone';g.cards=[
 {type:'blessing',id:'brave',name:'용기의 별빛',ico:'⭐',desc:'공격력 +12%',lore:'적이 거세지는 숲에서 별빛의 힘으로 맞서요.',meta:'숲의 축복 · 이번 판 한정'},
 {type:'blessing',id:'breeze',name:'숲의 산들바람',ico:'🍃',desc:'이동 속도 +10% · 주문 속도 +8%',lore:'산들바람의 힘으로 조금 더 빠르게 이동하고 마법을 써요.',meta:'숲의 축복 · 이번 판 한정'},
 {type:'blessing',id:'gather',name:'보석의 노래',ico:'🧲',desc:'경험치 획득 반경 +45% · 체력 20% 회복',lore:'숲의 보석들이 니모에게 더 쉽게 모여들어요.',meta:'숲의 축복 · 이번 판 한정'}];renderCards();setScreen('cards');}

const GROWTH_COPY={"star": ["별을 더 많이 발사해요.", "별의 위력이 강해져요.", "치명타가 더욱 강해져요."], "cannon": ["공을 더 많이 보내요.", "공의 위력이 강해져요.", "치명타가 더욱 강해져요."], "orbit": ["회전하는 별이 늘어나요.", "별에 닿은 적에게 더 강한 피해를 줘요.", "별이 더 넓게 돌아요."], "moon": ["원반의 위력이 강해져요.", "원반을 더 자주 던져요.", "원반이 더 넓어져요."], "bubble": ["방울이 늘어나요.", "방울의 위력이 강해져요.", "방울이 더 넓게 터져요."], "bloom": ["꽃밭의 위력이 강해져요.", "꽃밭이 넓어져요.", "꽃밭이 더 오래 남아요."], "cloud": ["번개가 강해져요.", "번개가 더 자주 내려요.", "번개의 치명타가 더 자주 터져요."], "ribbon": ["리본의 위력이 강해져요.", "리본이 더 넓게 퍼져요.", "리본으로 더 자주 공격해요."], "book": ["종이비행기가 늘어나요.", "종이비행기가 강해져요.", "종이비행기를 더 자주 보내요."], "comet": ["떨어지는 유성이 늘어나요.", "유성의 위력이 강해져요.", "유성이 더 넓게 터져요."], "frost": ["수정이 늘어나요.", "수정의 위력이 강해져요.", "적이 더 오래 느려져요."], "vortex": ["소용돌이가 넓어져요.", "소용돌이의 위력이 강해져요.", "적의 움직임을 더 늦춰요."], "seed": ["더 많은 덫을 설치해요.", "덫의 위력이 강해져요.", "덫이 더 넓게 터져요."], "bell": ["울림이 더 넓게 퍼져요.", "울림의 위력이 강해져요.", "종이 더 자주 울려요."], "feather": ["깃털이 늘어나요.", "깃털의 위력이 강해져요.", "깃털을 더 자주 보내요."]};
const EVOLUTION_COPY={"star": ["별이 적들을 꿰뚫고 나아가요.", "치명타와 관통 능력이 강해져요."], "cannon": ["공이 적을 뚫고 나아가요.", "공의 폭발이 더욱 강해져요."], "orbit": ["더 많은 별이 겹겹이 돌아요.", "회전하는 별이 적 탄환을 막아줘요."], "moon": ["원반이 갈라져 날아가요.", "크고 강력한 원반을 던져요."], "bubble": ["터진 방울에서 작은 방울들이 나와요.", "커다란 방울이 적을 더욱 느리게 해요."], "bloom": ["꽃이 피는 순간에도 적을 공격해요.", "꽃밭이 체력을 회복시켜 줘요."], "cloud": ["같은 적에게 번개가 다시 내려요.", "여러 적에게 번개가 함께 내려요."], "ribbon": ["주변을 둘러싸며 리본으로 공격해요.", "적을 밀어내고 강한 후속 공격을 해요."], "book": ["더 많은 비행기가 적들 사이를 오가요.", "비행기가 한 적에게도 집중해 날아가요."], "comet": ["더 많은 유성이 쏟아져요.", "거대한 유성이 넓고 강하게 터져요."], "frost": ["수정이 늘어나고 적을 더 느리게 해요.", "수정이 주변에 서리 폭발을 일으켜요."], "vortex": ["소용돌이의 위력이 크게 강해져요.", "소용돌이가 넓어지고 적을 더 느리게 해요."], "seed": ["폭발한 자리에 공격하는 꽃밭이 남아요.", "덫이 더 넓게 감지하고 터져요."], "bell": ["종이 연달아 울리며 적을 밀어내요.", "울림이 적 탄환을 지워줘요."], "feather": ["많은 깃털이 적들 사이를 이어 날아가요.", "돌아오는 깃털이 더 강해져요."]};
const RARE_COPY={"bookFamiliar": "금빛 종이비행기가 곁에서 적을 쫓아 공격해요.", "starLegacy": "관통한 별이 작은 별들로 갈라져요.", "orbitBloom": "회전 별이 적을 맞히면 별꽃 폭발이 일어나요.", "cloudChain": "번개가 다른 적에게 이어져요.", "cometGarden": "유성이 떨어진 자리에 별빛이 남아 공격해요.", "twinBell": "같은 자리에서 종이 다시 울려요."};
const LEVEL_FOUR_COPY={star:'별을 세 갈래로 발사합니다.',cannon:'공을 세 갈래로 보냅니다.',orbit:'회전하는 별이 늘어납니다.',moon:'원반이 넓어집니다.',bubble:'방울이 갈라져 날아갑니다.',bloom:'꽃밭이 넓게 피어납니다.',cloud:'번개가 남긴 표식에 다시 적중하면 더 강해집니다.',ribbon:'리본이 더 넓게 펼쳐집니다.',book:'더 많은 종이비행기를 보냅니다.',comet:'더 많은 유성이 떨어집니다.',frost:'수정을 나란히 발사합니다.',vortex:'소용돌이가 더 넓게 퍼집니다.',seed:'더 많은 씨앗 덫을 설치합니다.',bell:'울림이 더 넓게 퍼집니다.',feather:'깃털을 나란히 보냅니다.'};
function levelChoiceCopy(id,level){
 if(level===7)return NEMO_AWAKENING_STAGES.first[id];
 if(level===4)return LEVEL_FOUR_COPY[id];
 if(id==='star')return '별의 위력·공격 속도·치명타 확률이 높아집니다.';
 if(id==='cannon')return '공의 위력·공격 속도·치명타 확률이 높아집니다.';
 if(id==='bell'&&level===5)return '울림의 위력·공격 속도·범위가 늘어납니다.';
 return '마법의 위력과 공격 속도가 높아집니다.';
}
function choiceSummary(c){
 if(c.firstBloom)return c.desc;
 if(c.type==='passive')return PASSIVE_GUIDE[c.id]||PASSIVE_ROLE[c.id]||'이 능력을 강화해요.';
 if(c.type==='awakening')return c.desc;
 if(c.type==='new')return weaponGuide(c.id).role;
 if(c.type==='rare')return RARE_COPY[c.id]||'이 마법에 특별한 능력이 더해져요.';
 if(c.type==='growth')return levelChoiceCopy(c.id,g.weapons[c.id].lv+1);
 if(c.type==='break')return '마법에 새로운 공격 효과가 더해져요.';
 if(c.type==='evo')return '마법의 최종 진화 모습을 선택해요.';
 if(c.type==='mastery')return '완성된 마법을 더욱 강하게 다듬어요.';
 return c.lore||c.desc||c.name;
}
function awakeningCombination(id){
 const recipe=AWAKENING_RECIPES.find(recipe=>recipe.id===id);if(!recipe)return '';
 return `<span class="awakening-combination" aria-label="${W[recipe.weapon].name} 레벨 7과 ${DATA.passives[recipe.passive][0]} 레벨 5 조합">
 <span class="recipe-ingredient">${skillIcon(recipe.weapon,W[recipe.weapon].icon)}<span><b>${W[recipe.weapon].name}</b><small>Lv.7</small></span></span>
 <span class="recipe-plus" aria-hidden="true">+</span>
 <span class="recipe-ingredient">${skillIcon(recipe.passive,DATA.passives[recipe.passive][1])}<span><b>${DATA.passives[recipe.passive][0]}</b><small>Lv.5</small></span></span></span>`;
}
function knownWeaponPair(card){
 if(!['new','growth'].includes(card.type))return '';
 const recipe=AWAKENING_RECIPES.find(r=>r.weapon===card.id);
 if(!recipe||!knownAwakeningRecipes().has(recipe.id))return '';
 return `<span class="choice-known-recipe"><span class="choice-recipe-label">각성 조합</span><span aria-hidden="true">—</span>${skillIcon(recipe.passive,DATA.passives[recipe.passive][1])}<b>${DATA.passives[recipe.passive][0]}</b></span>`;
}
function choiceDirection(card){
 if(card.type==='growth'&&!card.firstBloom){
  const current=g.weapons[card.id],level=current.lv+1;
  if(level===4)return ['star','cannon'].includes(card.id)?'발사 수 증가':LEVEL_FOUR_COPY[card.id];
  const directions=['피해 증가','공격 속도 증가'];
  if(['star','cannon'].includes(card.id))directions.push('치명타 확률 증가');
  if(card.id==='bell'&&level===5)directions.push('범위 증가');
  return directions.join(' · ');
 }
 const text=choiceSummary(card);
 if(!/\d/.test(text))return text;
 if(card.type==='passive')return PASSIVE_ROLE[card.id]||DATA.passives[card.id][0]+' 효과 강화';
 if(card.firstBloom)return '개화 · 공격 효과 강화';
 if(card.type==='awakening')return '각성 · 고유 효과 강화';
 return card.name+' 효과 강화';
}
function renderCards(revealRare=false){
 const milestone=g.cardReason==='milestone',bonus=g.cardReason==='bonus',slot=g.cardReason==='slot',special=g.cardReason==='awakening';
 $('cards-title').textContent=special?'2차 각성 · 조합 완성':slot?(g.slotRewards?.jackpot?'777 · 행운의 강화':'행운의 강화'):milestone?`숲의 축복 · ${fmt(g.t)}`:bonus?'엘리트 보상':`레벨 업 · Lv.${g.player.level}`;
 $('choice-description').textContent=special?'완성된 조합의 힘을 깨워 주세요.':slot?`${g.slotRewards.shown} / ${g.slotRewards.total}번째 선택 · 이번 모험에 적용돼요.`:milestone?'생존 축복 · 슬롯을 사용하지 않으며 이번 판에만 적용돼요.':bonus?'전투에서 얻은 보상을 고르세요.':'이번 모험에 더할 마법이나 강화를 고르세요.';
 const tags={awakening:'공격 마법 · 각성',rare:'희귀 카드',new:'공격 마법 · 신규',growth:'공격 마법 · 강화',break:'공격 마법 · 돌파',evo:'공격 마법 · 진화',mastery:'공격 마법 · 연마',heal:'회복 보상',gold:'추가 골드',blessing:'생존 축복'};
 const options=$('card-options');
 options.innerHTML=g.cards.map((c,i)=>{
  const {label}=choiceDetail(c);
  const title=c.type==='passive'?DATA.passives[c.id][0]:c.type==='new'?W[c.id].name:c.firstBloom?W[c.id].name+' · 개화':['growth','break','evo','mastery'].includes(c.type)?W[c.id].name:c.name;
  const effectLabel=c.firstBloom?'개화 · 위력과 속도 강화':c.type==='awakening'?'각성 · 위력과 속도 강화':c.type==='growth'?'강화 효과':label;
  const passive=c.type==='passive';
  const category=passive?'passive':['new','growth','awakening','rare','break','evo','mastery'].includes(c.type)?'attack':c.type==='blessing'?'blessing':'reward';
  const kindLabel=c.firstBloom?'1차 · 마법 개화':c.type==='awakening'?'2차 · 마법 각성':passive?(getPassive(c.id)>0?'패시브 · 강화':'패시브 · 신규'):tags[c.type]||'보상';
  const badgeIcon=category==='attack'?'<path d="m4 20 12-12 3 3L7 23zM5 3v5M2.5 5.5h5M19 1v4M17 3h4"/>':category==='passive'?'<path d="M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6z"/><path d="m8 12 3 3 5-6"/>':'<path d="m12 2 2.8 6.7L22 12l-7.2 3.3L12 22l-2.8-6.7L2 12l7.2-3.3z"/>';
  return `<button type="button" class="choice-card" data-kind="${c.type}" data-tier="${c.firstBloom?'bloom':c.type==='awakening'?'awakening':''}" data-category="${category}" data-pick="${i}" aria-keyshortcuts="${i+1}"${c.type==='rare'&&revealRare?' data-reveal="true"':''}>
    ${c.type==='rare'?'<span class="rare-card-sparks" aria-hidden="true"></span>':''}
    <span class="choice-identity"><span class="choice-icon" aria-hidden="true">${skillIcon(c.weapon??c.id,c.ico)}</span><span><span class="choice-type"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${badgeIcon}</svg><span>${kindLabel}</span></span><strong class="choice-name">${title}</strong></span></span>
    <span class="choice-effect"><small>${effectLabel}</small><strong class="effect-lines">${choiceDirection(c)}</strong></span>
    <span class="choice-recipe-slot">${c.type==='awakening'?awakeningCombination(c.id):c.firstBloom?awakeningCombination(AWAKENING_RECIPES.find(r=>r.weapon===c.id)?.id):knownWeaponPair(c)}</span>

    <span class="choice-footer"><span class="choice-meta">${c.firstBloom?'Lv.6 → Lv.7 · 개화':c.type==='awakening'?'각성 후에도 마법과 패시브 유지':passive?'Lv.'+Math.min(PASSIVE_MAX_LEVEL,getPassive(c.id)+1):g.weapons[c.id]?'Lv.'+g.weapons[c.id].lv+' → Lv.'+(g.weapons[c.id].lv+1):c.type==='new'?'Lv.1':''}</span>
    <span class="choice-cta">선택하기 <kbd aria-hidden="true">${i+1}</kbd></span></span>
  </button>`;
 }).join('');
 options.dataset.count=String(g.cards.length);
 $('rerolls').textContent=milestone||special?'':`다시 뽑기 ${g.rerolls}회 남음`;
 $('reroll').hidden=milestone||special;
 $('reroll').disabled=g.rerolls<=0||milestone||special;
}
function selectCard(i){if(screen!=='cards')return;let c=g.cards[i];if(!c||c.type==='rare')return;const chosen=$('card-options').querySelector?.('[data-pick="'+i+'"]');
 if(chosen?.ownerDocument&&!reducedMotion.matches){
  const rect=chosen.getBoundingClientRect(),copy=chosen.cloneNode(true);
  copy.inert=true;
  copy.classList.add('picked-echo');
  Object.assign(copy.style,{position:'fixed',top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',height:rect.height+'px',pointerEvents:'none',zIndex:350});
  document.body.append(copy);
  copy.animate([{scale:1},{scale:1.055,boxShadow:'0 0 32px #ffcf67',offset:.42},{scale:.99,offset:.7},{scale:1.015,opacity:0}],{duration:255,easing:'ease-out'}).finished.finally(()=>copy.remove());
 }
 g.metrics.cardPicks[c.name]=(g.metrics.cardPicks[c.name]||0)+1;
 if(c.type==='awakening'){
  const recipe=NEMO_AWAKENING.apply(g,AWAKENING_RECIPES,c.id);if(!recipe)return;
  (g.metrics.awakeningAt??={})[recipe.weapon]=g.t;
  readyAwakeningAttack(recipe.weapon);
  saved.awakeningDiscoveries??=[];if(!saved.awakeningDiscoveries.includes(recipe.id)){saved.awakeningDiscoveries.push(recipe.id);persist();}
  g.effects.push({kind:'stageBloom',spell:recipe.weapon,x:g.player.x,y:g.player.y-.5,r:1.8,life:.95,max:.95});playSound('reward');revealMagic(recipe.weapon,'2차 각성');
 }
 if(c.type==='new'){if(!weaponAvailableForCharacter(c.id))return;g.weapons[c.id]={lv:1,up:[0,0,0],break:false,evo:null,clock:.1};if(c.id==='orbit'){const p=g.player;p.castDuration=NEMO_CAST;p.castTimer=NEMO_CAST;p.castFacing=p.direction;g.weapons.orbit.orbitBirth=g.worldClock;g.weapons.orbit.orbitWand=wandOrigin(p);}}
 if(c.type==='growth'){const w=g.weapons[c.id];if(c.up!==undefined)w.up[c.up]++;w.lv++;}
 if(c.type==='break'||c.type==='mastery')return;
 if(c.type==='evo')return;
 if(c.type==='mastery'){
  const ranks=g.weapons[c.id].mastery??={};
  ranks[c.branch]=(ranks[c.branch]??0)+1;
 }
 if(c.type==='passive'){
  if(!Object.hasOwn(DATA.passives,c.id)||getPassive(c.id)>=PASSIVE_MAX_LEVEL)return;
  const before=passiveValue(c.id);g.passives[c.id]=getPassive(c.id)+1;
  // Keep the existing health-on-acquisition behavior, using only the new rank delta.
  if(c.id==='cloak'){const amount=passiveValue(c.id)-before;g.player.hp+=amount;g.player.maxHp+=amount;}
 }
 if(c.type==='rare'){
  g.rareCard=c.id;
  playSound('reward');
  if(c.id==='bookFamiliar'){
   g.shots=g.shots.filter(s=>s.weapon!=='book');
   const {x,y}=wandOrigin(g.player);
   g.bookFamiliar={x,y,target:null,lastHit:null,wait:0};
  }
  showToast(`${c.name} 획득!`);
 }
 if(c.type==='heal')healPlayer(g.player.maxHp*.20*(1+gearValue('healing')));
 if(c.type==='gold')g.gold+=10;
 if(c.type==='blessing'){
  g.blessings[c.id]=(g.blessings[c.id]||0)+1;
  if(c.id==='gather')g.player.hp=Math.min(g.player.maxHp,g.player.hp+.2*g.player.maxHp);
  showToast(`🌼 ${c.name} 획득!`);
 }
 afterCard();}
function renderEvo(id){
 const d=weaponRule(id);
 $('evo-title').textContent=`${d.name} · 최종 진화`;
 $('evo-options').innerHTML=d.evos.map(([name,desc],i)=>`
  <button type="button" class="skill-card featured" data-evo="${i}">
   <span class="card-topping">${i===0?'진화 A':'진화 B'}</span>
   <span class="card-icon">${skillIcon(id,d.icon)}</span>
   <span class="card-title">${d.name}</span>
   <span class="card-desc effect-lines">
    <b class="evo-variant-name">${name}</b>
    <span class="evo-effect-copy effect-lines">${EVOLUTION_COPY[id]?.[i]||'마법의 새로운 힘이 깨어나요.'}</span>
   </span>
   <span class="card-meta">Lv.6 → Lv.7 · 기존 강화 유지</span>
   <span class="card-select-label">✦ 이 진화 선택</span>
  </button>`).join('');
}
function chooseEvo(i){if(screen!=='evolution'||!g.currentEvo)return;let w=g.weapons[g.currentEvo];w.evo=i;w.lv=7;recordEvolution(g.currentEvo,i);g.metrics.cardPicks[weaponRule(g.currentEvo).evos[i][0]]=(g.metrics.cardPicks[weaponRule(g.currentEvo).evos[i][0]]||0)+1;
 playSound('level');
 if(!g.metrics.firstEvolution)g.metrics.firstEvolution=g.t;showToast(`🌟 ${weaponRule(g.currentEvo).evos[i][0]} 진화!`);g.currentEvo=null;afterCard();}
function afterCard(){syncBloomWeapons();checkpointAchievements();NEMO_AWAKENING.sync(g,AWAKENING_RECIPES);setScreen('playing');maybeCards();updateHUD();}
function reroll(){if(screen!=='cards'||g.rerolls<=0||['milestone','awakening'].includes(g.cardReason))return;g.rerolls--;g.cards=rollCards(g.cards.find(card=>card.type==='rare'));renderCards();}
function calcCamera(){return {x:clamp(g.player.x,SCREEN_W/2,DATA.world-SCREEN_W/2),y:clamp(g.player.y,SCREEN_H/2,DATA.world-SCREEN_H/2)};}
function visible(x,y,extra=2){if(!g)return true;return Math.abs(x-g.camera.x)<SCREEN_W/2+extra&&Math.abs(y-g.camera.y)<SCREEN_H/2+extra;}
function targetNearest(x,y,r,exclude=new Set(),filter=null){let best=null,dd=r*r;for(const e of g.enemies){if(e.dead||e.retreat||exclude.has(e.id)||filter&&!filter(e))continue;let dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy;if(d<dd){dd=d;best=e;}}return best;}
function targetHighestHP(x,y,r){let found=null,max=-Infinity;for(const e of g.enemies){if(e.dead||e.retreat||distance(e.x,e.y,x,y)>r)continue;if(e.hp>max){max=e.hp;found=e;}}return found;}
function spawnPoint(entry=null,r=.5){
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2,border=Math.max(.8,r);
 for(let trial=0;trial<24;trial++){
  const formation=trial<7?entry:null;
  const side=formation?.side??Math.floor(rand()*4);
  const across=formation?formation.offset+range(-.09,.09):range(-1,1);
  const margin=formation?formation.margin+range(0,.45):range(1.2,2.7);
  const offset=clamp(across,-1,1)*(side<2?hw-1:hh-1);
  const x=side<2?c.x+offset:c.x+(side===2?-1:1)*(hw+margin);
  const y=side<2?c.y+(side===0?-1:1)*(hh+margin):c.y+offset;
  if(x<border||x>DATA.world-border||y<border||y>DATA.world-border)continue;
  if(distance(x,y,g.player.x,g.player.y)<9||blockedByTerrain(x,y,r))continue;
  return {x,y};
 }
 g.metrics.invalidSpawns++;return null;
}
function waveFormation(index,time,pack){
 const phase=index%8;
 if(phase===2||phase===7)return [];
 const side=Math.floor(rand()*4),center=range(-.5,.5);
 return Array.from({length:pack},(_,i)=>{
  if(time>=24&&phase>=4&&phase<=5){
   return {side:i%2?(side^1):side,offset:center+(i%2?-.16:.16)*Math.floor(i/2),margin:1.4};
  }
  return {side,offset:center+(i-(pack-1)/2)*(phase===3?.045:.15),margin:phase===3?1.4+i*.72:1.4};
 });
}
function spawn(type,pos=null,variant=null){if(!g)return null;const at=pos||spawnPoint();if(!at)return null;
 let cfg=variant||MD[type]||DATA.elites[type]||DATA.boss;if(!cfg)return null;
 const diff=difficulty(),isBoss=type==='boss'||!!cfg.endlessForm,regular=Object.hasOwn(MD,type)&&type!=='petal';
 const hpFactor=isBoss?1.30:regular?diff.hp:1+(diff.hp-1)*.62;
 const learningCurve=g.stage&&CAMPAIGN_MONSTERS[type]&&g.t<110
  ?1-(1-clamp(g.t/110,0,1))*(.53-Math.min(.30,(g.stage.id-1)*.026))
  :1;
 const openingHp=regular?.90+.10*clamp((g.t-180)/180,0,1):1;
 const hp=cfg.hp*hpFactor*learningCurve*openingHp;
 let e={id:++g.n,kind:type,x:at.x,y:at.y,r:cfg.r,hp,maxHp:hp,dmg:cfg.dmg*(regular?diff.contactDamage:diff.damage),speed:cfg.speed*(type==='spark'?Math.min(diff.speed,1.22):type==='thief'?Math.min(diff.speed,1.25):diff.speed),flash:0,dead:false,slowAmount:0,slowUntil:0,vulnerableUntil:0,phase:rand()*TAU,
  patternTimer:type==='spore'?2.8:type==='firefly'?4:type==='moth'?range(2.0,3.5):5,telegraph:null,attackState:null,dashDir:0,dashLeft:0,halt:0,orbitHit:{},isBoss};
 if(isBoss){e.specialClock=cfg.endlessForm?1.5:cfg.barrage?2.4:3.5;e.patternIndex=0;e.action=null;e.summonClock=0;e.bossDef=cfg;}
 if(ENDLESS_ENEMIES[type])e.patternTimer=range(2,4);
 if(CAMPAIGN_MONSTERS[type])e.patternTimer=range(2.2,4.6)+(1-learningCurve)*4;
 if(type==='thief')e.escapeAt=g.worldClock+12;
 if(type==='spark')e.sprintReady=g.worldClock+.56+rand()*.66;
 const swarm=TAILSPELL_SURVIVAL_ENCOUNTERS.swarms[type];
 if(swarm){
  e.swarmArt=swarm.art;e.swarmRole=TAILSPELL_BATTLE_FLOW.roles[type];loadCampaignCreature(swarm.art);
  if(e.swarmRole==='support'&&g.t>=180&&e.id%4===0&&g.enemies.filter(e=>!e.dead&&e.conductor).length<TAILSPELL_BATTLE_FLOW.maxConductors){e.conductor=true;e.hp*=1.3;e.maxHp=e.hp;}
 }
 g.enemies.push(e);g.spawnCount++;return e;}
function combatHitLabel(reason){
 const text=String(reason||'알 수 없는 공격');
 if(!text.endsWith(' 접촉'))return text.slice(0,64);
 const id=text.slice(0,-3),name=MD[id]?.name||DATA.elites[id]?.name||(id==='boss'?g?.boss?.bossDef?.name:null);
 return name?name+' 접촉':text.slice(0,64);
}
function saveCombatReport(outcome){
 if(!g||g.reportSaved)return;
 const report=TAILSPELL_COMBAT_REPORTS.snapshot(g,'5.18.46',outcome);
 if(TAILSPELL_COMBAT_REPORTS.save(localStorage,DATA.saveKey+'_combat_reports_v1',report))g.reportSaved=true;
}
function combatRecovering(){return !!g&&!g.boss&&!g.survivalHorde&&g.t<(g.recoveryUntil||0);}
function startCombatRecovery(seconds=TAILSPELL_BATTLE_FLOW.recoverySeconds){
 if(!g||g.done||g.boss||g.frenzyUntil>g.worldClock)return false;
 const untilBoss=nextBossEncounter()[1]-g.t-2;
 const duration=Math.min(seconds,untilBoss);if(duration<3)return false;
 g.recoveryUntil=Math.max(g.recoveryUntil||0,g.t+duration);g.rushUntil=Math.min(g.rushUntil,g.t);
 g.spawnClock=Math.min(g.spawnClock,.25);g.metrics.recoveries=(g.metrics.recoveries||0)+1;
 return true;
}
function updateCombatRecovery(){
 if(g.boss){g.pendingHordeRecovery=null;g.recoveryUntil=0;return;}
 const pending=g.pendingHordeRecovery;if(!pending)return;
 if(g.t<(pending.nextCheck||0))return;pending.nextCheck=g.t+.25;
 const left=g.enemies.reduce((n,e)=>n+(!e.dead&&!e.retreat&&pending.ids.has(e.id)?1:0),0);
 if(left>Math.ceil(pending.total*.25)&&g.t<pending.deadline)return;
 if(startCombatRecovery())g.pendingHordeRecovery=null;
 else if(g.t>=pending.deadline+8||nextBossEncounter()[1]-g.t<5)g.pendingHordeRecovery=null;
}
function wavePace(){
 if(g.boss)return {interval:1.20,pack:.77,cap:.86};
 if(combatRecovering())return {interval:1.8,pack:.50,cap:.72};
 if(g.rushUntil>g.t)return {interval:.89,pack:1.05,cap:1};
 const phase=(g.t-18)%44;
 if(phase>=29)return {interval:1.58,pack:.55,cap:.79};
 if(phase>=17)return {interval:.86,pack:1.22,cap:1.05};
 return {interval:1,pack:1,cap:1};
}
function bossEscortLimit(){return g.stage?(g.stage.id<=10?7:9)+Math.min(6,g.bossEncounters*2):12+Math.min(8,g.bossEncounters*2);}
function isEscort(e){return !e.dead&&!e.retreat&&!e.isBoss&&!Object.hasOwn(DATA.elites,e.kind)&&e.kind!=='thief';}
function arrangeBossEscort(boss){
 const p=g.player,angle=atan(p.x,p.y,boss.x,boss.y);
 const crowd=g.enemies.filter(isEscort);
 function positionScore(e){
  const diff=atan(p.x,p.y,e.x,e.y)-angle;
  return distance(e.x,e.y,p.x,p.y)+(Math.cos(diff)>.82?11:0);
 }
 crowd.sort((a,b)=>positionScore(a)-positionScore(b));
 const limit=bossEscortLimit(),runners=new Set();
 let kept=0;
 for(const e of crowd){
  const runner=!g.stage&&Object.hasOwn(SURVIVAL_RUNNERS,e.kind);
  if(kept<limit&&(!runner||!runners.has(e.kind))){
   kept++;
   if(runner)runners.add(e.kind);
   continue;
  }
  e.retreat=g.worldClock+6;e.attackState=null;e.halt=0;e.detour=null;
 }
}
function spawnGroup(pace=wavePace()){
 if(!g.stage&&g.survivalHorde)return;
 const p=g.player,activeRadius=DATA.widthWorld*1.5;
 // Distant ordinary mobs cannot occupy the spawn cap for the current area.
 g.enemies=g.enemies.filter(e=>!e.dead&&(e===g.boss||e.isBoss||DATA.elites[e.kind]||distance(e.x,e.y,p.x,p.y)<=activeRadius));
 const m=Math.max(0,(g.stage?Math.min(g.t,g.stage.bossAt):g.t)/60);
 const row=spawnRow();
 const roster=Object.entries(waveWeights(row[5]));
 const cap=g.boss?bossEscortLimit():Math.min(190,Math.round((row[4]+Math.floor(Math.max(0,m-24)*2))*pace.cap));
 const counts={spore:0,firefly:0,spark:0,moth:0,webcap:0,shardling:0,moonbloom:0};
 const runnerLimit=g.boss?2:g.t<SURVIVAL_RUNNERS.firefly.at?2:g.t<SURVIVAL_RUNNER_PEAK?4:7;
 for(const [kind] of roster)if(CAMPAIGN_MONSTERS[kind])counts[kind]=0;
 const specialLimit=g.boss?3:g.t<600?5:7;
 let alive=0;
 for(const e of g.enemies){if(!isEscort(e))continue;alive++;if(e.kind in counts)counts[e.kind]++;}
 const pack=clamp(Math.round((row[3]+(g.stage&&forestFrenzied()?2:0)+(g.rushUntil>g.t?(g.t<480?1:2):0))*difficulty().spawns*pace.pack),1,22);
 const entries=waveFormation(g.waveIndex++,g.t,pack);
 for(let i=0;i<pack;i++){
  if(alive>=cap){g.metrics.skipped+=pack-i;break;}
  const pool=roster.filter(([kind])=>{
   if(!g.stage&&(ENDLESS_ENEMIES[kind]||SURVIVAL_VISITORS[kind])&&Object.entries(counts).reduce((n,[id,count])=>n+((ENDLESS_ENEMIES[id]||SURVIVAL_VISITORS[id])?count:0),0)>=specialLimit)return false;
   if(!g.stage&&SURVIVAL_RUNNERS[kind]){
    return counts.spark+counts.firefly<runnerLimit&&(!g.boss||counts[kind]<1);
   }
   return counts[kind]===undefined||counts[kind]<(
    SURVIVAL_VISITORS[kind]&&!g.stage?(g.boss?1:SURVIVAL_VISITORS[kind].cap):CAMPAIGN_MONSTERS[kind]?(g.boss?1:CAMPAIGN_MONSTERS[kind].cap+Math.min(2,Math.floor((g.stage.id-1)/12)))
    :ENDLESS_ENEMIES[kind]?(g.boss?1:ENDLESS_ENEMIES[kind].cap):kind==='spark'?Math.min(6,2+Math.floor(m/2)):kind==='moth'?Math.min(8,2+Math.floor(m/3)):Math.min(15,6+Math.floor(m/4)));
  });
  if(!pool.length)break;
  let total=pool.reduce((a,p)=>a+p[1],0),r=rand()*total,type=pool[pool.length-1][0];
  for(const [name,weight] of pool){r-=weight;if(r<0){type=name;break;}}
  const newcomer=!g.stage&&!g.boss&&pool.find(([kind])=>(ENDLESS_ENEMIES[kind]||SURVIVAL_VISITORS[kind]||SURVIVAL_RUNNERS[kind])&&!g.endlessIntroduced.has(kind));
  if(newcomer)type=newcomer[0];
 const at=spawnPoint(entries[i],MD[type]?.r??.5);
  if(!at)continue;
  const visitor=!g.stage&&SURVIVAL_VISITORS[type];
  const e=spawn(type,at,visitor?{...MD[type],hp:visitor.hp}:null);
  if(e){
   alive++;if(type in counts)counts[type]++;
  if(!g.stage&&(ENDLESS_ENEMIES[type]||SURVIVAL_RUNNERS[type]||SURVIVAL_VISITORS[type])&&!g.endlessIntroduced.has(type)){
    g.endlessIntroduced.add(type);
    showToast(`${SURVIVAL_RUNNERS[type]?'빠른 몬스터':'새 몬스터'} · ${MD[type].name}`,2.8);
   }
  }
 }
}
function forestEventEntry(radius=.44){
 const p=g.player,start=rand()*TAU;
 for(let i=0;i<24;i++){
  const angle=start+i*TAU/24;
  const x=p.x+Math.cos(angle)*7.5,y=p.y+Math.sin(angle)*6.0;
  if(x<1||y<1||x>DATA.world-1||y>DATA.world-1||!visible(x,y,-.6)||blockedByTree(x,y,radius))continue;
  return {x,y};
 }
 return null;
}
function updateSurvivalRoster(){
 const rules=TAILSPELL_SURVIVAL_ENCOUNTERS,index=rules.bandIndex(g.t);
 g.loadedSurvivalBands??=new Set();
 for(let n=index;n<=Math.min(index+1,rules.bands.length-1);n++){
  if(g.t<rules.bands[n].at-20||g.loadedSurvivalBands.has(n))continue;
  g.loadedSurvivalBands.add(n);
  for(const id of Object.keys(rules.bands[n].weights)){
   const art=rules.swarms[id]?.art;if(art)loadCampaignCreature(art);
  }
 }
 if(index>(g.survivalBandIndex||0)&&!g.boss){
  g.survivalBandIndex=index;showToast(rules.bands[index].name+'가 나타나기 시작해요.',2.8);
 }
}
function survivalHordePoint(side,offset,r){
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2;
 // A blocked edge skips that member. Never fall back onto the reserved escape side.
 for(let trial=0;trial<16;trial++){
  const across=clamp(offset+range(-.16,.16),-.88,.88)*(side<2?hw-1:hh-1);
  const margin=1.4+trial*.12;
  const x=side<2?c.x+across:c.x+(side===2?-1:1)*(hw+margin);
  const y=side<2?c.y+(side===0?-1:1)*(hh+margin):c.y+across;
  if(x<r||y<r||x>DATA.world-r||y>DATA.world-r||visible(x,y,.4)||distance(x,y,g.player.x,g.player.y)<9||blockedByTerrain(x,y,r))continue;
  return {x,y};
 }
 return null;
}
function alignRaidWarning(){
 const mark=$('raid-warning');
 if(!mark.children?.length)return;
 const origin=mark.getBoundingClientRect().top;
 const xp=$('xp-progress').getBoundingClientRect().bottom;
 const field=canvas.getBoundingClientRect().top;
 mark.style.setProperty('--raid-top',Math.max(xp-origin+4,field-origin+3)+'px');
 mark.style.setProperty('--raid-x',field>xp?'50%':'35%');
}
function raidWarning(sides,kind){
 const mark=$('raid-warning');
 mark.innerHTML=sides.map(side=>`<img data-side="${side}" src="./assets/lobby-icons-v5618/paw.webp" alt="">`).join('');
 if(!sides.length)return;
 alignRaidWarning();
 const direction=sides.length===2?(sides[0]<2?'위아래':'좌우'):['위','아래','왼쪽','오른쪽'][sides[0]];
 return direction+'에서 '+(kind==='stampede'?'빠른 무리':'무리')+'가 다가와요!';
}
function startSurvivalHorde(kind){
 if(g.stage||g.boss||g.survivalHorde||combatRecovering())return false;
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2;
 const available=[c.y-hh,DATA.world-c.y-hh,c.x-hw,DATA.world-c.x-hw].flatMap((space,side)=>space>3?[side]:[]);
 if(!available.length)return false;
 const side=choose(available),opposite=side^1;
 const sides=kind==='flank'&&available.includes(opposite)?[side,opposite]:[side];
 const plan=TAILSPELL_SURVIVAL_ENCOUNTERS.horde(g.t,kind);
 g.pendingHordeRecovery=null;g.recoveryUntil=0;
 g.survivalHorde={...plan,sides,wave:0,nextAt:g.t+plan.warning,ids:new Set()};
 const warning=raidWarning(sides,kind);
 g.survivalHorde.name=warning;
 showToast(warning,2.8);return true;
}
function updateSurvivalHorde(){
 const event=g.survivalHorde;if(!event)return;
 if(g.boss||g.t<g.bossRestUntil){raidWarning([]);if($('toast').textContent===event.name){toastTimer=0;$('toast').classList.add('hidden');}g.survivalHorde=null;g.nextForestEvent=Math.max(g.nextForestEvent,g.t+20);return;}
 if(g.t<event.nextAt)return;
 const alive=g.enemies.filter(isEscort).length;
 const cap=Math.min(190,spawnRow()[4]+event.perWave*2);
 let added=0;
 for(let i=0;i<event.perWave&&alive+added<cap;i++){
  const total=event.roster.reduce((n,[,weight])=>n+weight,0);let roll=rand()*total;
  const kind=(event.roster.find(([,weight])=>(roll-=weight)<0)||event.roster.at(-1))[0];
  const side=event.sides[event.wave%event.sides.length];
  const at=survivalHordePoint(side,(i-(event.perWave-1)/2)*.21,MD[kind].r);if(!at)continue;
  const enemy=spawn(kind,at);if(enemy){enemy.speed*=event.speed;enemy.survivalHorde=true;event.ids.add(enemy.id);added++;}
 }
 event.wave++;event.nextAt=g.t+event.spacing;
 if(event.wave>=event.waves){raidWarning([]);g.pendingHordeRecovery={ids:event.ids,total:event.ids.size,deadline:g.t+18};g.survivalHorde=null;g.nextForestEvent=g.t+range(58,81);}
}
function updateForestEncounter(){
 updateSurvivalRoster();updateSurvivalHorde();
 if(g.survivalHorde)return;
 if(combatRecovering()){g.nextForestEvent=Math.max(g.nextForestEvent,g.recoveryUntil+5);return;}
 if(g.t<g.nextForestEvent)return;
 if(g.boss||g.t<g.bossRestUntil||g.rushUntil>g.t||nextBossEncounter()[1]-g.t<15){g.nextForestEvent=g.t+7;return;}
 if(!g.forestEventBag.length){
  const bag=['horde','flank','thief','frenzy',...(g.t>=480?['stampede']:[])];
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  if(bag[0]===g.lastForestEvent)[bag[0],bag[1]]=[bag[1],bag[0]];
  g.forestEventBag=bag;
 }
 const eventIndex=g.forestEventBag.findIndex(kind=>kind!==g.lastForestEvent&&(kind!=='frenzy'||(g.t>=100&&nextBossEncounter()[1]-g.t>15)));
 if(eventIndex<0){g.nextForestEvent=g.t+7;return;}
 const [event]=g.forestEventBag.splice(eventIndex,1);
 g.lastForestEvent=event;g.nextForestEvent=g.t+range(58,81);
 if(event==='frenzy'){
  g.frenzyStarts=g.worldClock+1.2;g.frenzyUntil=g.frenzyStarts+12;
  showToast('숲의 광포화 · 12초',2.2);return;
 }
 if(event==='thief'){
  const entry=forestEventEntry();
  if(!entry){g.forestEventBag.unshift(event);g.nextForestEvent=g.t+3;return;}
  spawn('thief',entry);showToast('도토리 도둑이 나타났어요!',2.3);return;
 }
 if(!startSurvivalHorde(event))g.nextForestEvent=g.t+7;
}
function enemyBullet(x,y,angle,speed,damage,life=4,label='적 탄환',pattern='normal',sourceId=null){
 const bossDef=sourceId!==null&&sourceId===g.boss?.id?g.boss.bossDef:null;
 if(bossDef){
  const aim=g.boss.action?.aim??atan(g.boss.x,g.boss.y,g.player.x,g.player.y);
  if(Math.cos(angle-aim)<=.12)return;
 }
 const campaignBoss=g.stage&&bossDef;
 const tempo=bossDef?.projectileTempo??1;
 const velocity=speed*tempo*(bossDef?bossPressure():1);
 g.enemyShots.push({x,y,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,
  dmg:damage*(bossDef?.projectileDamage??1)*difficulty().damage,life:life/tempo,
  r:campaignBoss?.225:bossDef?.endless?.21:.18,label,pattern,sourceId,dead:false});
}
function encounterTime(run){
 if(!run)return 0;
 // Keep campaign wave pressure steady once the final duel is scheduled.
 return run.stage?Math.min(run.t,run.stage.bossAt)*1.24:run.t;
}
// Survival only. Rejoin the original spore wave at 150 s, before the first boss.
// [from, until, interval, base pack, live cap, relative roster weights]
const SURVIVAL_SPAWNS=[
 [0,30,1.60,2,20,{green:100}],
 [30,60,1.44,2,36,{green:85,blue:15}],
 [60,90,1.40,3,50,{green:62,blue:22,bramble:10,moth:6}],
 [90,120,1.35,3,60,{green:44,blue:23,bramble:11,moth:8,fat:9}],
 [120,150,1.30,4,66,{green:44,blue:23,bramble:11,moth:8,fat:9}],
 ...DATA.spawns.filter(row=>row[0]>=150)
];
function spawnRow(){
 const time=encounterTime(g);
 const rows=g.stage?DATA.spawns:SURVIVAL_SPAWNS;
 return rows.find(entry=>time>=entry[0]&&time<entry[1])||rows.at(-1);
}
function waveWeights(survivalWeights){
 const stage=g.stage;
 if(!stage){
 const weights=TAILSPELL_SURVIVAL_ENCOUNTERS.weights(g.t,survivalWeights);
  for(const [kind,runner] of Object.entries(SURVIVAL_RUNNERS)){
   if(g.t<runner.at){delete weights[kind];continue;}
   const ramp=clamp((g.t-runner.at)/(SURVIVAL_RUNNER_PEAK-runner.at),0,1);
   weights[kind]=runner.weight+(runner.lateWeight-runner.weight)*ramp;
  }
  for(const [kind,rule] of Object.entries(SURVIVAL_VISITORS)){
   if(g.t>=rule.at)weights[kind]=rule.weight*clamp((g.t-rule.at+30)/120,.25,1);
  }
  if(g.t<ENDLESS_ENEMIES.webcap.at)return weights;
  // Shift part of the late roster toward the new monsters while keeping early mobs in rotation.
  if(weights.green)weights.green*=.65;
  if(weights.blue)weights.blue*=.75;
  for(const [kind,enemy] of Object.entries(ENDLESS_ENEMIES)){
   if(g.t>=enemy.at)weights[kind]=enemy.weight;
  }
  return weights;
 }
 return g.t<80?(stage.openingEnemies??stage.enemies):stage.enemies;
}
function stageBossDefinition(stage,wave=2){
 const templates={crown:DATA.boss,thorn:LATE_BOSSES[0],moon:LATE_BOSSES[1],owl:LATE_BOSSES[2],boar:{art:'root-boar'}};
 const definition=NEMO_CAMPAIGN_BOSSES.definition(stage,wave,templates);
 return {...definition,name:wave<2?stage.scoutTitles[wave]:stage.title};
}
function stageBossTime(stage,index){
 return stage.bossTimes[Math.min(index,2)];
}
function nextBossEncounter(){
 const count=g.bossEncounters;
 if(g.stage)return ['boss',stageBossTime(g.stage,count),stageBossDefinition(g.stage,Math.min(count,2))];
 const {flower,horn}=DATA.elites;
 const def=NEMO_SURVIVAL_BOSSES.definition(count,{flower,horn,crown:DATA.boss,thorn:LATE_BOSSES[0],moon:LATE_BOSSES[1],owl:LATE_BOSSES[2]});
 if(count===0)return ['flower',flower.at,def];
 if(count===1)return ['horn',horn.at,def];
 return ['boss',count===2?480:660+(count-3)*180,def];
}
function updateBossEncounter(dt){
 if(g.boss){
  g.bossTime+=dt;
  const elapsed=g.t-(g.boss.spawnedAt??g.t);
  if(!g.boss.enraged&&elapsed>=(g.stage?.bossEnrageSeconds??75)){
   const boss=g.boss;boss.enraged=true;boss.speed*=1.18;boss.dmg*=1.20;
   boss.specialClock=Math.min(boss.specialClock,.9);burst(boss.x,boss.y,'#e08772',20);
   showToast('제한시간 초과 · 보스의 이동과 탄막이 강해져요!',3.3);
  }
  const boss=g.boss,t=g.worldClock;
  if(!g.stage&&boss.hp<boss.maxHp&&t-(boss.hitLast??t)>=7){
   boss.hp=Math.min(boss.maxHp,boss.hp+boss.maxHp*.0025*dt);
   if(t>=(boss.healFxAt||0)){
    boss.healFxAt=t+1.05;
    g.effects.push({kind:'bossRecover',x:boss.x,y:boss.y-.75,life:.53,max:.53});
   }
  }
  return;
 }
 const count=g.bossEncounters,[kind,at,def]=nextBossEncounter();
 if(g.t<at||g.t<g.bossRestUntil)return;
 const entry=(g.stage?forestEventEntry(def.r):null)||spawnPoint(null,def.r);
 if(!entry)return;
 const boss=spawn(kind,entry,def);
 if(!boss)return;
 g.boss=boss;boss.spawnedAt=g.t;
 if(g.stage){
  g.enemyShots=[];
  g.bossTime=0;
  const player=g.player,healFraction=[.12,.15,.18][count];
  player.hp=Math.min(player.maxHp,player.hp+player.maxHp*healFraction);
  player.healUntil=g.worldClock+.4;
  player.invuln=Math.max(player.invuln,1);
 }
 g.bossEncounters++;
 arrangeBossEscort(boss);
 playSound('boss');
 showToast(`보스 · ${def.name} 등장!`,3.2);
}
function bossPressure(time=g.t){
 return 1.08+.70*(1-Math.exp(-Math.max(0,time)/900));
}
function bossPhase(b){
 const health=b.hp/b.maxHp>.6?0:b.hp/b.maxHp>.25?1:2;
 const elapsed=Math.max(0,g.t-(b.spawnedAt??g.t));
 return Math.max(health,!g.stage&&b.bossDef.endless?Math.min(2,Math.floor(elapsed/60)):0);
}
// Boss moves physically for every attack: no instant position assignment or teleport.
// Phases combine several distinct, telegraphed patterns, never concurrently.
const BOSS_PATTERN_CYCLE=[
 ['dash','ring','fan'],
 ['dash','fan','spiral','ring'],
 ['dash','spiral','fan','ring']
];
const THORN_BARRAGES=[
 {name:'엇갈린 가시벽',windup:.78,volleys:3,interval:.56,color:'thorn-wall'},
 {name:'쌍갈래 협공',windup:.70,volleys:3,interval:.50,color:'thorn-pincer'},
 {name:'회전 가시 왕관',windup:.66,volleys:5,interval:.38,color:'thorn-crown'}
];
const BOSS_GAP=[2.32,1.94,1.52];
function bossDone(b){
 b.action=null;
 const phase=bossPhase(b),barrage=b.bossDef.barrage;
 const gap=Math.max(1.12,BOSS_GAP[phase]-.12*(b.bossDef.tier||0));
 b.specialClock=(b.bossDef.endless?Math.max(.72,gap*.58):barrage?Math.max(1.2,gap*(.98-.11*barrage)):gap)/bossPressure();
}
function bossVolleyGap(b,normal){
 if(b.bossDef.endless)return Math.max(.18,normal*.82/bossPressure()/(b.enraged?1.15:1));
 return Math.max(.18,normal*Math.max(.84,1-.09*(b.bossDef.barrage??0))/bossPressure()/(b.enraged?1.15:1));
}
function campaignDashTravel(b,aim,reach){
 const step=.18,dx=Math.cos(aim),dy=Math.sin(aim);
 for(let length=step;length<reach+step;length+=step){
  const distance=Math.min(length,reach),x=b.x+dx*distance,y=b.y+dy*distance;
  if(x<b.r||y<b.r||x>DATA.world-b.r||y>DATA.world-b.r||blockedByTerrain(x,y,b.r))
   return Math.max(0,length-step);
 }
 return reach;
}
function bossCast(b,kind){
 const ph=bossPhase(b),p=g.player,late=b.bossDef.barrage>=1.55,endless=b.bossDef.endless;
 const special=g.stage?NEMO_CAMPAIGN_BOSSES.start(kind,b,p,ph,NEMO_HURT_Y,bossPressure()):NEMO_SURVIVAL_BOSSES.start(kind,b,p,ph,bossPressure());
 if(special){
  if(special.type==='dash-warn')special.travel=campaignDashTravel(b,special.aim,special.reach);
  b.action=special;return;
 }
 if(kind==='thorn-barrage'){
  const rule=THORN_BARRAGES[ph];
  b.action={type:'thorn-warn',timer:rule.windup,phase:ph,index:0,aim:atan(b.x,b.y,p.x,p.y)};
 }else if(kind===b.bossDef.signature){
  b.action={type:'signature-warn',timer:endless?.52:.78,shotsLeft:(ph===2?4:3)+(late?1:0),index:0,aim:atan(b.x,b.y,p.x,p.y)};
 }else if(kind==='dash'){
  const aim=atan(b.x,b.y,p.x,p.y),reach=clamp(distance(b.x,b.y,p.x,p.y)+1.3,5.5,11.5);
  const travel=campaignDashTravel(b,aim,reach);
  // Give the player time to leave a lane shortened by a wall or obstacle.
  const timer=endless?(ph===2?.52:.64):travel<reach-.20?1.10:ph===2?.79:1.01;
  b.action={type:'dash-warn',timer,aim,travel,remaining:b.bossDef.chargeWake?(ph===2&&late?3:2):ph===2?2:1};
 }else if(kind==='ring'){
  b.action={type:'ring-warn',timer:.75,shotsLeft:(endless||ph!==0?2:1)+(late?1:0),rotation:rand()*TAU,aim:atan(b.x,b.y,p.x,p.y),gap:atan(b.x,b.y,p.x,p.y)};
 }else if(kind==='fan'){
  b.action={type:'fan-warn',timer:.75,shotsLeft:ph+1+(endless||late?1:0),aim:atan(b.x,b.y,p.x,p.y)};
 }else{
  b.action={type:'spiral-warn',timer:.78,shotsLeft:(ph===2?6:4)+(late?1:0),aim:atan(b.x,b.y,p.x,p.y),rotation:rand()*TAU};
 }
}
function bossRing(b,phase,rot,gap){
 const barrage=b.bossDef.barrage??0;
 const count=[12,16,18][phase]+Math.round(barrage*5)+(b.bossDef.endless?4:0)+2*Math.floor((bossPressure()-1)*3);
 const safe=barrage?Math.max(3,Math.ceil(count*.17)):phase===2?2:3;
 const offset=barrage?Math.round((gap-rot)*count/TAU-(safe-1)/2):Math.floor(rand()*count);
 for(let i=0;i<count;i++){
  const around=((i-offset)%count+count)%count;
  if(around<safe)continue;
  enemyBullet(b.x,b.y,rot+TAU*i/count,[2.8,3.05,3.3][phase]+barrage*.22,10,5,b.bossDef.name+' 고리탄','ring',b.id);
 }
 burst(b.x,b.y,'#ffb2da',9);
}
function bossFan(b,phase,aim){
 const barrage=b.bossDef.barrage??0;
 if(!barrage)aim=atan(b.x,b.y,g.player.x,g.player.y);
 const n=[5,7,9][phase]+2*Math.round(barrage)+(b.bossDef.endless?2:0)+2*Math.floor((bossPressure()-1)*3);
 const spread=[.92,1.10,1.24][phase]+barrage*.13;
 for(let i=0;i<n;i++)enemyBullet(b.x,b.y,aim+(i-(n-1)/2)*spread/(n-1),[3.3,3.6,3.9][phase]+barrage*.24,10,4.7,b.bossDef.name+' 부채꼴탄','fan',b.id);
 burst(b.x,b.y,'#ff9fbc',6);
}
function bossSpiral(b,phase,rotation){
 const barrage=b.bossDef.barrage??0,n=(phase===2?8:7)+Math.round(barrage*2);
 for(let i=0;i<n;i++)enemyBullet(b.x,b.y,rotation+i*TAU/n,[2.8,3.1,3.25][phase]+barrage*.18,10,5,b.bossDef.name+' 회전탄','spiral',b.id);
 burst(b.x,b.y,'#edb3ff',5);
}
function bossSignature(b,a,phase){
 const def=b.bossDef,tier=def.tier,damage=11+tier*1.5,label=def.name+' 탄막';
 if(def.signature==='hedge'){
  const wide=def.barrage>=1.55&&def.art==='thorn-guardian',width=wide?4:3;
  const gap=(a.index*2+1)%(width*2-1)-(width-1);
  for(let lane=-width;lane<=width;lane++){
   if(lane===gap||lane===gap+1)continue;
   const x=b.x-Math.sin(a.aim)*lane*.73,y=b.y+Math.cos(a.aim)*lane*.73;
   enemyBullet(x,y,a.aim,3.2+phase*.21,damage,5,label,'moth',b.id);
  }
 }else if(def.signature==='cross'){
  const angle=a.aim+a.index*.34;
  for(let arm=0;arm<4;arm++)for(const offset of [-.10,.10]){
   enemyBullet(b.x,b.y,angle+arm*TAU/4+offset,3.5+phase*.24,damage,5,label,'spiral',b.id);
  }
 }else{
  const axis=a.aim+(def.barrage?(a.index%2?.47:-.47):a.index%2?Math.PI:.20),count=phase===2?11:9;
  for(let i=0;i<count;i++){
   if(i===2||i===3)continue;
   enemyBullet(b.x,b.y,axis+(i/(count-1)-.5)*1.98,4.1+phase*.23,damage,4.5,label,'fan',b.id);
  }
 }
 burst(b.x,b.y,tier===1?'#efd58b':tier===2?'#e0ccf4':'#bcdaf0',8);
}
function thornVolley(b,a){
 const rule=THORN_BARRAGES[a.phase],normal=a.aim+Math.PI/2;
 const shot=(offset,angle,speed,damage)=>{
  const x=b.x+Math.cos(normal)*offset,y=b.y+Math.sin(normal)*offset;
  enemyBullet(x,y,angle,speed,damage,4.4,rule.name,rule.color,b.id);
 };
 if(a.phase===0){
  // The open corridor moves from one side to the other on successive walls.
  const gap=[-2,0,2][a.index];
  for(let lane=-4;lane<=4;lane++){
   if(Math.abs(lane-gap)<=1)continue;
   shot(lane*.86,a.aim,2.95+a.index*.15,8);
  }
 }else if(a.phase===1){
  // Two banks fire inward. The crossing moves farther from the boss each volley.
  const converge=[.52,.43,.35][a.index];
  for(const side of [-1,1]){
   for(const spread of [-.18,0,.18]){
    shot(side*1.53,a.aim-side*converge+spread,3.3,8);
   }
  }
 }else{
  // Opposite open corridors rotate in small steps, leaving room to follow a gap.
  const turn=a.aim+a.index*Math.PI/15;
  for(let lane=2;lane<=13;lane++){
   if(lane>=6&&lane<=9)continue;
   shot(0,turn+lane*TAU/16,2.85+a.index*.13,9);
  }
 }
 burst(b.x,b.y,'#dab2e2',7);
}
function pathHitsNemo(oldX,oldY,x,y,radius){
 const p=g.player,py=p.y+NEMO_HURT_Y,dx=x-oldX,dy=y-oldY,segment=dx*dx+dy*dy;
 const t=segment>1e-9?clamp(((p.x-oldX)*dx+(py-oldY)*dy)/segment,0,1):0;
 return distance(oldX+dx*t,oldY+dy*t,p.x,py)<radius+NEMO_HURT_RADIUS;
}
function bossDashCollision(b,oldX,oldY){
 if(!pathHitsNemo(oldX,oldY,b.x,b.y,b.r-.08))return;
 const damage=g.stage?Math.min(g.player.maxHp*.40,b.bossDef.dmg*1.08*difficulty().damage):Math.min(g.player.maxHp*.46,b.dmg*1.35);
 damagePlayer(damage,b.bossDef.name+' 돌진');
}
function bossUpdate(b,dt){
 const ph=bossPhase(b),p=g.player;
 if(b.bossDef.endless&&!visible(b.x,b.y,0)&&b.action?.type!=='dash-run'){
  // Close distance physically, through the same obstacle routes as normal pursuit.
  // Attacks are cancelled outside the viewport, so no unseen volley enters play.
  b.action=null;b.specialClock=Math.max(.35,b.specialClock);
  const playerSpeed=p.speed*(1+scaledPassive('shoes')+.10*(g.blessings?.breeze||0));
  chase(b,dt,Math.max(1,playerSpeed*1.18/b.speed));
  return;
 }
 if(b.action){
  const a=b.action;
  if(a.type==='campaign-warn'||a.type==='campaign-fire'){
   NEMO_CAMPAIGN_BOSSES.advance(a,dt,(...args)=>enemyBullet(...args,b.id),()=>bossDone(b));
   return;
  }
  if(a.type==='survival-warn'||a.type==='survival-fire'){
   NEMO_SURVIVAL_BOSSES.advance(a,dt,(...args)=>enemyBullet(...args,b.id),()=>bossDone(b));
   return;
  }
  a.timer-=dt;
  if(a.type==='dash-warn'){
   if(a.timer<=0){a.type='dash-run';a.timer=0;a.left=a.travel;a.speed=([8.6,10,11.4][ph]+.38*(b.bossDef.tier||0))*(b.bossDef.endless?1.20:1);burst(b.x,b.y,'#f9a1d5',8);}
  }else if(a.type==='dash-run'){
   const oldX=b.x,oldY=b.y,moved=Math.min(a.left,a.speed*dt);
   b.x=clamp(b.x+Math.cos(a.aim)*moved,b.r,DATA.world-b.r);
   b.y=clamp(b.y+Math.sin(a.aim)*moved,b.r,DATA.world-b.r);
   a.left-=distance(oldX,oldY,b.x,b.y);
   bossDashCollision(b,oldX,oldY);
   if(a.left<.09||distance(oldX,oldY,b.x,b.y)<moved*.8){
    if(b.bossDef.chargeWake){
     for(const side of [-1,1])for(let i=-1;i<=1;i++)
      enemyBullet(b.x,b.y,a.aim+side*Math.PI/2+i*.22,3.1+ph*.23,8,3.6,b.bossDef.name+' 돌진 여파','moth',b.id);
    }
    a.remaining--;
    if(a.remaining>0){
     a.type='dash-warn';
     a.aim=atan(b.x,b.y,p.x,p.y);
     const reach=clamp(distance(b.x,b.y,p.x,p.y)+.8,4.8,9);
     a.travel=campaignDashTravel(b,a.aim,reach);
     a.timer=b.bossDef.endless?.43:a.travel<reach-.20?1.10:.77;
    }else if(a.followup&&visible(b.x,b.y,0)){
     const next=NEMO_SURVIVAL_BOSSES.start(a.followup,b,p,ph,bossPressure());
     b.action=next;
    }else{
     if(g.stage&&b.bossDef.final&&b.bossDef.form==='crown'&&ph>0){
      bossRing(b,ph,a.aim,atan(b.x,b.y,p.x,p.y));
     }
     a.type='recover';a.timer=.44;
    }
   }
  }else if(a.type==='thorn-warn'||a.type==='thorn-fire'){
   if(a.timer<=0){
    thornVolley(b,a);
    const rule=THORN_BARRAGES[a.phase];
    a.index++;
    if(a.index>=rule.volleys)bossDone(b);
    else{a.type='thorn-fire';a.timer=rule.interval;}
   }
  }else if(a.type==='signature-warn'||a.type==='signature-fire'){
   if(a.timer<=0){bossSignature(b,a,ph);a.index++;a.shotsLeft--;
    if(a.shotsLeft>0){a.type='signature-fire';a.timer=bossVolleyGap(b,.56-(b.bossDef.tier||0)*.045);}else bossDone(b);}
  }else if(a.type==='recover'){
   if(a.timer<=0)bossDone(b);
  }else if(a.type==='ring-warn'||a.type==='ring-fire'){
   if(a.timer<=0){bossRing(b,ph,a.rotation,a.gap);a.shotsLeft--;a.rotation+=Math.PI/(ph===2?9:12);
    if(a.shotsLeft>0){a.type='ring-fire';a.timer=bossVolleyGap(b,.62);}else bossDone(b);}
  }else if(a.type==='fan-warn'||a.type==='fan-fire'){
   if(a.timer<=0){bossFan(b,ph,a.aim);a.shotsLeft--;
    if(a.shotsLeft>0){
     if(b.bossDef.barrage){
      const turn=atan(b.x,b.y,p.x,p.y)-a.aim;
      a.aim+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.42,.42);
     }
     a.type='fan-fire';a.timer=bossVolleyGap(b,.55);
    }else bossDone(b);}
  }else if(a.type==='spiral-warn'||a.type==='spiral-fire'){
   if(a.timer<=0){bossSpiral(b,ph,a.rotation);a.shotsLeft--;a.rotation+=.32;
    if(a.shotsLeft>0){a.type='spiral-fire';a.timer=bossVolleyGap(b,.33);}else bossDone(b);}
  }
 }else{
  b.specialClock-=dt*(b.enraged?1.25:1);
  if(b.specialClock<=0&&((!g.stage&&!b.bossDef.endless)||visible(b.x,b.y,0))){
   const thorn=b.bossDef.endless&&b.bossDef.art==='thorn-guardian';
   const cycle=b.bossDef.cycles?.[ph]??(thorn?['thorn-barrage','dash']
    :b.bossDef.signature?[b.bossDef.signature,...BOSS_PATTERN_CYCLE[ph]]:BOSS_PATTERN_CYCLE[ph]);
   if(b.bossDef.cycles&&b.patternPhase!==ph){b.patternPhase=ph;b.patternIndex=0;}
   if(b.patternBagPhase!==ph||!b.patternBag?.length){
    b.patternBag=[...cycle];
    b.patternBagPhase=ph;
   }
   const candidates=b.patternBag.filter(kind=>kind!==b.previousPattern);
   const next=choose(candidates.length?candidates:b.patternBag);
   b.patternBag.splice(b.patternBag.indexOf(next),1);
   b.previousPattern=next;
   bossCast(b,next);
  }
 }
 // Chase between patterns; avoid moving the caster during special attacks.
 if(!b.action){
  chase(b,dt);
 }
}
function terrainBetween(landmark,x,y,tx,ty,r){
 const rx=landmark.rx+r*.65,ry=landmark.ry+r*.65;
 const ox=(x-landmark.x)/rx,oy=(y-landmark.y)/ry;
 const dx=(tx-x)/rx,dy=(ty-y)/ry;
 const t=clamp(-(ox*dx+oy*dy)/(dx*dx+dy*dy||1),0,1);
 return (ox+t*dx)**2+(oy+t*dy)**2<1;
}
function chase(e,dt,scale=1){
 const p=g.player,dx=p.x-e.x,dy=p.y-e.y,L=len(dx,dy)||1;
 const step=e.speed*statusReady(e)*dt*scale;
 if(scale>0&&g.map.arenaTerrain&&NEMO_PURSUIT.advance(g.map,e,p,step,g.worldClock,DATA.world))return;
 const x=clamp(e.x+dx/L*step,e.r,DATA.world-e.r),y=clamp(e.y+dy/L*step,e.r,DATA.world-e.r);
 if(e.detour&&(scale<0||!terrainBetween(e.detour,e.x,e.y,p.x,p.y,e.r)))e.detour=null;
 const obstacle=e.detour||terrainAt(x,y,e.r);
 if(!obstacle){e.x=x;e.y=y;return;}
 const ox=e.x-obstacle.x,oy=e.y-obstacle.y;
 const rx=obstacle.rx+e.r*.65,ry=obstacle.ry+e.r*.65;
 const ax=-oy/(ry**2),ay=ox/(rx**2),length=len(ax,ay)||1;
 if(e.detour!==obstacle){
  e.detour=obstacle;
  const score=(dx*ax+dy*ay)*Math.sign(scale);
  e.detourSide=Math.abs(score)<.01?(e.id%2?1:-1):Math.sign(score);
 }
 const travel=Math.abs(step)*e.detourSide;
 const tx=clamp(e.x+ax/length*travel,e.r,DATA.world-e.r),ty=clamp(e.y+ay/length*travel,e.r,DATA.world-e.r);
 if(!blockedByTerrain(tx,ty,e.r)){e.x=tx;e.y=ty;}
 else if(g.map.layeredWorld){
  // A connected wall can have several footprints. Step slightly outward from
  // a blocked tangent instead of freezing at the join of two wall sections.
  const heading=Math.atan2(ay*travel,ax*travel),stride=Math.abs(travel);
  for(const turn of [.35,-.35,.7,-.7,1.1,-1.1,1.5,-1.5]){
   const nx=clamp(e.x+Math.cos(heading+turn)*stride,e.r,DATA.world-e.r),ny=clamp(e.y+Math.sin(heading+turn)*stride,e.r,DATA.world-e.r);
   if(!blockedByTerrain(nx,ny,e.r)){e.x=nx;e.y=ny;break;}
  }
 }
}
function moveForestSpecial(e,angle,dt,pace=1){
 const step=e.speed*statusReady(e)*dt*pace;
 for(const offset of [0,.72,-.72,1.50,-1.50,2.35,-2.35]){
  const x=clamp(e.x+Math.cos(angle+offset)*step,e.r,DATA.world-e.r);
  const y=clamp(e.y+Math.sin(angle+offset)*step,e.r,DATA.world-e.r);
  if(distance(e.x,e.y,x,y)<step*.45||blockedByTerrain(x,y,e.r))continue;
  e.x=x;e.y=y;return;
 }
}
function updateMonsters(dt){
 updateSwarmSupport();
 for(const e of g.enemies){
  if(e.dead)continue;
  applyEnemyPush(e,dt);
  const oldX=e.x,oldY=e.y;
  updateMonster(e,dt);
  const dx=e.x-oldX,dy=e.y-oldY,travel=Math.hypot(dx,dy);
  const art=e.bossDef?.art??e.swarmArt??e.kind,stride=ENEMY_STRIDE_LENGTH[art]??.94;
  e.stride=((e.stride??e.phase/TAU)+travel/stride)%1;
  e.gait=(e.gait||0)+(clamp(travel/dt/.75,0,1)-(e.gait||0))*(-Math.expm1(-19*dt));
  updateEnemyFacing(e,dx,dy,travel/dt);
  if(e.isBoss&&art==='moonwing-queen')NEMO_MOTH_FLIGHT.advance(e,dt,dx,dy);
  if(screen!=='playing')return;
 }
}
function isEnemyCharge(type){
 return type==='dash-run'||type==='dashing'||type==='campaign-dash'||type==='campaign-leap';
}
function updateEnemyFacing(e,dx,dy,speed){
 const action=e.action??e.attackState;
 const charging=isEnemyCharge(action?.type);
 const aimed=Number.isFinite(action?.aim);
 if(aimed&&(!charging||speed<.18)){
  e.moveDirection=faceFromAngle(action.aim);
 }else if(speed>=.18){
  const heading=Math.atan2(dy,dx);
  const prev=DIRECTIONS.indexOf(e.moveDirection)*OCTANT;
  const diff=Math.atan2(Math.sin(heading-prev),Math.cos(heading-prev));
  // Keep the current sector across small deviations from crowd steering.
  if(!e.moveDirection||Math.abs(diff)>OCTANT*.60)e.moveDirection=faceFromAngle(heading);
 }
}
function updateSwarmSupport(){
 if(g.t<(g.supportRefreshAt||0))return;
 g.supportRefreshAt=g.t+.35;
 const leaders=g.enemies.filter(e=>!e.dead&&!e.retreat&&e.conductor).slice(0,TAILSPELL_BATTLE_FLOW.maxConductors);
 for(const e of g.enemies){
  if(e.dead||e.retreat||e.isBoss||!e.swarmRole||e.conductor)continue;
  e.supportSource=leaders.find(leader=>distance(e.x,e.y,leader.x,leader.y)<=TAILSPELL_BATTLE_FLOW.supportRange)||null;
  e.supportUntil=g.t+.45;
 }
}
function updateSwarmMonster(e,dt){
 const p=g.player,d=distance(e.x,e.y,p.x,p.y),toward=atan(e.x,e.y,p.x,p.y),role=e.swarmRole;
 if(e.halt>0){e.halt-=dt;return;}
 if(role==='interceptor'&&d>3.2&&d<9){
  const vx=p.velocityX||0,vy=p.velocityY||0,lead=Math.min(.55,2/Math.max(1,len(vx,vy)));
  const aim=atan(e.x,e.y,p.x+vx*lead,p.y+vy*lead);
  moveForestSpecial(e,aim,dt);
 }else if(role==='flanker'&&d>3&&d<10){
  moveForestSpecial(e,toward+(e.id%2?1:-1)*.57,dt);
 }else if(e.conductor&&d<3.1){
  moveForestSpecial(e,toward+Math.PI/2*(e.id%2?1:-1),dt,.75);
 }else if(role==='blocker'&&d>2.2&&d<6){
  moveForestSpecial(e,toward+Math.sin(e.phase)*.24,dt,.84);
 }else chase(e,dt);
 if(pathHitsNemo(e.x,e.y,e.x,e.y,e.r-.1))damagePlayer(e.dmg,`${e.kind} 접촉`);
}
function updateMonster(e,dt){
 e.flash=Math.max(0,e.flash-dt);
 if(!e.isBoss&&e.kind!=='boss'&&(e.frozenUntil||0)>g.worldClock)return;
 if(e.retreat){
  if(g.worldClock>=e.retreat||!visible(e.x,e.y,1.4)){e.dead=true;return;}
  const away=atan(g.player.x,g.player.y,e.x,e.y);
  moveForestSpecial(e,away,dt,Math.max(1,2.45/e.speed));return;
 }
 if(e.kind==='thief'){
  if(g.worldClock>=e.escapeAt){e.dead=true;return;}
  const p=g.player,away=atan(p.x,p.y,e.x,e.y),weave=Math.sin(g.worldClock*2.4+e.phase)*.64;
  moveForestSpecial(e,away+weave,dt);return;
 }
 if(e.isBoss){bossUpdate(e,dt);return;}
 if(CAMPAIGN_MONSTERS[e.kind]){updateCampaignMonster(e,dt);return;}
 if(e.swarmRole){updateSwarmMonster(e,dt);return;}
 if(e.halt>0){e.halt-=dt;}
 else if(e.attackState){let a=e.attackState;a.t-=dt;
  if(a.type==='endless-warn'&&a.t<=0){
   castEndlessAttack(e,a);
   e.attackState=null;
  }
  if(a.type==='moth-warn'&&a.t<=0){
   for(const offset of [-.36,0,.36])enemyBullet(e.x,e.y,a.aim+offset,3.15,6,4,'달가루 나방 탄환','moth');
   e.attackState=null;
  }
  if(a.type==='spore'&&a.t<=0){enemyBullet(e.x,e.y,a.aim,2.5,8,4,'포자 버섯 탄환');e.attackState=null;}
  else if(a.type==='flower'&&a.t<=0){
   const count=a.echo?5:7;
   for(let i=0;i<count;i++)enemyBullet(e.x,e.y,a.aim+i*TAU/count,2.48,a.echo?8:11,4.8,'꽃모자 버섯 탄막',a.echo?'moth':'ring',e.id);
   e.attackState=a.echo?null:{type:'flower',t:.46,aim:a.aim+.44,echo:true};
  }
  else if(a.type==='dash-warn'&&a.t<=0){
   e.attackState={type:'dashing',t:e.kind==='firefly'?.60:.68,aim:a.aim,followup:a.followup};
  }
  else if(a.type==='dashing'){
   const horn=e.kind==='horn',speed=(horn?6.25:6)*enemyPace();
   const x=clamp(e.x+Math.cos(a.aim)*speed*dt,e.r,DATA.world-e.r);
   const y=clamp(e.y+Math.sin(a.aim)*speed*dt,e.r,DATA.world-e.r);
   if(horn&&blockedByTerrain(x,y,e.r))a.t=0;
   else{e.x=x;e.y=y;}
   if(a.t<=0){
    if(horn&&!a.followup){
     e.attackState={type:'dash-warn',t:.56,aim:atan(e.x,e.y,g.player.x,g.player.y),followup:true};
    }else{e.attackState=null;if(horn)e.halt=.78;}
   }
  }
 }else if(ENDLESS_ENEMIES[e.kind]){
  updateEndlessMonster(e,dt);
 }else if(e.kind==='moth'){
  const p=g.player,d=distance(e.x,e.y,p.x,p.y),toward=atan(e.x,e.y,p.x,p.y);
  const angle=d>7?toward+.28:d<4.6?toward+Math.PI:toward+(e.id%2?1:-1)*Math.PI/2;
  moveForestSpecial(e,angle,dt);
  e.patternTimer-=dt;
  if(e.patternTimer<=0&&d<=9&&visible(e.x,e.y,-.3)){e.patternTimer=range(3.3,4.0);e.attackState={type:'moth-warn',t:.60,aim:toward};}
 }else if(e.kind==='spore'){
  let d=distance(e.x,e.y,g.player.x,g.player.y);
  if(d>6)chase(e,dt);else if(d<4)chase(e,dt,-1);e.patternTimer-=dt;
  if(e.patternTimer<=0&&d<=9&&visible(e.x,e.y,-.3)){
   e.patternTimer=2.8;e.attackState={type:'spore',t:.6,aim:atan(e.x,e.y,g.player.x,g.player.y)};
  }
 }else{
  if(e.kind==='spark'){
   const p=g.player,t=g.worldClock,d=distance(e.x,e.y,p.x,p.y);
   if(t>=e.sprintReady&&d<9.3){
    e.sprintUntil=t+.89;e.sprintReady=e.sprintUntil+range(1.7,2.3);
    burst(e.x,e.y,'#e5c9ec',4);
   }
   const sprinting=(e.sprintUntil||0)>t;
   const toward=atan(e.x,e.y,p.x,p.y);
   const sway=Math.sin(t*(sprinting?5.2:2.9)+e.phase)*(sprinting?.24:.47);
   moveForestSpecial(e,toward+sway,dt,sprinting?1.40:.64);
  }else chase(e,dt);
  e.patternTimer-=dt;
  if((e.kind==='firefly'||e.kind==='horn')&&e.patternTimer<=0&&visible(e.x,e.y,0)&&distance(e.x,e.y,g.player.x,g.player.y)<8){
   e.patternTimer=e.kind==='firefly'?4:5;
   e.attackState={type:'dash-warn',t:e.kind==='firefly'?.8:1,aim:atan(e.x,e.y,g.player.x,g.player.y)};
  }
  if(e.kind==='flower'&&e.patternTimer<=0){e.patternTimer=4.6;e.attackState={type:'flower',t:.92,aim:atan(e.x,e.y,g.player.x,g.player.y)};}
 }
 const collision=pathHitsNemo(e.x,e.y,e.x,e.y,e.r-.1);
 if(collision){let amount=e.dmg;
  if(ENEMY_MOTION_KINDS.has(e.kind)&&g.player.invuln<=0)e.attackArtUntil=g.worldClock+.18;
  if(e.attackState?.type==='dashing'){
   amount=e.kind==='firefly'&&!g.stage?Math.min(g.player.maxHp*.60,e.dmg*1.25):e.kind==='horn'?21:12;
  }
  damagePlayer(amount,`${e.kind} 접촉`);
 }
}
function updateEndlessMonster(e,dt){
 const rule=ENDLESS_ENEMIES[e.kind],p=g.player,d=distance(e.x,e.y,p.x,p.y);
 if(d>rule.range*.7)chase(e,dt);
 else if(d<rule.range*.40)chase(e,dt,-.7);
 e.patternTimer-=dt;
 if(e.patternTimer>0||d>rule.range||d<2.4||!visible(e.x,e.y,.5))return;
 e.patternTimer=rule.rest+range(0,.8);
 const aim=atan(e.x,e.y,p.x,p.y);
 e.attackState={type:'endless-warn',t:rule.windup,aim};
}
function castEndlessAttack(e,attack){
 if(e.kind==='webcap'){
  // Aim locks before the wind-up; never create damage beneath the player.
  if(distance(e.x,e.y,g.player.x,g.player.y)<2.4)return;
  for(const offset of [-.34,0,.34])enemyBullet(e.x,e.y,attack.aim+offset,2.85,8,3.6,'안개갓 버섯 포자탄','petal',e.id);
  return;
 }
 const late=g.t>=1200;
 if(e.kind==='shardling'){
  const spread=late?[-.56,-.28,0,.28,.56]:[-.51,-.17,.17,.51];
  for(const offset of spread)enemyBullet(e.x,e.y,attack.aim+offset,3.55,7,3.8,'수정등 딱정벌레 파편','shard',e.id);
  return;
 }
 const count=late?13:11;
 // Keep three adjacent lanes open toward the player when the wind-up starts.
 for(let lane=2;lane<count-1;lane++){
  enemyBullet(e.x,e.y,attack.aim+lane*TAU/count,2.95,8,4.3,'밤꽃 정령 꽃잎탄','petal',e.id);
 }
}
function nearbyTargets(p,range){
 return g.enemies.filter(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,p.x,p.y)<=range);
}
function crowdedTarget(p,range,radius,beamWidth=0){
 const targets=nearbyTargets(p,range);
 targets.sort((a,b)=>distance(p.x,p.y,a.x,a.y)-distance(p.x,p.y,b.x,b.y));
 let best=targets[0]||null,bestScore=0;
 for(const candidate of targets.slice(0,16)){
  const angle=atan(p.x,p.y,candidate.x,candidate.y),nx=Math.cos(angle),ny=Math.sin(angle);
  let score=0;
  for(const e of targets){
   if(beamWidth){
    const x=e.x-p.x,y=e.y-p.y,along=x*nx+y*ny;
    if(along>=0&&along<=range+e.r&&Math.abs(x*ny-y*nx)<=beamWidth*.5+e.r)score++;
   }else if(distance(candidate.x,candidate.y,e.x,e.y)<=radius+e.r)score++;
  }
  if(score>bestScore){bestScore=score;best=candidate;}
 }
 return best;
}
function placeSeedTrap(p,w,d){
 if(fullyAwakened('seed'))return plantSeedGarden(p,w,d);
 // The first bloom adds a trail while retaining the original traps.
 const direction=DIRECTIONS.indexOf(p.direction)*Math.PI/4;
 const target=p.moving?null:targetNearest(p.x,p.y,d.range);
 if(!p.moving&&!target)return false;
 const px=clamp(target?.x??p.x-Math.cos(direction)*.92,.4,DATA.world-.4);
 const py=clamp(target?.y??p.y-Math.sin(direction)*.92,.4,DATA.world-.4);
 const live=g.traps.filter(z=>!z.dead&&!z.mini);
 if(blockedByTerrain(px,py,.16)||live.some(z=>distance(px,py,z.x,z.y)<.95))return false;
 const max=w.lv>=4?4:3,r=weaponReach('seed',w);
 const origin=castFromWand(p,atan(p.x,p.y,px,py));
 g.traps.push({x:px,y:py,r,trigger:.80*(w.evo===1?1.4:1),damage:wpBase('seed',d.coef)*1.30,life:9,armed:.27,mini:false,dead:false,phase:range(0,TAU)});
 if(live.length>=max)live[0].dead=true;
 wandLink(origin,{x:px,y:py},'#f2c5dc');g.effects.push({kind:'seedPlace',x:px,y:py,r:.6,life:.35,max:.35});
 return true;
}
function plantSeedGarden(p,w,d){
 const rule=TAILSPELL_SEED_BLOOM,capacity=rule.maxBuds-g.zones.filter(z=>z.kind==='seedBud'&&z.remain>0).length;
 if(capacity<=0)return false;
 const r=weaponReach('seed',w),centers=[],hit=new Set();
 const enemies=g.enemies.filter(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,p.x,p.y)<=d.range)
  .sort((a,b)=>distance(a.x,a.y,p.x,p.y)-distance(b.x,b.y,p.x,p.y));
 for(const e of enemies){
  if(centers.some(z=>distance(z.x,z.y,e.x,e.y)<r*1.15)||blockedByTerrain(e.x,e.y,.16))continue;
  centers.push({x:e.x,y:e.y,id:e.id});if(centers.length===Math.min(3,capacity))break;
 }
 if(!centers.length)return false;
 const damage=wpBase('seed',d.coef)*rule.primaryPower,splashDamage=wpBase('seed',d.coef)*rule.splashPower;
 const primary=new Set(centers.map(e=>e.id)),cue={played:false,hit:false};
 const metrics=g.metrics.seedGarden??={casts:0,blooms:0,hitVolleys:0,targets:0,primaryHits:0};metrics.casts++;
 for(const {x,y} of centers){
  g.zones.push({kind:'seedBud',weapon:'seed',x,y,r,remain:rule.delay,growTime:rule.delay,damage,splashDamage,hit,primary,cue,id:g.n++});
  g.effects.push({kind:'seedPlace',x,y,r:.75,life:.35,max:.35});
 }
 const origin=castFromWand(p,atan(p.x,p.y,centers[0].x,centers[0].y));wandLink(origin,centers[0],'#f2c5dc');
 return true;
}
function ringBell(p,w,d){
 const r=weaponReach('bell',w),power=wpBase('bell',d.coef),stage=weaponStage(w),x=p.x,y=p.y;
 let budget=stage===2?3:stage===1?1:0;
 function pulse(scale,echo,radiusScale=1){
  const radius=r*radiusScale;
  g.effects.push({kind:'bellWave',x,y,r:radius,echo,awakened:stage>0,life:.78,max:.78});
  for(const e of g.enemies){
   if(e.dead||distance(e.x,e.y,x,y)>radius+e.r)continue;
   deal(e,power*scale,'bell',{critAllowed:!echo});
   if(stage&&!e.isBoss&&e.kind!=='boss')knock(e,atan(x,y,e.x,e.y),echo?.15:stage===2?.38:.25);
  }
  if(budget>0){
   const bullets=g.enemyShots.filter(b=>!b.dead&&distance(b.x,b.y,x,y)<=radius+b.r).sort((a,b)=>distance(a.x,a.y,x,y)-distance(b.x,b.y,x,y));
   for(const bullet of bullets.slice(0,Math.min(budget,echo?1:stage===2?2:1))){bullet.dead=true;budget--;burstAwakening('bell',bullet.x,bullet.y,.30);}
  }
 }
 pulse(1,false,stage===2?1/1.35:1);if(stage===2){schedule(.24,()=>pulse(.45,true,1.18/1.35));schedule(.48,()=>pulse(.30,true));}return true;
}
function bookFamiliarInterval(w){return cooldown('book',w)*(w.evo===0?.40:.46);}
function bookFamiliarDamage(w){
 // Convert extra-fairy upgrades into damage while keeping shared weapon and passive scaling.
 const concentration=(1.65+.34*w.up[0])/.85**w.up[0];
 return weaponPower('book',W.book.coef,w)*concentration*(w.evo===0?1.20:1);
}
function updateBookFamiliar(dt){
 const f=g.bookFamiliar;
 if(!f)return;
 const p=g.player,w=g.weapons.book,reach=W.book.range;
 f.wait=Math.max(0,f.wait-dt*rageRate()*moveCastRate());
 const inReach=e=>distance(p.x,p.y,e.x,e.y)<reach;
 let target=g.enemies.find(e=>e.id===f.target&&!e.dead&&!e.retreat&&inReach(e));
 if(!target||target.id===f.lastHit){
  target=targetNearest(f.x,f.y,reach*2,new Set([f.lastHit]),inReach)||
   targetNearest(f.x,f.y,reach*2,new Set(),inReach);
 }
 f.target=target?.id??null;
 let x=p.x-.74*p.face,y=p.y-.87+Math.sin(g.worldClock*4)*.12;
 if(target){
  x=target.x;y=target.y;
  if(f.wait>0){
   const angle=g.worldClock*5;
   const radius=target.r+.78;
   x+=Math.cos(angle)*radius;
   y+=Math.sin(angle)*radius;
  }
 }
 const gap=distance(f.x,f.y,x,y);
 if(gap>.02)f.artAngle=Math.atan2(y-f.y,x-f.x);
 const speed=target?24*spellTravelRate():Math.max(3,p.speed+gap*2);
 const t=gap>0?Math.min(1,dt*speed/gap):0;
 f.x=clamp(f.x+(x-f.x)*t,0,DATA.world);
 f.y=clamp(f.y+(y-f.y)*t,0,DATA.world);
 if(target&&f.wait===0&&distance(f.x,f.y,target.x,target.y)<=target.r+.32){
  f.lastHit=target.id;
  f.target=null;
  f.wait=bookFamiliarInterval(w);
  deal(target,bookFamiliarDamage(w),'book');
 }
}
function fireCannon(p,w,d){
 const target=targetNearest(p.x,p.y,d.range);if(!target)return false;
 p.cannonRecoil=.18;
 const angleToTarget=atan(p.x,p.y,target.x,target.y);
 p.castDuration=NEMO_CAST/spellTravelRate();p.castTimer=p.castDuration;
 p.castFacing=faceFromAngle(angleToTarget);p.castAngle=angleToTarget;
 const origin=wandOrigin(p),aim=atan(origin.x,origin.y,target.x,target.y);
 const count=starShotCount(w,'cannon'),damage=wpBase('cannon',d.coef),volleyHits=new Set(),splashHits=new Set();
 for(let i=0;i<count;i++){
  const angle=aim+[0,-.16,.16][i];
  g.shots.push({kind:'cannon',weapon:'cannon',x:origin.x,y:origin.y,vx:Math.cos(angle)*12,vy:Math.sin(angle)*12,speed:12,life:1.3,r:fullyAwakened('cannon')?.40:.26,
   awakened:awakened('cannon'),awakeningStage:weaponStage(w),damage:damage*(fullyAwakened('cannon')?1.85:i?.45:1),chains:0,bounces:fullyAwakened('cannon')?3:awakened('cannon')?1:0,volleyHits,splashHits,hit:new Set(),trail:[],dead:false});
 }
 playSound('cannon');return true;
}
function impactCannon(shot,target){
 const w=g.weapons.cannon,r=weaponReach('cannon',w);
 deal(target,shot.damage*(shot.volleyHits.has(target.id)?.65:1),'cannon',{gearProc:!!shot.gearProc});shot.volleyHits.add(target.id);shot.splashHits.add(target.id);
 g.effects.push({kind:'cannonBlast',x:target.x,y:target.y,r,life:.48,max:.48,awakened:awakened('cannon'),angle:Math.atan2(shot.vy,shot.vx)});
 if(!target.isBoss&&target.kind!=='boss')knock(target,Math.atan2(shot.vy,shot.vx),.45);
 for(const enemy of g.enemies){
  if(enemy.dead||shot.splashHits.has(enemy.id)||distance(enemy.x,enemy.y,target.x,target.y)>r+enemy.r)continue;
  shot.splashHits.add(enemy.id);deal(enemy,shot.damage*(fullyAwakened('cannon')?.60:.45),'cannon',{critAllowed:false,gearProc:!!shot.gearProc});
  if(!enemy.isBoss&&enemy.kind!=='boss')knock(enemy,atan(target.x,target.y,enemy.x,enemy.y),.35);
 }
}
function fireWeapon(id){
 if(!weaponAvailableForCharacter(id))return false;
 const p=g.player,w=g.weapons[id],d=W[id];
 if(id==='cannon')return fireCannon(p,w,d);
 if(id==='orbit'||id==='vortex'||(id==='book'&&g.bookFamiliar))return false;
 if(id==='seed')return placeSeedTrap(p,w,d);
 if(id==='bell')return ringBell(p,w,d);
 const width=id==='moon'?.87*(w.lv>=4?1.12:1)*radiusMult():0;
 let t;
 if(id==='cloud'){
  const boss=g.boss;
  t=boss&&!boss.dead&&distance(p.x,p.y,boss.x,boss.y)<=d.range?boss:targetHighestHP(p.x,p.y,d.range);
 }else if(id==='moon'||id==='comet'||id==='bloom'){
  t=crowdedTarget(p,d.range,weaponReach(id,w),width);
 }else if(id==='ribbon'){
  const r=weaponReach(id,w);
  t=targetNearest(p.x,p.y,r+1,new Set(),e=>distance(p.x,p.y,e.x,e.y)<=r+e.r);
 }else t=targetNearest(p.x,p.y,d.range);
 if(!t)return false;
 let a=atan(p.x,p.y,t.x,t.y);
 const origin=castFromWand(p,a);
 a=atan(origin.x,origin.y,t.x,t.y);
 const damage=wpBase(id,d.coef)*multiShotScale(id,w),extra=0;
 if(id==='star'||id==='bubble'||id==='frost'||id==='feather'){
  const count=projectileCount(id,w);
  const speed={star:17,bubble:5.6,frost:14,feather:11.5}[id];
  const life={star:1,bubble:3.65,frost:1.14,feather:.96}[id];
  const radius={star:weaponStage(w)===2?.36:weaponStage(w)===1?.33:.30,bubble:fullyAwakened('bubble')?.42:.25,frost:.22,feather:.24}[id];
  const volleyHits=id==='star'?new Set():null;
  if(id==='star')w.fanSide=-(w.fanSide??-1);
  for(let i=0;i<count;i++){
   const angle=a+(id==='star'?(count===4?[0,-1,1,2][i]:[0,-1,1][i])*.16*w.fanSide:id==='feather'&&fullyAwakened('feather')?[-.20,.20,Math.PI-.20,Math.PI+.20][i]:(i-(count-1)/2)*.20);
   const shotPower=id==='star'&&i>0?damage*(w.awakened?.55:.50):id==='frost'&&fullyAwakened('frost')?damage*[.22,.32,1.15,.32,.22][i]:damage;
   g.shots.push({kind:id,weapon:id,x:origin.x,y:origin.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    speed,life,r:radius,small:false,awakened:weaponStage(w)>0,awakeningStage:weaponStage(w),damage:shotPower,volleyHits,target:id==='bubble'||(id==='star'&&i===0)?t.id:null,
    splitOnHit:false,piercesAll:id==='star'&&fullyAwakened('star'),chains:id==='star'?(weaponStage(w)===1?1:0):id==='frost'?3:id==='feather'&&fullyAwakened('feather')?1:0,sub:false,returning:false,hit:new Set(),trail:[],dead:false});
  }
 }else if(id==='moon'){
  const angles=fullyAwakened('moon')?[a-.10,a+.10]:w.evo===0?[a-.13,a+.13]:[a];
  for(const angle of angles)beam(origin.x,origin.y,angle,d.range,width,damage*(angles.length===2?(fullyAwakened('moon')?.70:.65):1),id,1);
 }else if(id==='bloom'){
  const r=weaponReach(id,w),duration=3.0;
  wandLink(origin,t,'#ffd1eb');
  g.zones.push({kind:'bloom',x:t.x,y:t.y,r,remain:duration,next:.25,damage,petal:awakened('bloom'),stage:weaponStage(w),id:g.n++});
  if(w.evo===0)for(const e of g.enemies){
   if(!e.dead&&distance(e.x,e.y,t.x,t.y)<=r+e.r)deal(e,damage*2.6,id,{critAllowed:false});
  }
 }else if(id==='cloud'){
  if(fullyAwakened('cloud')){castStormClouds(t,damage,origin);return true;}
  const others=w.evo===1?nearbyTargets(p,d.range).filter(e=>e!==t).sort((a,b)=>b.hp-a.hp).slice(0,3):[];
  thunder(t,damage,origin);
  for(const e of others)thunder(e,damage*.75,origin);
  if(awakened('cloud'))chainFairyLightning(t,others,damage);
 }else if(id==='ribbon'){
  const swing=atan(p.x,p.y,t.x,t.y);
  w.ribbonCasts=(w.ribbonCasts||0)+1;const critical=fullyAwakened('ribbon')&&w.ribbonCasts%3===0;
  if(fullyAwakened('ribbon')){const hits=new Map();for(let i=0;i<4;i++){const strike=()=>doRibbon(swing+i*Math.PI/2,.72,critical,hits);if(i)schedule(i*.10,strike);else strike();}}
  else{doRibbon(swing,1,critical);if(awakened('ribbon'))schedule(.22,()=>doRibbon(swing+Math.PI,.35,critical));}
 }else if(id==='book'){
  const count=projectileCount('book',w),used=new Set();
  const singleTarget=nearbyTargets(p,d.range).length===1;
  for(let i=0;i<count;i++){
   const extraFairy=singleTarget&&(i===1||fullyAwakened('book')&&i>=2);
   const target=targetNearest(p.x,p.y,d.range,used)||(w.evo===1||extraFairy||fullyAwakened('book')?t:null);
   if(!target)break;
   const reused=used.has(target.id);
   used.add(target.id);
   const angle=atan(origin.x,origin.y,target.x,target.y);
   g.shots.push({kind:'fairy',weapon:id,x:origin.x,y:origin.y,vx:Math.cos(angle)*7,vy:Math.sin(angle)*7,speed:9,life:2.7,r:.23,target:target.id,
    damage:fullyAwakened('book')?damage*.80*(extraFairy||reused?[1,.50,.40,.35,.25][i]:1):extraFairy?damage*.60:damage,formationDelay:fullyAwakened('book')?.30+i*.04:0,formationTotal:.30+i*.04,formationAngle:-Math.PI/2+(i-2)*.35,formationX:origin.x,formationY:origin.y,hit:new Set(),awakened:awakened('book'),awakeningStage:weaponStage(w),chains:fullyAwakened('book')?3:awakened('book')?2:0,dead:false,trail:[]});
  }
 }else if(id==='comet'){
  const count=projectileCount('comet',w),r=weaponReach(id,w),spread=count===1?0:r*.86,second=fullyAwakened('comet'),impactHits=new Map();
  wandLink(origin,t,'#ffe9a6');
  for(let i=0;i<count;i++){
   const angle=i*TAU/count,offset=second?[[0,0],[-1,0],[0,-1],[1,0],[0,1]][i]:[Math.cos(angle),Math.sin(angle)],tx=clamp(t.x+offset[0]*spread,.4,DATA.world-.4),ty=clamp(t.y+offset[1]*spread,.4,DATA.world-.4),strikePower=damage*(second&&i>0?.65:1);
   const delay=(.46+i*(second?.12:.075))/spellTravelRate();
   g.effects.push({kind:'cometWarn',x:tx,y:ty,r,life:delay,max:delay});
   schedule(delay,()=>{
    g.effects.push({kind:'cometImpact',x:tx,y:ty,r,awakened:awakened('comet'),life:.46,max:.46});
    for(const e of g.enemies){
     if(e.dead||distance(e.x,e.y,tx,ty)>r+e.r||second&&(impactHits.get(e.id)||0)>=2)continue;
     impactHits.set(e.id,(impactHits.get(e.id)||0)+1);deal(e,strikePower,id);
    }
    if(i===0&&g.rareCard==='cometEmbers'&&screen==='playing')scatterCometEmbers(tx,ty,a,r,damage);
    if(awakened('comet'))g.zones.push({kind:'comet',weapon:id,x:tx,y:ty,r:r*(second?.84:.74),remain:second?1.85:1.4,next:.45,damage:strikePower*(second?.25:.15),stage:weaponStage(w),impactPower:strikePower,id:g.n++});
    burst(tx,ty,'#ffdb93',10);
   });
  }
 }
 burst(origin.x,origin.y,'#fff4b2',4);
 return true;
}
function scatterCometEmbers(x,y,angle,r,damage){
 const hit=new Set(),radius=r*.54;
 for(let i=0;i<3;i++){
  const a=angle+i*TAU/3,tx=clamp(x+Math.cos(a)*r*1.08,.4,DATA.world-.4),ty=clamp(y+Math.sin(a)*r*1.08,.4,DATA.world-.4);
  const delay=.26+i*.07;
  g.effects.push({kind:'emberFlight',x,y,ex:tx,ey:ty,life:delay,max:delay});
  schedule(delay,()=>{
   g.effects.push({kind:'rareBloom',palette:'ember',x:tx,y:ty,r:radius,life:.42,max:.42});
   for(const e of g.enemies){
    if(e.dead||hit.has(e.id)||distance(e.x,e.y,tx,ty)>radius+e.r)continue;
    hit.add(e.id);
    deal(e,damage*.45,'comet',{critAllowed:false});
   }
  });
 }
}
// Keep the saved weapon id `moon`; frisbees now hit only as they physically travel.
function beam(x,y,a,range,width,raw,id,coef){
 const speed=12.5,r=width*.5;
 g.shots.push({kind:'frisbee',weapon:id,x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
  speed,r,longR:r*(512/262),range,left:range,damage:raw*coef,hit:new Set(),trail:[],
  awakened:awakened('moon'),awakeningStage:weaponStage(g.weapons.moon),returnAllowed:(awakened('moon')||!!g.weapons.moon?.break)&&coef===1,returning:false,life:8,dead:false});
}
function updateFrisbee(s,dt){
 const travel=Math.min(s.left,s.speed*dt*spellTravelRate()),nx=s.vx/s.speed,ny=s.vy/s.speed;
 const ox=s.x,oy=s.y;
 s.x+=nx*travel;s.y+=ny*travel;s.left=Math.max(0,s.left-travel);s.life-=dt;
 // Sweep the same shallow disc shown on screen, including large time steps.
 for(const e of g.enemies){
  if(e.dead||s.hit.has(e.id))continue;
  const dx=e.x-ox,dy=e.y-oy,along=dx*nx+dy*ny,cross=dx*ny-dy*nx;
  const offset=along-clamp(along,0,travel),longR=s.longR+e.r,crossR=s.r+e.r;
  if((offset/longR)**2+(cross/crossR)**2>1)continue;
  s.hit.add(e.id);deal(e,s.damage,s.weapon,{gearProc:!!s.gearProc});
 }
 s.trail.push({x:s.x,y:s.y});if(s.trail.length>6)s.trail.shift();
 if(s.left<=1e-8){
  if(s.returnAllowed&&!s.returning){
   s.returning=true;s.vx=-s.vx;s.vy=-s.vy;s.left=s.range;s.damage*=fullyAwakened('moon')?.70:awakened('moon')?.40:.5;if(fullyAwakened('moon')){s.r*=1.12;s.longR*=1.12;}s.hit.clear();s.trail=[];
  }else s.dead=true;
 }
 if(s.life<=0)s.dead=true;
}
function cloudPosition(p,index=1){
 const t=g.worldClock;
 if(fullyAwakened('cloud')){const a=-Math.PI/2+(index-1)*.95;return {x:p.x+Math.cos(a)*1.7,y:p.y+Math.sin(a)*1.7-.35};}
 return {x:p.x+1.48+Math.cos(t*1.6)*.19,y:p.y-1.48+Math.sin(t*2.0)*.17};
}
function castStormClouds(first,damage,origin){
 const selected=new Set([first.id]),targets=[first];
 for(let i=1;i<3;i++){const next=targetNearest(g.player.x,g.player.y,W.cloud.range,selected)||first;targets.push(next);selected.add(next.id);}
 targets.forEach((original,i)=>{const strike=()=>{const target=!original.dead?original:targetNearest(g.player.x,g.player.y,W.cloud.range);if(!target)return;const cloud=cloudPosition(g.player,i);wandLink(cloud,target,'#f8df95');thunder(target,damage*[1,.38,.30][i]);if(i===0)chainFairyLightning(target,[],damage,[.30,.20]);};if(i)schedule(i*.18,strike);else strike();});
}
function chainFairyLightning(first,others,damage,scales=null){
 const hit=new Set([first.id,...others.map(e=>e.id)]);
 let from=first;
 for(const scale of (scales||(fullyAwakened('cloud')?[.55,.30,.20]:[.55,.30]))){
  const next=targetNearest(from.x,from.y,3.2,hit);
  if(!next)break;
  g.effects.push({kind:'fairyLightning',x:from.x,y:from.y,ex:next.x,ey:next.y,life:.36,max:.36});
  deal(next,damage*scale,'cloud',{critAllowed:false});
  hit.add(next.id);
  from=next;
 }
}
function thunder(e,raw,origin=null){
 if(e.dead)return;
 const w=g.weapons.cloud;
 if(origin&&g.worldClock>=(w.cloudFlashUntil||0))wandLink(origin,cloudPosition(g.player),'#e6cbf2');
 function strike(damage,life){
  if(e.dead)return;
  w.cloudFlashUntil=g.worldClock+.20;
  g.effects.push({kind:'thunder',x:e.x,y:e.y,lean:Math.cos(e.phase)*.51,life,max:life,awakened:awakened('cloud')});
  deal(e,damage,'cloud');
 }
 strike(raw*(w.lv>=4&&e.cloudMarkUntil>g.worldClock?1.15:1),.34);
 if(w.lv>=4)e.cloudMarkUntil=g.worldClock+3.0;
 if(w.break&&!e.dead)e.vulnerableUntil=Math.max(e.vulnerableUntil,g.worldClock+2.5);
 if(w.evo===0)schedule(.22,()=>strike(raw*.85,.29));
}
function doRibbon(a,scale,critical=false,hitCounts=null){
 const p=g.player,w=g.weapons.ribbon,r=weaponReach('ribbon',w),arc=Math.PI*(fullyAwakened('ribbon')?210:w.lv>=4?150:130)/180;
 g.effects.push({kind:'ribbon',x:p.x,y:p.y,r,angle:a,arc,critical,awakened:awakened('ribbon'),echo:scale<1,life:.32,max:.32});
 for(const e of g.enemies){
  if(e.dead||distance(e.x,e.y,p.x,p.y)>r+e.r||(hitCounts?.get(e.id)||0)>=2)continue;
  const angle=atan(p.x,p.y,e.x,e.y),diff=Math.atan2(Math.sin(angle-a),Math.cos(angle-a));
  if(Math.abs(diff)>arc*.5)continue;
  if(hitCounts)hitCounts.set(e.id,(hitCounts.get(e.id)||0)+1);
  const outsideFront=Math.abs(diff)>Math.PI*65/180;
  deal(e,wpBase('ribbon',W.ribbon.coef)*scale*(outsideFront?.40:1),'ribbon',{critForced:critical});
  if(!e.isBoss&&e.kind!=='boss')knock(e,angle,outsideFront?.30:.48);
 }
}
function explodeBubble(b){
 if(b.dead)return;b.dead=true;
 const w=g.weapons.bubble,r=weaponReach('bubble',w)*(b.small?.52:1),primaryHits=new Set();
 g.effects.push({kind:'bubblePop',x:b.x,y:b.y,r,awakened:awakened('bubble'),life:.44,max:.44});
 for(const e of g.enemies){
  if(e.dead||distance(e.x,e.y,b.x,b.y)>r+e.r||b.sharedHits?.has(e.id))continue;
  primaryHits.add(e.id);b.sharedHits?.add(e.id);deal(e,b.damage,'bubble',{critAllowed:!b.small});slow(e,.14,.65);
 }
 if(awakened('bubble')&&!b.small){
  const chosen=new Set(primaryHits),sharedHits=new Set(primaryHits);
  const second=fullyAwakened('bubble');
  for(let i=0;i<(second?6:2);i++){const target=targetNearest(b.x,b.y,6,chosen);if(!target&&!second)break;if(target)chosen.add(target.id);const a=second?i*TAU/6:atan(b.x,b.y,target.x,target.y);
   (g.pendingShots??=[]).push({kind:'bubble',weapon:'bubble',x:b.x,y:b.y,vx:Math.cos(a)*5.6,vy:Math.sin(a)*5.6,speed:5.6,life:1.5,r:.16,damage:b.damage*(second?.38:.40),armed:.12,hit:new Set(primaryHits),sharedHits,small:true,target:target?.id??null,trail:[],dead:false,awakened:true,awakeningStage:second?2:1});
  }
 }
}
function wfrostSlow(){return g.weapons.frost?.evo===0?.49:.29;}
function outsideWorld(x,y,pad=0){
 return x<-pad||x>DATA.world+pad||y<-pad||y>DATA.world+pad;
}
function splitStar(s,e,splitShots){
 const angle=Math.atan2(s.vy,s.vx),speed=14;
 g.effects.push({kind:'starSplit',x:s.x,y:s.y,angle,life:.28,max:.28});
 for(const offset of [-.48,.48]){
  const a=angle+offset;
  splitShots.push({kind:'starShard',weapon:'star',x:s.x,y:s.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
   speed,life:.39,r:.16,damage:s.damage*.40,hit:new Set([e.id]),trail:[],dead:false});
 }
}
function updateShots(dt,hostiles=true){const splitShots=[],step=dt*spellTravelRate();for(const s of g.shots){if(s.dead)continue;if(s.kind==='frisbee'){updateFrisbee(s,dt);continue;}s.life-=dt;
 if(s.kind==='fairy'&&s.formationDelay>0){s.formationDelay=Math.max(0,s.formationDelay-dt);const unfold=1-s.formationDelay/s.formationTotal;s.x=s.formationX+Math.cos(s.formationAngle)*1.05*unfold;s.y=s.formationY+Math.sin(s.formationAngle)*1.05*unfold;s.life+=dt;if(s.formationDelay>0)continue;}
 if(s.kind==='feather'&&!s.sub&&!s.returning&&(s.life<=0||outsideWorld(s.x,s.y))){
  const outboundHits=new Set(s.hit);s.returning=true;s.target=null;s.hit.clear();s.life=1.48;
  s.speed=13.5;s.damage*=fullyAwakened('feather')?.70:.5;
  if(awakened('feather')){const next=targetNearest(s.x,s.y,10,outboundHits);s.returnTarget=next?.id??null;}
 }
 const homing=s.kind==='bubble'||s.kind==='fairy'||s.target!=null||s.returning;
 if(homing){
  const guided=s.returning&&s.returnTarget?g.enemies.find(e=>!e.dead&&e.id===s.returnTarget):null;
  const target=s.returning?(guided||g.player):g.enemies.find(e=>!e.dead&&e.id===s.target)||
   (s.kind==='bubble'||s.kind==='fairy'?targetNearest(s.x,s.y,10,s.hit):null);
  if(target){
   const dx=target.x-s.x,dy=target.y-s.y,length=Math.hypot(dx,dy)||1;
   if(!s.returning)s.target=target.id;
   const steering=clamp(dt*(s.kind==='star'?2.8:s.returning?12:7),0,1);
   s.vx+=(dx/length*s.speed-s.vx)*steering;s.vy+=(dy/length*s.speed-s.vy)*steering;
  }
 }
 s.x+=s.vx*step;s.y+=s.vy*step;
 if(s.returning&&distance(s.x,s.y,g.player.x,g.player.y)<.62){s.dead=true;continue;}
 if(s.trail){s.trail.push({x:s.x,y:s.y});if(s.trail.length>6)s.trail.shift();}
 const outside=outsideWorld(s.x,s.y,NEMO_SIZE/2);
 if(s.life<=0||(outside&&s.kind!=='feather')){if(s.kind==='bubble')explodeBubble(s);else s.dead=true;continue;}
 if(s.armed>0){s.armed=Math.max(0,s.armed-dt);if(s.armed>0)continue;}
 for(const e of g.enemies){if(e.dead||s.hit.has(e.id)||s.kind==='bloomPetal'&&s.sharedHits.has(e.id)||distance(s.x,s.y,e.x,e.y)>s.r+e.r)continue;
  s.hit.add(e.id);if(s.kind==='bubble'){explodeBubble(s);break;}
  if(s.kind==='cannon'){
   impactCannon(s,e);
   if(s.bounces>0){const next=targetNearest(s.x,s.y,4,s.hit);s.bounces--;if(next){const a=atan(s.x,s.y,next.x,next.y);s.vx=Math.cos(a)*s.speed;s.vy=Math.sin(a)*s.speed;s.target=next.id;s.damage*=fullyAwakened('cannon')?.60:.45;s.life=Math.min(1.0,Math.max(s.life,.5));burstAwakening('cannon',s.x,s.y,.35);break;}}
   s.dead=true;break;
  }else if(s.kind==='starShard'||s.kind==='bloomPetal'){
   s.sharedHits?.add(e.id);deal(e,s.damage,s.kind==='bloomPetal'?'bloom':'star',{critAllowed:false,gearProc:!!s.gearProc});
   s.dead=true;
  }else if(s.kind==='star'){
   deal(e,s.damage*(s.volleyHits.has(e.id)?.65:1),'star',{gearProc:!!s.gearProc});
   s.volleyHits.add(e.id);
   if(s.splitOnHit){
    s.splitOnHit=false;
    splitStar(s,e,splitShots);
    s.chains=Math.max(1,s.chains);
   }
   if(s.piercesAll){s.target=null;continue;}
   if(s.chains===0){s.dead=true;break;}
   s.chains--;
   s.damage*=awakened('star')?.72:.70;
   s.target=null;
   continue;
  }else if(s.kind==='frost'){
   deal(e,s.damage,'frost');slow(e,wfrostSlow(),1.05);
   if(awakened('frost')){
    e.frostStacks=fullyAwakened('frost')?3:(e.frostStacks||0)+1;
    if(e.frostStacks>=3&&g.worldClock>=(e.shatterReadyAt||0)){
     e.frostStacks=0;e.shatterReadyAt=g.worldClock+1.5;
     deal(e,s.damage*(fullyAwakened('frost')?.55:.30),'frost',{critAllowed:false});
     // A shatter is bounded and never creates more crystals or recursive shatters.
     const nearby=fullyAwakened('frost')?g.enemies.filter(other=>other!==e&&!other.dead&&distance(other.x,other.y,e.x,e.y)<=1.15+other.r&&g.worldClock>=(other.frostSplashReadyAt||0)).sort((a,b)=>distance(a.x,a.y,e.x,e.y)-distance(b.x,b.y,e.x,e.y)).slice(0,4):[];
     for(const other of nearby){other.frostSplashReadyAt=g.worldClock+.35;deal(other,s.damage*.45,'frost',{critAllowed:false});}
     if(!e.isBoss&&e.kind!=='boss'&&g.worldClock>=(e.freezeReadyAt||0)){e.frozenUntil=g.worldClock+.45;e.freezeReadyAt=g.worldClock+2;}
     g.effects.push({kind:'frostBurst',x:e.x,y:e.y,r:fullyAwakened('frost')?1.15:.65,awakened:true,life:.48,max:.48});
    }
   }
   if(g.weapons.frost.evo===1){deal(e,s.damage*.22,'frost',{critAllowed:false});g.effects.push({kind:'frostBurst',x:e.x,y:e.y,r:.85,life:.28,max:.28});for(const other of g.enemies){if(!other.dead&&other.id!==e.id&&distance(other.x,other.y,e.x,e.y)<.85+other.r){deal(other,s.damage*.38,'frost',{critAllowed:false});slow(other,.25,1);}}}
   if(s.chains-->0){break;}s.dead=true;
  }else if(s.kind==='feather'){
   deal(e,s.damage,'feather');s.lastHit=e.id;if(s.returning&&s.returnTarget===e.id){s.returnTarget=null;burstAwakening('feather',e.x,e.y,.35);}
   if(!s.returning&&s.chains>0){
    const next=targetNearest(e.x,e.y,6,s.hit);
    if(next){const a=Math.atan2(next.y-e.y,next.x-e.x),speed=14;s.chains--;splitShots.push({kind:'feather',weapon:'feather',x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,speed,life:.55,r:s.r,damage:s.damage*.40,target:next.id,chains:0,sub:true,returning:false,hit:new Set(s.hit),trail:[],dead:false,awakeningStage:2});}
   }
  }else if(s.kind==='fairy'){
   deal(e,s.damage,'book');if(s.chains>0){let excl=new Set(s.hit);if(g.weapons.book.evo===1)excl=new Set([e.id]);let nxt=targetNearest(e.x,e.y,10,excl);
    if(nxt){s.target=nxt.id;s.chains--;s.damage*=fullyAwakened('book')?.90:.80;burstAwakening('book',e.x,e.y,.48);s.life=Math.max(s.life,1.4);break;}}
   s.dead=true;
  }
  break;
 }
 }
 g.shots=g.shots.filter(s=>!s.dead).concat(splitShots,g.pendingShots||[]);g.pendingShots=[];
 if(!hostiles)return;
 for(const b of g.enemyShots){
  const oldX=b.x,oldY=b.y;
  const overdrive=b.sourceId===g.boss?.id&&g.boss.enraged?1.15:1;
  b.life-=dt;b.x+=b.vx*dt*overdrive;b.y+=b.vy*dt*overdrive;
  if(b.life<=0||outsideWorld(b.x,b.y))b.dead=true;
  if(!b.dead&&pathHitsNemo(oldX,oldY,b.x,b.y,b.r)){damagePlayer(b.dmg*(overdrive>1?1.2:1),b.label,true);b.dead=true;if(screen!=='playing')return;}
 }g.enemyShots=g.enemyShots.filter(b=>!b.dead);
}
function orbitPosition(p,w,i,count,r){
 const second=weaponStage(w)===2;
 const a=second?(i<3?1:-1)*(w.angle||0)+TAU*(i%3)/3+(i<3?0:Math.PI/3):(w.angle||0)+TAU*i/count,reach=r*(second?(i<3?.78:1.18):w.evo===0?(i%2?1.47:.80):1);
 const x=p.x+Math.cos(a)*reach,y=p.y+Math.sin(a)*reach;
 if(!w.orbitWand)return {x,y};
 const t=clamp((g.worldClock-w.orbitBirth)/.48,0,1);
 return {x:w.orbitWand.x+(x-w.orbitWand.x)*t,y:w.orbitWand.y+(y-w.orbitWand.y)*t};
}
function chargeOrbitBloom(w,enemy,power){
 if(g.worldClock<(w.bloomReadyAt??0))return;
 w.bloomHits=(w.bloomHits??0)+1;
 if(w.bloomHits<3)return;
 w.bloomHits=0;
 w.bloomReadyAt=g.worldClock+(fullyAwakened('orbit')?1.5:2);
 const {x,y}=enemy,r=(fullyAwakened('orbit')?1.5:1.35)*radiusMult();
 g.effects.push({kind:'rareBloom',palette:'orbit',x,y,r,awakened:true,life:.55,max:.55});
 for(const e of g.enemies){
  if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,power*.90,'orbit',{critAllowed:false});
 }
 if(fullyAwakened('orbit'))schedule(.16,()=>orbitSecondBloom(x,y,r,power));
}
function orbitSecondBloom(x,y,r,power){
 g.effects.push({kind:'rareBloom',palette:'orbit',x,y,r,awakened:true,life:.42,max:.42});
 for(const e of g.enemies)if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,power*.30,'orbit',{critAllowed:false});
}
function updateOrbit(dt){
 const w=g.weapons.orbit;if(!w)return;
 const p=g.player,n=projectileCount('orbit',w),r=weaponReach('orbit',w);
 const frequency=(w.break?1.3:1)*clockMult('orbit')*rageRate()*moveCastRate();
 w.angle=((w.angle||0)+TAU*frequency*dt)%TAU;
 if(w.orbitWand&&g.worldClock-w.orbitBirth>=.48)w.orbitWand=null;
 const hitTimes=w.hitTimes??=new Map();
 const power=wpBase('orbit',W.orbit.coef);
 for(let i=0;i<n;i++){
  const {x,y}=orbitPosition(p,w,i,n,r);
  for(const e of g.enemies){
   if(e.dead||distance(x,y,e.x,e.y)>.28+e.r||g.worldClock-(hitTimes.get(e.id)??-100)<.30)continue;
   hitTimes.set(e.id,g.worldClock);
   deal(e,power,'orbit');(w.popUntil??=[])[i]=g.worldClock+.14;if(w.break)slow(e,.20,1);
   if(awakened('orbit')&&screen==='playing')chargeOrbitBloom(w,e,power);
  }
 }
 if(hitTimes.size>240)for(const [id,time] of hitTimes)if(g.worldClock-time>2)hitTimes.delete(id);
 if(w.evo===1){
  w.blockTimer=(w.blockTimer||0)-dt;
  if(w.blockTimer<=0){
   const bullet=g.enemyShots.find(b=>!b.dead&&distance(b.x,b.y,p.x,p.y)<=r+.72);
   if(bullet){bullet.dead=true;w.blockTimer=.8;g.effects.push({kind:'orbitBlock',x:bullet.x,y:bullet.y,life:.30,max:.30});burst(bullet.x,bullet.y,'#fff5bb',7);}
  }
 }
}
const STAGE_VORTEX={
 ...W.vortex,
 up:[W.vortex.up[0],W.vortex.up[1],['느린 구름','범위 안의 적 둔화 +4%p']],
 break:'범위 안의 적 둔화 +8%p',
 evos:[['태풍 솜사탕','지속 피해 +30%'],['몽글몽글 바람','반경 +28% · 둔화 +8%p']]
};
const STAGE_VORTEX_GUIDE={
 role:'근거리 · 범위 둔화',
 desc:'니모를 따라가는 바람이 반초마다 범위 안의 적을 느리게 하고 피해를 줍니다.',
 pair:'느려진 적을 블룸 가든에 오래 머물게 할 수 있어요.'
};
const FAMILIAR_BOOK={...W.book,
 up:[['정령의 힘','정령 타격 피해 증가'],...W.book.up.slice(1)],
 evos:[['요정 도서관','정령 타격 간격 단축 · 정령 피해 +2%'],['금빛 동화책','정령 피해 +40% · 왕관 슬라임 피해 +20%']]
};
function weaponRule(id){
 if(id==='book'&&g?.rareCard==='bookFamiliar')return FAMILIAR_BOOK;
 return g?.stage&&id==='vortex'?STAGE_VORTEX:W[id];
}
function weaponGuide(id){return WEAPON_GUIDE[id];}
function updateVortex(dt){
 const w=g.weapons.vortex;if(!w)return;
 w.vortexTick=(w.vortexTick??0)-dt*rageRate()*moveCastRate();
 if(w.vortexTick>0)return;
 w.vortexTick=.52/clockMult('vortex');
 const p=g.player,r=vortexReach(w),base=weaponReach('vortex',w),satellites=vortexSatellites(w);
 const power=wpBase('vortex',W.vortex.coef)*(awakened('vortex')&&r>base*1.20?(fullyAwakened('vortex')?1.30:1.15):1);
 const slowAmount=.15+(w.lv>=4?.05:0)+(fullyAwakened('vortex')?.05:0);
 for(const e of g.enemies){
  if(e.dead)continue;
  const d=distance(e.x,e.y,p.x,p.y);
  const inMain=d<=r+e.r,inSatellite=satellites.some(s=>distance(e.x,e.y,s.x,s.y)<=s.r+e.r);
  if(!inMain&&!inSatellite)continue;
  deal(e,power*(!inMain?.70:fullyAwakened('vortex')&&d<=base*.60+e.r?1.35:1),'vortex',{critAllowed:false});
  if(!e.dead&&slowAmount>0)slow(e,slowAmount,.86);
  const cycle=Math.floor(g.worldClock/3);
  if(fullyAwakened('vortex')&&r>base*1.20&&!e.dead&&!e.isBoss&&e.kind!=='boss'&&e.vortexNudgeCycle!==cycle){e.vortexNudgeCycle=cycle;knock(e,atan(p.x,p.y,e.x,e.y),.18);}
 }
}
function updateFlowerTrail(dt){
 const p=g.player,w=g.weapons.seed;if(!w||!awakened('seed'))return;
 w.trailTimer=Math.max(0,(w.trailTimer||0)-dt);
 if(!p.moving||w.trailTimer>0)return;
 const last=w.lastFlower;
 if(last&&distance(p.x,p.y,last.x,last.y)<.75)return;
 const x=p.x,y=p.y;
 if(blockedByTerrain(x,y,.16))return;
 w.trailTimer=.40/(clockMult('seed')*rageRate()*moveCastRate());w.lastFlower={x,y};
 const rule=fullyAwakened('seed')?TAILSPELL_SEED_BLOOM.secondTrail:TAILSPELL_SEED_BLOOM.firstTrail;
 const old=g.zones.filter(z=>z.kind==='flowerTrail'&&z.remain>0);if(old.length>=rule.cap)old[0].remain=0;
 g.zones.push({kind:'flowerTrail',weapon:'seed',x,y,r:rule.radius*radiusMult(),remain:rule.life,next:0,damage:wpBase('seed',W.seed.coef)*rule.power,id:g.n++});
}
function updateTraps(dt){updateFlowerTrail(dt);
 const w=g.weapons.seed;if(!w){g.traps.length=0;return;}
 for(const z of g.traps){if(z.dead)continue;z.life-=dt;z.armed-=dt;
  if(z.life<=0){z.dead=true;continue;}if(z.armed>0)continue;
  if(!g.enemies.some(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,z.x,z.y)<e.r+z.trigger))continue;
  z.dead=true;g.effects.push({kind:'seedBurst',x:z.x,y:z.y,r:z.r,life:.46,max:.46});burst(z.x,z.y,'#ffbedb',13);
  for(const e of g.enemies){if(e.dead||distance(e.x,e.y,z.x,z.y)>z.r+e.r)continue;
   deal(e,z.damage*(w.evo===1&&e.kind==='boss'?1.3:1),'seed',{critAllowed:!z.mini});}
  if(w.break&&!z.mini){for(let k=0;k<2;k++){let a=k*Math.PI+(g.worldClock%2);
   g.traps.push({x:clamp(z.x+Math.cos(a)*.8,1,DATA.world-1),y:clamp(z.y+Math.sin(a)*.8,1,DATA.world-1),r:.65,trigger:.43,damage:z.damage*.30,life:2,armed:.2,mini:true,dead:false,phase:a});}}
  if(w.evo===0&&!z.mini)g.zones.push({kind:'comet',weapon:'seed',x:z.x,y:z.y,r:z.r*.9,remain:1.5,next:.45,damage:z.damage*.16,id:g.n++});
 }
 g.traps=g.traps.filter(z=>!z.dead).slice(-32);
}
function flowerBurst(x,y,r,damage,weapon){
 g.effects.push({kind:'flowerBurst',spell:weapon,x,y,r,awakened:true,life:.48,max:.48});
 for(const e of g.enemies)if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,damage,weapon,{critAllowed:false});
}
function bloomPetalVolley(z){
 const sharedHits=new Set();
 g.pendingShots??=[];
 for(let i=0;i<6;i++){const a=i*TAU/6;g.pendingShots.push({kind:'bloomPetal',weapon:'bloom',x:z.x,y:z.y,vx:Math.cos(a)*5.6,vy:Math.sin(a)*5.6,speed:5.6,r:.18,life:.85,damage:z.damage*.70,hit:new Set(),sharedHits,trail:[],awakened:true,awakeningStage:2,dead:false});}
}
function updateZones(dt){
 for(const z of g.zones){
  z.remain-=dt;
  if(z.kind==='seedBud'){
   if(z.remain<=0&&!z.finished){
    const rule=TAILSPELL_SEED_BLOOM,metrics=g.metrics.seedGarden??={casts:0,blooms:0,hitVolleys:0,targets:0,primaryHits:0},cue=z.cue??={played:false,hit:false};
    z.finished=true;metrics.blooms++;
    g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,x:z.x,y:z.y,r:z.r,awakened:true,life:rule.burstLife,max:rule.burstLife});
    if(!cue.played){cue.played=true;playSound('flowerBloom');}
    const eligible=enemy=>!enemy.dead&&!enemy.retreat&&!z.hit.has(enemy.id)&&distance(enemy.x,enemy.y,z.x,z.y)<=z.r+enemy.r;
    const numberTarget=g.enemies.find(enemy=>z.primary?.has(enemy.id)&&eligible(enemy))||g.enemies.find(eligible);
    for(const enemy of g.enemies){
     if(enemy.dead||enemy.retreat||z.hit.has(enemy.id)||distance(enemy.x,enemy.y,z.x,z.y)>z.r+enemy.r)continue;
     const primary=!z.primary||z.primary.has(enemy.id)||distance(enemy.x,enemy.y,z.x,z.y)<=z.r*.38;
     z.hit.add(enemy.id);const actual=deal(enemy,primary?z.damage:z.splashDamage,'seed',{critAllowed:true,emphasis:primary?'flower':null,hideNumber:enemy!==numberTarget});
     if(actual>0){metrics.targets++;if(primary)metrics.primaryHits++;if(!cue.hit){cue.hit=true;metrics.hitVolleys++;}
      const center=distance(enemy.x,enemy.y,z.x,z.y)<.06;
      knock(enemy,center?atan(g.player.x,g.player.y,enemy.x,enemy.y):atan(z.x,z.y,enemy.x,enemy.y),rule.knockback);
     }
    }
   }
   continue;
  }
  if(z.remain<=0){
   if(z.stage===2&&!z.finished){z.finished=true;if(z.kind==='bloom')flowerBurst(z.x,z.y,z.r*1.10,z.damage*.60,'bloom');else if(z.kind==='comet'&&z.weapon==='comet')flowerBurst(z.x,z.y,z.r,z.impactPower*.20,'comet');}
   continue;
  }z.next-=dt;
  if(z.kind==='bloom'&&z.stage===2&&!z.petalsFired&&z.remain<=2.4){z.petalsFired=true;bloomPetalVolley(z);}
  if(z.kind==='bloom'&&z.petal&&distance(z.x,z.y,g.player.x,g.player.y)<=z.r&&g.worldClock>=(g.bloomHealReadyAt||0)){
   z.petal=false;g.bloomHealReadyAt=g.worldClock+4;
   const p=g.player;healPlayer(p.maxHp*(z.stage===2?.03*(1+passiveValue('honeypouch')+gearValue('healing')):.02*(1+gearValue('healing'))));g.effects.push({kind:'healingPickup',x:p.x,y:p.y,life:.6,max:.6});
  }
  if(z.next>0)continue;const rate=z.kind==='flowerTrail'?clockMult('seed')*rageRate()*moveCastRate():1;z.next+=.50/rate;
  let flowerHit=false;
  for(const e of g.enemies){
   if(e.dead||distance(e.x,e.y,z.x,z.y)>z.r+e.r)continue;
   const gate=z.kind==='bloom'?'lastBloomTick':z.kind==='flowerTrail'?'lastFlowerTick':'lastCometTick';
   if(g.worldClock-(e[gate]??-100)<.48/rate)continue;e[gate]=g.worldClock;
   if(deal(e,z.damage,z.weapon||'bloom',{critAllowed:false})>0&&z.kind==='flowerTrail')flowerHit=true;
  }
  if(flowerHit&&g.worldClock>=(z.bloomFlashAt||0)&&g.effects.length<90){z.bloomFlashAt=g.worldClock+.65;g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,trail:true,x:z.x,y:z.y,r:z.r*.72,life:.36,max:.36});}
 }
 g.zones=g.zones.filter(z=>z.remain>0);
}
function pullGemToNemo(gem,p,dt){
 const dx=p.x-gem.x,dy=p.y+NEMO_HURT_Y-gem.y,gap=Math.hypot(dx,dy);
 const contact=p.r+gem.r;
 const remaining=gap-contact;
 if(remaining<=0){collect(gem);return;}
 const targetSpeed=clamp(12+gap*1.6,16,92);
 gem.pullSpeed+=(targetSpeed-gem.pullSpeed)*(-Math.expm1(-7*dt));
 const step=Math.min(remaining,gem.pullSpeed*dt);
 gem.pullDX=dx/gap;
 gem.pullDY=dy/gap;
 gem.x+=gem.pullDX*step;
 gem.y+=gem.pullDY*step;
 if(step>=remaining)collect(gem);
}
function updateLoot(dt){
 const p=g.player;
 // Resolve items first so a magnet can pull even gems inside the normal pickup radius.
 for(const item of g.loot){
  if(item.dead||item.kind==='xp')continue;
  item.ttl-=dt;item.phase+=dt*4;
  if(distance(p.x,p.y,item.x,item.y)<=p.r+item.r)collect(item);
  if(screen!=='playing'){g.loot=g.loot.filter(item=>!item.dead&&item.ttl>0);return;}
 }
 const rad=p.pickup*(1+passiveValue('magnet')+gearValue('magnet')+.45*(g.blessings?.gather||0))*(combatRecovering()?TAILSPELL_BATTLE_FLOW.pickupBoost:1);
 for(const gem of g.loot){
  if(gem.dead||gem.kind!=='xp')continue;
  if(gem.pullSpeed!=null){pullGemToNemo(gem,p,dt);continue;}
  gem.ttl-=dt;
  const gap=distance(p.x,p.y,gem.x,gem.y);
  if(gap>rad)continue;
  if(g.effects.length<160){
   const travel=clamp(gap/35,.085,.20);
   g.effects.push({kind:'xpSwoosh',x:gem.x,y:gem.y,ex:p.x,ey:p.y,xp:gem.xp,life:travel,max:travel});
  }
  collect(gem);
 }
 g.loot=g.loot.filter(item=>!item.dead&&item.ttl>0);
}
function updateBellEchoes(dt){
 for(const echo of g.bellEchoes){
  echo.remaining-=dt;
  if(echo.remaining>0)continue;
  const {x,y,r,damage}=echo;
  g.effects.push({kind:'bellWave',echo:true,x,y,r,life:.72,max:.72});
  for(const e of g.enemies){
   if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,damage,'bell',{critAllowed:false});
  }
 }
 g.bellEchoes=g.bellEchoes.filter(echo=>echo.remaining>0);
}
function updateWorldEffects(dt){if(!g||g.done||screen!=='playing')return;const run=g;updateScheduledEvents(dt);if(g!==run||g.done||screen!=='playing')return;if(g.bellEchoes.length)updateBellEchoes(dt);for(const a of g.effects)a.life-=dt;g.effects=g.effects.filter(a=>a.life>0).slice(-100);
 for(const a of g.particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=.97;a.vy*=.97;a.life-=dt;}g.particles=g.particles.filter(a=>a.life>0);
 for(const a of g.numbers){a.ttl-=dt;a.y-=dt*.9;}g.numbers=g.numbers.filter(a=>a.ttl>0);}
function terrainAt(x,y,r){return NEMO_PURSUIT.terrainAt(g?.map?.landmarks??LANDMARKS,x,y,r);}
function blockedByTerrain(x,y,r){return !!terrainAt(x,y,r);}
function blockedByTree(x,y,r){
 if(blockedByTerrain(x,y,r))return true;
 for(const tree of g?.treeDecor||[]){
  if(tree.solid===false)continue;
  const scale=tree.s??1,tx=tree.x,ty=tree.y+(tree.ry?0:.16*scale),rx=(tree.rx??.43*scale)+r*.70,ry=(tree.ry??.29*scale)+r*.72;
  if(Math.abs(x-tx)>rx||Math.abs(y-ty)>ry)continue;
  if(((x-tx)/rx)**2+((y-ty)/ry)**2<1)return true;
 }
 return false;
}
function updateMovement(dt){
 const p=g.player,usingTouch=touch.active;
 const dx=usingTouch?touch.x:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const dy=usingTouch?touch.y:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
 const norm=len(dx,dy),oldX=p.x,oldY=p.y;
 p.castTimer=Math.max(0,p.castTimer-dt);
 p.cannonRecoil=Math.max(0,(p.cannonRecoil||0)-dt);
 p.hurtTimer=Math.max(0,(p.hurtTimer||0)-dt);
 p.facingHold=Math.max(0,(p.facingHold||0)-dt);
 const input=Math.max(1,norm),targetX=dx/input,targetY=dy/input;
 const blend=-Math.expm1(-(norm>.08?36:48)*dt);
 if(!usingTouch&&norm){
  // Ease speed along the newly pressed direction without carrying sideways momentum.
  const forward=clamp(p.moveX*targetX+p.moveY*targetY,0,1);
  const speed=forward+(1-forward)*blend;
  p.moveX=targetX*speed;p.moveY=targetY*speed;
 }else{
  p.moveX+=(targetX-p.moveX)*blend;p.moveY+=(targetY-p.moveY)*blend;
  if(norm<=.08&&len(p.moveX,p.moveY)<.025)p.moveX=p.moveY=0;
 }
 const travel=p.speed*(1+scaledPassive('shoes')+.10*(g.blessings?.breeze||0))*dt;
 const nx=clamp(p.x+p.moveX*travel,p.r,DATA.world-p.r),ny=clamp(p.y+p.moveY*travel,p.r,DATA.world-p.r);
 if(!blockedByTree(nx,ny,p.r)){p.x=nx;p.y=ny;}
 else{
  const canX=nx!==p.x&&!blockedByTree(nx,p.y,p.r),canY=ny!==p.y&&!blockedByTree(p.x,ny,p.r);
  if(canX&&(!canY||Math.abs(nx-p.x)>Math.abs(ny-p.y)+1e-7))p.x=nx;
  else if(canY)p.y=ny;
 }
 const movedX=p.x-oldX,movedY=p.y-oldY,distanceMoved=len(movedX,movedY);
 p.velocityX=movedX/dt;p.velocityY=movedY/dt;
 p.moving=distanceMoved>p.speed*dt*.12;
 if(!p.moving)p.slideTime=0;
 if(p.moving){
  const moveAngle=Math.atan2(movedY,movedX);
  const inputDirection=faceFromAngle(Math.atan2(dy,dx));
  const sliding=norm>.08&&inputDirection.includes('-')&&(!movedX||!movedY);
  p.slideTime=sliding?(p.slideTime||0)+dt:0;
  if(sliding&&p.slideTime<.10)p.direction=inputDirection;
  else if(!usingTouch||!norm)p.direction=faceFromAngle(moveAngle);
  else{
   const angle=moveAngle,heading=DIRECTIONS.indexOf(p.direction)*Math.PI/4;
   const difference=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
   if(Math.abs(difference)>Math.PI*.147)p.direction=faceFromAngle(angle);
  }
  if(Math.abs(movedX)>1e-6)p.face=movedX>0?1:-1;
  p.facingHold=.16;
  p.stepDistance=(p.stepDistance+distanceMoved)%(2*NEMO_STRIDE);
 }
 const stride=p.moving?Math.sin(Math.PI*p.stepDistance/NEMO_STRIDE)**2:0;
 p.gait+=(stride-p.gait)*(-Math.expm1(-22*dt));
 g.camera=calcCamera();
}
function updateEncounters(dt){
 updateBossEncounter(dt);
 updateCombatRecovery();
 if(!g.stage)updateForestEncounter();
 else if(g.t>=g.stage.frenzyAt&&!g.rushFired.campaignFrenzy&&!combatRecovering()){
  g.rushFired.campaignFrenzy=true;
  if(!g.boss){
   g.frenzyStarts=g.worldClock+1.2;
   g.frenzyUntil=g.frenzyStarts+g.stage.frenzyDuration;
   showToast(`광폭화의 밤 · ${g.stage.frenzyDuration}초`,3);
  }
 }
 const row=spawnRow();
 const pace=wavePace();
 const time=g.stage?Math.min(g.t,g.stage.bossAt):g.t;
 const modeInterval=(g.stage?1:.88)/1.08;
 const baseInterval=Math.max(.48,row[2]*pace.interval*modeInterval/(1+Math.min(30,time/60)*.010));
 const spacing=[.86,.82,1.12,1.20];
 let interval=Math.max(.45,baseInterval*spacing[g.waveIndex%spacing.length]);
 g.spawnClock+=dt;
 let waves=0;
 while(g.spawnClock>=interval&&waves<3){
  g.spawnClock-=interval;spawnGroup(pace);waves++;
  interval=Math.max(.45,baseInterval*spacing[g.waveIndex%spacing.length]);
 }
 if(waves===3)g.spawnClock=Math.min(g.spawnClock,interval);
 const bossTimes=g.stage?.bossTimes;
 for(const [at,key] of (bossTimes?[[bossTimes[0]+45,'first'],[bossTimes[1]+45,'second']]:[[270,'first'],[420,'second']])){
  if(g.t>=at&&!g.milestones[key]){g.milestones[key]=true;openForestChoice(key);return false;}
 }
 const rushes=bossTimes?[[bossTimes[0]-34,'trailRush',10],[bossTimes[1]-42,'groveRush',12],[bossTimes[1]+38,'ridgeRush',14]]
  :[[305,'sporeRush',14],[440,'finalRush',17]];
 for(const [at,key,duration] of rushes){
  if(g.t<at||g.rushFired[key])continue;
  g.rushFired[key]=true;
  if((g.stage&&g.boss)||combatRecovering())continue;
  g.rushUntil=g.t+duration;
  showToast(g.stage?'⚠ 몬스터 무리가 다가오고 있어!':'⚠ 숲의 괴물들이 몰려오고 있어!');
 }
 const lateWave=Math.floor(Math.max(0,g.t-480)/90);
 if(!g.stage&&lateWave>(g.lateWave||0)){g.lateWave=lateWave;if(!combatRecovering()){g.rushUntil=g.t+20;showToast('🌑 숲이 더욱 위험해졌어! 살아남아!');}}
 if(!g.stage&&g.t>=MASTERY_AT&&!g.milestones.mastery){
  g.milestones.mastery=true;
  // Legacy mastery was removed; elapsed survival time grants no hidden upgrade.
 }
 const full=Math.floor((g.stage?Math.min(g.t,g.stage.bossAt):g.t)/60);if(full>g.achievedMinutes){g.achievedMinutes=full;checkpointAchievements();}
 return true;
}
function update(dt){
 if(!g||screen!=='playing'||g.done)return;
 if(Date.now()>=g.missionResetAt)checkpointAchievements();
 const p=g.player;
 const frozen=timeIsSealed();
 g.worldClock+=dt;if(!frozen)g.t+=dt;
 p.invuln=Math.max(0,p.invuln-dt);
 updateEquipment();updateMovement(dt);
 if(!frozen&&!updateEncounters(dt))return;
 for(const id of Object.keys(g.weapons)){
  if(id==='orbit'||id==='vortex'||(id==='book'&&g.bookFamiliar))continue;
  const w=g.weapons[id];w.clock-=dt*rageRate()*moveCastRate();
  if(w.clock<=0){if(fireWeapon(id))w.clock=cooldown(id);else w.clock=0;}
 }
 if(!frozen){
  updateMonsters(dt);
 }
 if(screen!=='playing')return;
 updateShots(dt,!frozen);if(screen!=='playing')return;
 updateBookFamiliar(dt);if(screen!=='playing')return;
 updateOrbit(dt);if(screen!=='playing')return;
 updateVortex(dt);updateTraps(dt);if(screen!=='playing')return;
 updateZones(dt);if(screen!=='playing')return;
 updateLoot(dt);if(screen!=='playing')return;
 updateWorldEffects(dt);
 g.enemies=g.enemies.filter(e=>!e.dead);
 if(g.worldClock-g.lastSample>=1){
  g.lastSample=g.worldClock;g.metrics.aliveByMinute.push([Math.floor(g.t),g.enemies.length]);
  if(g.metrics.aliveByMinute.length>800)g.metrics.aliveByMinute.shift();
 }
 maybeCards();updateHUD();
}
function renderWeaponReport(run){
 const {weaponDamage,weaponKills}=run.metrics;
 const ids=new Set([...Object.keys(run.weapons),...Object.keys(weaponDamage),...Object.keys(weaponKills)]);
 const rows=Array.from(ids,id=>({id,damage:weaponDamage[id]||0,kills:weaponKills[id]||0})).sort((a,b)=>b.damage-a.damage);
 const total=rows.reduce((sum,row)=>sum+row.damage,0);
 const extra=run.totalKills-rows.reduce((sum,row)=>sum+row.kills,0);
 // Allocate the remaining tenths to the largest remainders so displayed shares sum to 100%.
 for(const row of rows){
  row.exact=total?1000*row.damage/total:0;
  row.tenths=Math.floor(row.exact);
 }
 const missing=total?1000-rows.reduce((sum,row)=>sum+row.tenths,0):0;
 for(const row of [...rows].sort((a,b)=>(b.exact-b.tenths)-(a.exact-a.tenths)).slice(0,missing))row.tenths++;
 $('weapon-report').innerHTML='<h3 id="weapon-report-title">무기별 기여도</h3>'+
  '<div class="damage-head"><span>무기</span><span>처치</span><span>피해 비중</span></div>'+
  rows.map(({id,damage,kills,tenths})=>{
   const weapon=W[id],share=tenths/10;
   return `<div class="damage-row">
    <strong>${weapon?skillIcon(id,weapon.icon):''}${weapon?.name??'기타 피해'}</strong>
    <span>${kills.toLocaleString('ko-KR')}마리</span><b>${share}%</b>
    <div class="damage-track" aria-hidden="true"><i style="width:${total?100*damage/total:0}%"></i></div>
   </div>`;
  }).join('')+(extra>0?'<small>무기 외 처치 '+extra.toLocaleString('ko-KR')+'마리</small>':'');
}
function finish(victory){
 if(!g||g.done)return;
 g.done=true;
 const stage=g.stage;
 if(!stage&&!g.debugUsed)saveRunRecord(false);
 const cleared=!!(stage&&victory);
 playSound(cleared?'clear':'end');
 const pickupGold=g.gold,adventureGold=runGold();
 g.gold=adventureGold+(stage&&!g.debugUsed?stageReward(cleared):0);
 saved.gold+=g.gold;checkpointAchievements();persist();setScreen('result');renderStageRecipeRewards();
 saveCombatReport(cleared?'clear':g.player.hp<=0?'defeat':'exit');
 const rate=g.earnedXP?Math.round(100*g.totalXP/g.earnedXP):0;
 $('result-title').textContent=(cleared?'승리':g.player.hp<=0?'패배':'모험 종료')+(stage?' · 스테이지 '+stage.id:' · 무한 생존');
 if(cleared)successCheck($('result-title'));
 if(cleared&&g.stageResult?.first)rewardBurst();
 $('result-desc').textContent=stage?(cleared&&stage.id===STAGES.length?'모든 지역의 스테이지를 클리어했어요.':stage.name):'숲에서 모은 골드와 생존 기록을 확인하세요.';
 const next=$('next-stage');
 next.classList.toggle('hidden',!cleared||stage.id>=STAGES.length||!!g.debugUsed);
 $('result-rank-btn').classList.toggle('hidden',!!stage);
 $('result-stage-map').hidden=!stage;
 $('result').querySelector('.big-board').scrollTop=0;
 const records=$('result').querySelector('.result-records');
 if(records)records.scrollTop=0;
 $('retry').classList.toggle('primary',next.classList.contains('hidden'));
 $('result-time').textContent=fmt(g.t);
 const money=$('result-money'),amount=g.gold;
 money.textContent=`+${amount.toLocaleString('ko-KR')} G`;
 if(amount>0&&!reducedMotion.matches&&money.ownerDocument){
  const run=g,start=performance.now();
  const count=now=>{
   if(screen!=='result'||g!==run)return;
   const t=clamp((now-start)/520,0,1);
   money.textContent='+'+Math.round(amount*(1-(1-t)**3)).toLocaleString('ko-KR')+' G';
   if(t<1)requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
 }
 renderWeaponReport(g);
 const a=[[stage?'탐험 지역':'최종 위험도',stage?.chapter??difficulty().label],['레벨','Lv.'+g.player.level],
 ['처치 수',g.totalKills.toLocaleString('ko-KR')+'마리'],['총 피해',Math.round(g.totalDamage).toLocaleString('ko-KR')],
 ['보석 회수율',rate+'%'],['피격',g.hitCount+'회'],['첫 개화',Object.keys(g.metrics.bloomAt||{}).length?fmt(Math.min(...Object.values(g.metrics.bloomAt))):'없음'],
 ['첫 각성',Object.keys(g.metrics.awakeningAt||{}).length?fmt(Math.min(...Object.values(g.metrics.awakeningAt))):'없음']];
 if(g.metrics.lastHit)a.push([g.player.hp<=0?'마지막 피해':'최근 피격',g.metrics.lastHit.reason]);
 a.unshift(['수집 골드',pickupGold.toLocaleString('ko-KR')+' G'],['생존 보상',(adventureGold-pickupGold).toLocaleString('ko-KR')+' G']);
 if(g.stageResult&&cleared){
  const r=g.stageResult;
  a.push(['이번 훈장',[1,2,4].map((bit,index)=>(r.medals&bit?'✦ ':'◇ ')+['완주','신속','도전'][index]).join(' · ')],['완주 보상',r.clearGold+' G']);
  if(r.medalGold)a.push(['새 훈장 보너스',r.medalGold+' G']);
  if(r.chapterGold)a.push(['지역 완주 보너스',r.chapterGold+' G']);
  if(r.tickets)a.push(['캡슐 교환권','+'+r.tickets+'장']);
 }
 $('result-grid').innerHTML=a.map(([k,v])=>`<div class="result-stat"><small>${k}</small><b>${v}</b></div>`).join('');
 fitInfoPanel(records);
 updateHUD();
}
let shownLoadout='',shownPassives='';
const lastCounterPop=new WeakMap();
function hudText(id,value){
 const el=$(id);
 if(el.textContent===value)return;
 const increase=Number(value)>Number(el.textContent);
 el.textContent=value;
 if(!increase||!['gold-hud','kills-hud'].includes(id)||screen!=='playing'||reducedMotion.matches||!el.animate)return;
 const now=performance.now();
 if(now-(lastCounterPop.get(el)??-Infinity)<240)return;
 lastCounterPop.set(el,now);
 el.animate([{transform:'scale(1)'},{transform:'scale(1.22)',offset:.35},{transform:'scale(1)'}],{duration:196,easing:'ease-out'});
}
function hudData(el,key,value){
 const text=String(value);
 if(el.dataset[key]!==text)el.dataset[key]=text;
}
function hudFill(id,ratio){
 const fill=$(id),width=Math.round(clamp(ratio,0,1)*1000)/10+'%';
 if(fill.style.width!==width)fill.style.width=width;
}
