(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_MISSIONS=api;})(globalThis,()=>{
 'use strict';
 const MAX=99999999,DAY=86400000,WEEK=DAY*7,KST=32400000,SUNDAY=Date.UTC(1970,0,4,13);
 const integer=n=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(MAX,Math.floor(n))):0;
 const definitions={
  daily:[
   ['daily-play','오늘의 첫 산책','한 판에서 2분 이상 모험하기','plays',1,150,0],
   ['daily-kills','숲길 정리','몬스터 300마리 처치하기','kills',300,250,0],
   ['daily-time','차곡차곡 발자국','합계 10분 모험하기','time',600,300,0],
   ['daily-bosses','작은 승리 두 번','보스 2마리 처치하기','bosses',2,300,0],
   ['daily-all','오늘의 장비 상자','일일 미션 4개 모두 달성하기','objectives',4,0,1]
  ],
  weekly:[
   ['weekly-play','이번 주의 모험가','2분 이상 모험한 판 10회 달성하기','plays',10,1000,0],
   ['weekly-kills','숲의 든든한 친구','몬스터 5,000마리 처치하기','kills',5000,1200,0],
   ['weekly-time','함께 걸은 시간','합계 2시간 모험하기','time',7200,1500,0],
   ['weekly-bosses','큰 발자국을 따라','보스 20마리 처치하기','bosses',20,1300,0],
   ['weekly-all','이번 주의 장비 꾸러미','주간 미션 4개 모두 달성하기','objectives',4,0,3]
  ]
 };
 const entries=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([period,rows])=>[period,Object.freeze(rows.map(([id,name,description,metric,target,gold,boxes])=>Object.freeze({id,name,description,metric,target,gold,boxes,tickets:0,group:period})))])));
 const groups=Object.freeze([{id:'daily',name:'일일 미션',icon:'./assets/lobby-icons-v5618/paw.webp'},{id:'weekly',name:'주간 미션',icon:'./assets/lobby-icons-v5618/crown.webp'}]);
 function periods(now=Date.now()){
  const time=Number.isFinite(now)?now:Date.now(),day=Math.floor((time+KST)/DAY)*DAY-KST,week=SUNDAY+Math.floor((time-SUNDAY)/WEEK)*WEEK;
  return {daily:{key:String(day),start:day,end:day+DAY},weekly:{key:String(week),start:week,end:week+WEEK}};
 }
 function normalize(raw,now=Date.now()){
  const dates=periods(now),result={version:1};
  for(const period of ['daily','weekly']){
   const source=raw?.[period]?.key===dates[period].key?raw[period]:{},ids=new Set(entries[period].map(e=>e.id));
   result[period]={key:dates[period].key,progress:Object.fromEntries(['plays','kills','time','bosses'].map(k=>[k,integer(source.progress?.[k])])),claimed:[...new Set(Array.isArray(source.claimed)?source.claimed.filter(id=>ids.has(id)):[])]};
  }
  return result;
 }
 function checkpoint(run={},now=Date.now()){
  const p=periods(now);return {time:integer(run.time),kills:integer(run.kills),bosses:integer(run.bosses),played:run.time>=120,keys:{daily:p.daily.key,weekly:p.weekly.key}};
 }
 function record(save,run,previous={},now=Date.now()){
  if(!run||run.debugUsed)return {save,checkpoint:previous};
  const missions=normalize(save.missions,now),next=checkpoint(run,now),dates=periods(now);
  const delta={kills:Math.max(0,next.kills-integer(previous.kills)),bosses:Math.max(0,next.bosses-integer(previous.bosses)),time:Math.max(0,next.time-integer(previous.time)),plays:next.played&&!previous.played?1:0};
  // The engine checkpoints at the reset boundary. Do not carry any uncommitted
  // progress from an expired period into the newly opened period.
  for(const period of ['daily','weekly'])if(!previous.keys?.[period]||previous.keys[period]===dates[period].key){
   for(const [key,value]of Object.entries(delta))missions[period].progress[key]=integer(missions[period].progress[key]+value);
  }
  next.played=!!previous.played||next.played;
  return {save:{...save,missions},checkpoint:next};
 }
 function list(save,period='daily',now=Date.now()){
  if(!entries[period])return [];
  const state=normalize(save.missions,now)[period],progress=state.progress;
  const objectives=entries[period].filter(e=>e.metric!=='objectives'&&progress[e.metric]>=e.target).length;
  return entries[period].map(e=>{const current=Math.min(e.target,e.metric==='objectives'?objectives:progress[e.metric]),complete=current>=e.target,claimed=state.claimed.includes(e.id);return {...e,current,complete,claimed,status:claimed?'claimed':complete?'ready':'active'};});
 }
 function claim(save,period,requested='all',now=Date.now()){
  const wanted=requested==='all'?null:new Set(Array.isArray(requested)?requested:[requested]),rewards=list(save,period,now).filter(e=>e.status==='ready'&&(!wanted||wanted.has(e.id)));
  if(!rewards.length)return null;
  const missions=normalize(save.missions,now),gold=rewards.reduce((n,e)=>n+e.gold,0),boxes=rewards.reduce((n,e)=>n+e.boxes,0);
  for(const reward of rewards)missions[period].claimed.push(reward.id);
  return {save:{...save,gold:integer(integer(save.gold)+gold),equipmentBoxTickets:integer(integer(save.equipmentBoxTickets)+boxes),missions},rewards,gold,boxes,tickets:0};
 }
 function ready(save,now=Date.now()){return ['daily','weekly'].reduce((n,p)=>n+list(save,p,now).filter(e=>e.status==='ready').length,0);}
 function nextReset(now=Date.now()){const p=periods(now);return Math.min(p.daily.end,p.weekly.end);}
 return Object.freeze({entries,groups,periods,normalize,checkpoint,record,list,claim,ready,nextReset});
});
