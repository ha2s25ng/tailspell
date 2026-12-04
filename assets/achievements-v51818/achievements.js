(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_ACHIEVEMENTS=api;})(globalThis,()=>{
 'use strict';
 const MAX=99999999,weaponIds=['star','cannon','orbit','moon','bubble','bloom','cloud','ribbon','book','comet','frost','vortex','seed','bell','feather'];
 const groups=[['stage','탐험','./assets/lobby-icons-v5618/paw.webp'],['survival','생존','./assets/lobby-icons-v5618/crown.webp'],['combat','전투','./assets/lobby-icons-v5618/wand.webp'],['magic','마법','./assets/skills-v5127/star.webp'],['collection','수집','./assets/capsule-v5916/album-cover.webp'],['journey','여정','./assets/lobby-icons-v5618/bag.webp']].map(([id,name,icon])=>Object.freeze({id,name,icon}));
 const rows=[
  ['stage-1','stage','숲으로 난 첫길','스테이지 1 클리어','stages',1,150,0],
  ['stage-5','stage','정원 산책 완료','스테이지 5 클리어','stages',5,300,0],
  ['stage-10','stage','황혼을 지나','스테이지 10 클리어','stages',10,500,1],
  ['stage-20','stage','멀리 온 발자국','스테이지 20 클리어','stages',20,850,1],
  ['stage-30','stage','별의 경계 너머','스테이지 30 클리어','stages',30,1200,2],
  ['survive-3','survival','가볍게 몸풀기','생존모드에서 3분 생존','survival',180,150,0],
  ['survive-6','survival','여섯 분의 용기','생존모드에서 6분 생존','survival',360,300,0],
  ['survive-10','survival','밤이 와도 씩씩하게','생존모드에서 10분 생존','survival',600,500,1],
  ['survive-15','survival','지치지 않는 꼬리','생존모드에서 15분 생존','survival',900,850,1],
  ['survive-20','survival','숲에 남은 전설','생존모드에서 20분 생존','survival',1200,1200,2],
  ['kills-100','combat','작은 수호자','몬스터 누적 100마리 처치','kills',100,150,0],
  ['kills-1000','combat','숲의 해결사','몬스터 누적 1,000마리 처치','kills',1000,350,0],
  ['kills-5000','combat','끈질긴 사냥꾼','몬스터 누적 5,000마리 처치','kills',5000,700,1],
  ['boss-1','combat','첫 번째 맞대결','보스 누적 1마리 처치','bosses',1,200,0],
  ['boss-10','combat','덩치만 크잖아','보스 누적 10마리 처치','bosses',10,600,1],
  ['bloom-1','magic','첫 개화','아무 무기나 1차 개화 달성','blooms',1,250,0],
  ['bloom-3','magic','피어나는 마법','서로 다른 무기 3종 1차 개화','blooms',3,500,0],
  ['awake-1','magic','완성된 조합','아무 무기나 2차 각성 달성','awakenings',1,750,1],
  ['awake-5','magic','다섯 가지 비밀','서로 다른 무기 5종 2차 각성','awakenings',5,1000,2],
  ['awake-10','magic','마법의 대가','서로 다른 무기 10종 2차 각성','awakenings',10,1500,3],
  ['photos-10','collection','첫 번째 추억 묶음','서로 다른 포토카드 10장 수집','photos',10,100,0],
  ['photos-30','collection','찰칵, 또 한 장','서로 다른 포토카드 30장 수집','photos',30,200,0],
  ['photos-50','collection','반짝이는 순간들','서로 다른 포토카드 50장 수집','photos',50,300,0],
  ['photos-100','collection','백 장의 추억','서로 다른 포토카드 100장 수집','photos',100,500,1],
  ['costumes-5','collection','오늘은 뭘 입을까','기본 의상을 제외한 코스튬 5종 보유','costumes',5,400,1],
  ['plays-1','journey','첫 발자국','모험 1회 시작','plays',1,100,0],
  ['plays-10','journey','단골 모험가','모험 10회 시작','plays',10,200,0],
  ['plays-30','journey','또 만나, 숲','모험 30회 시작','plays',30,400,1],
  ['draws-10','journey','캡슐 속 작은 선물','캡슐 누적 10개 뽑기','draws',10,300,1],
  ['dori','journey','함께라서 든든해','도리 캐릭터 해금','dori',1,500,0]
 ];
 const entries=rows.map(([id,group,name,description,metric,target,gold,tickets])=>Object.freeze({id,group,name,description,metric,target,gold,tickets})),ids=new Set(entries.map(a=>a.id));
 const integer=(n,max=MAX)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
 const unique=(list,allow)=>[...new Set(Array.isArray(list)?list.filter(id=>allow.has(id)):[])];
 const weaponSet=new Set(weaponIds);
 // Versions 5.18.18–19 stored claimed IDs without amounts. Preserve what those
 // players received, then offer only the increase under the new reward table.
 const originalRewards={
  'stage-1':[50,0],'stage-5':[80,0],'stage-10':[120,0],'stage-20':[180,0],'stage-30':[0,2],
  'survive-3':[40,0],'survive-6':[70,0],'survive-10':[110,0],'survive-15':[160,0],'survive-20':[0,1],
  'kills-100':[40,0],'kills-1000':[80,0],'kills-5000':[140,0],'boss-1':[60,0],'boss-10':[120,0],
  'bloom-1':[60,0],'bloom-3':[100,0],'awake-1':[0,1],'awake-5':[150,0],'awake-10':[0,2],
  'photos-10':[40,0],'photos-30':[60,0],'photos-50':[90,0],'photos-100':[140,0],'costumes-5':[100,0],
  'plays-1':[30,0],'plays-10':[70,0],'plays-30':[120,0],'draws-10':[60,0],dori:[100,0]
 };
 function normalize(raw){return {
  version:2,legacyImported:raw?.legacyImported===true,
  claimed:unique(raw?.claimed,ids),kills:integer(raw?.kills),bosses:integer(raw?.bosses),survival:integer(raw?.survival),
  paid:Object.fromEntries(unique(raw?.claimed,ids).map(id=>{const entry=entries.find(e=>e.id===id),before=raw?.paid?.[id],original=originalRewards[id]||[0,0];return [id,before&&typeof before==='object'?{gold:integer(before.gold,entry.gold),tickets:integer(before.tickets,entry.tickets)}:{gold:original[0],tickets:original[1]}];})),
  blooms:unique(raw?.blooms,weaponSet),awakenings:unique(raw?.awakenings,weaponSet)
 };}
 function migrate(save,context={}){
  const a=normalize(save.achievements);if(a.legacyImported)return save;
  const runs=(Array.isArray(context.runs)?context.runs:[]).slice(0,50).filter(r=>r&&r.debug_used!==true&&r.winner!==true);
  // Only use records retained on this device; missing historical totals are not guessed.
  a.kills=Math.max(a.kills,integer(runs.reduce((sum,r)=>sum+integer(r.kills),0)));
  a.survival=Math.max(a.survival,...runs.map(r=>integer(r.survival_seconds)));
  const records=Object.values(save.stageRecords||{});
  a.bosses=Math.max(a.bosses,integer(records.reduce((sum,r)=>sum+integer(r?.clears)*3,0)));
  for(const recipe of context.recipes||[])if((save.awakeningDiscoveries||[]).includes(recipe.id)&&weaponSet.has(recipe.weapon)){
   if(!a.awakenings.includes(recipe.weapon))a.awakenings.push(recipe.weapon);
   if(!a.blooms.includes(recipe.weapon))a.blooms.push(recipe.weapon);
  }
  for(const r of runs)for(const w of Array.isArray(r.loadout?.weapons)?r.loadout.weapons:[])if(w&&weaponSet.has(w.id)){
   if(w.level===7||w.stage>=1)if(!a.blooms.includes(w.id))a.blooms.push(w.id);
   if(w.stage===2&&!a.awakenings.includes(w.id))a.awakenings.push(w.id);
  }
  a.legacyImported=true;return {...save,achievements:a};
 }
 function record(save,run,checkpoint={}){
  if(!run||run.debugUsed)return {save,checkpoint};
  const a=normalize(save.achievements),kills=integer(run.kills),bosses=integer(run.bosses);
  a.kills=integer(a.kills+Math.max(0,kills-integer(checkpoint.kills)));
  a.bosses=integer(a.bosses+Math.max(0,bosses-integer(checkpoint.bosses)));
  if(!run.stage)a.survival=Math.max(a.survival,integer(run.time));
  a.blooms=unique([...a.blooms,...(run.blooms||[])],weaponSet);
  a.awakenings=unique([...a.awakenings,...(run.awakenings||[])],weaponSet);
  return {save:{...save,achievements:a},checkpoint:{kills,bosses}};
 }
 function values(save){const a=normalize(save.achievements);return {
  stages:integer(save.stagesCleared,30),survival:a.survival,kills:a.kills,bosses:a.bosses,blooms:a.blooms.length,awakenings:a.awakenings.length,
  photos:new Set(save.photosOwned||[]).size,costumes:new Set((save.costumesOwned||[]).filter(id=>id!=='default'&&!id.startsWith('victory-'))).size,
  plays:integer(save.stats?.plays),draws:integer(save.drawCount),dori:(save.charactersOwned||[]).includes('dori')?1:0
 };}
 function list(save){const v=values(save),a=normalize(save.achievements),claimed=new Set(a.claimed);return entries.map(e=>{
  const current=Math.min(e.target,v[e.metric]),complete=current>=e.target,taken=claimed.has(e.id);
  const gold=taken?Math.max(0,e.gold-a.paid[e.id].gold):e.gold,tickets=taken?Math.max(0,e.tickets-a.paid[e.id].tickets):e.tickets,adjustment=taken&&(gold>0||tickets>0);
  return {...e,...(adjustment?{gold,tickets}:{}),current,complete,claimed:taken,adjustment,status:adjustment?'ready':taken?'claimed':complete?'ready':'active'};
 });}
 function claim(save,requested){
  const wanted=requested==='all'?null:new Set(Array.isArray(requested)?requested:[requested]);
  const rewards=list(save).filter(a=>a.status==='ready'&&(!wanted||wanted.has(a.id)));
  if(!rewards.length)return null;
  const gold=rewards.reduce((n,r)=>n+r.gold,0),tickets=rewards.reduce((n,r)=>n+r.tickets,0),a=normalize(save.achievements);
  for(const reward of rewards){if(!a.claimed.includes(reward.id))a.claimed.push(reward.id);const total=entries.find(e=>e.id===reward.id);a.paid[reward.id]={gold:total.gold,tickets:total.tickets};}
  return {save:{...save,gold:integer(integer(save.gold)+gold),capsuleTickets:integer(integer(save.capsuleTickets)+tickets),achievements:a},rewards,gold,tickets};
 }
 return Object.freeze({entries:Object.freeze(entries),groups:Object.freeze(groups),normalize,migrate,record,values,list,claim});
});
