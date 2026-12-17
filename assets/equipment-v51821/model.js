(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_EQUIPMENT=api;})(globalThis,()=>{
 'use strict';
 const grades=['C','B','A','S'],colors={C:'#e9ece8',B:'#83bd84',A:'#78aeea',S:'#eed06b'},weights=[85,12,2.9,.1];
 const slots=[{id:'toy',name:'장난감',icon:'bone'},{id:'harness',name:'하네스',icon:'walk'},{id:'collar',name:'목줄',icon:'star'},{id:'tag',name:'인식표',icon:'tag'}];
 const rows=[
  ['bone','별 봉제 뼈다귀','toy',{tempo:[.02,.05,.12,.20],area:[0,.04,.10,.20],attack:[0,0,.05,.10]},'powerSurge','12초마다 4초 동안 공격력 20%, 공격속도 15%가 증가합니다.'],
  ['tennis','테니스 공','toy',{area:[.03,.06,.14,.25],boss:[0,.03,.08,.15],attack:[0,0,.05,.10]},'splash','5초마다 적중한 적 주변에 작은 충격파를 냅니다. 피해 30%, 주변 최대 5마리.'],
  ['duck','삑삑이 오리','toy',{boss:[.05,.10,.20,.35],tempo:[0,.02,.05,.10],crit:[0,0,.02,.05]},'bossStrike','보스에게 5초마다 추가 타격을 줍니다. 적중 피해의 50%.'],
  ['walk','산책 하네스','harness',{hp:[10,25,60,100],guard:[0,.02,.05,.10],healing:[0,0,.10,.25]},'lastStand','모험당 한 번 치명상을 막고 체력 1로 생존하며 2초간 무적이 됩니다.'],
  ['bell','방울 하네스','harness',{guard:[.01,.03,.07,.12],hp:[0,10,30,60],bulletGuard:[0,0,.03,.06]},'periodicShield','20초마다 최대 체력 15%의 보호막을 얻습니다. 10초 유지, 중첩 없음.'],
  ['ribbon','리본 하네스','harness',{hp:[5,15,35,60],healing:[0,.15,.35,.60],immunity:[0,0,.10,.25]},'overhealShield','초과 회복을 보호막으로 바꿉니다. 최대 체력 15%까지, 8초 유지.'],
  ['star','별빛 목줄','collar',{attack:[.03,.07,.15,.25],crit:[0,.02,.05,.08],boss:[0,0,.10,.20]},'basicEcho','8초마다 기본무기가 한 번 더 공격합니다. 추가 공격 피해 50%.'],
  ['fang','송곳니 목줄','collar',{crit:[.01,.03,.07,.12],critDamage:[0,.10,.25,.50],attack:[0,0,.05,.10]},'criticalBurst','치명타 적중 시 주변에 피해 25%의 별빛 폭발을 냅니다. 최대 5마리, 재사용 3초.'],
  ['leaf','숲빛 목줄','collar',{attack:[.02,.05,.12,.20],speed:[0,.02,.05,.10],boss:[0,0,.05,.10]},'finisher','체력이 30% 이하인 일반 적에게 주는 피해가 20% 증가합니다.'],
  ['tag','발바닥 인식표','tag',{xp:[.03,.06,.12,.20],gold:[0,.05,.15,.30],magnet:[0,0,.50,1]},'bossGold','보스 처치 골드가 50% 증가합니다.']
 ];
 const entries=rows.map(([id,name,slot,stats,effect,description])=>Object.freeze({id,name,slot,stats:Object.freeze(Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,Object.freeze(v)]))),effect,description,art:'./assets/equipment-v51821/art/'+id+'.webp'}));

 const labels={attack:'공격력',crit:'치명타 확률',critDamage:'치명타 피해',boss:'보스 피해',hp:'최대 체력',guard:'받는 피해 감소',bulletGuard:'탄환 피해 감소',healing:'회복량',immunity:'피격 후 무적시간',tempo:'공격속도',area:'공격 범위',speed:'이동속도',xp:'경험치 획득',gold:'전투 골드',magnet:'보석 획득 반경'};
 const caps={attack:1,crit:.40,critDamage:1.5,boss:1.2,hp:400,guard:.35,bulletGuard:.30,healing:1.5,immunity:.75,tempo:.60,area:.90,speed:.30,xp:.60,gold:1,magnet:3};
 const affixes=[
  ['power','맹공','공격력 +2%',{attack:.02}],['haste','가벼운 주문','공격속도 +2%',{tempo:.02}],
  ['focus','정조준','치명타 확률 +1%p',{crit:.01}],['edge','날카로운 발톱','치명타 피해 +5%p',{critDamage:.05}],
  ['hunter','사냥 본능','보스 피해 +3%',{boss:.03}],['wide','큰 울림','공격 범위 +3%',{area:.03}],
  ['vitality','튼튼한 체질','최대 체력 +8',{hp:8}],['guard','단단한 털','받는 피해 1.5% 감소',{guard:.015}],
  ['recovery','회복의 숨결','회복량 +5%',{healing:.05}],['study','호기심','경험치 획득 +2%',{xp:.02}],
  ['gather','보물 찾기','경험치 획득 반경 +10%',{magnet:.10}],['breeze','산들 발걸음','이동속도 +1.5%',{speed:.015}],
  ['echo','반짝 연사','12초마다 기본무기가 피해 30%로 추가 공격해요.',null,'echo'],
  ['burst','작은 별폭발','6초마다 적중한 적 주변 최대 3마리에게 피해 20%의 폭발을 일으켜요.',null,'burst'],
  ['barrier','작은 수호별','24초마다 최대 체력 5%의 보호막을 얻어요. 6초 유지.',null,'barrier'],
  ['leech','생명의 불꽃','10초마다 공격 적중 시 최대 체력 1%를 회복해요.',null,'leech'],
  ['mark','추가 사냥','8초마다 보스에게 적중 피해 30%의 추가 타격을 줘요.',null,'mark'],
  ['push','바람 충격','6초마다 적중한 일반 적을 짧게 밀쳐요.',null,'push']
 ].map(([id,name,description,stats,proc])=>Object.freeze({id,name,description,stats:stats||{},proc:proc||null}));
 const successRates=Object.freeze([100,70,50,30,20]);
 const affixMap=new Map(affixes.map(a=>[a.id,a])),pity=40,maxEnhance=5,gradePower=[1,1,1.20,1.60];
 const integer=(v,max=99999999)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
 function item(key){if(typeof key!=='string')return null;const [id,grade,...rest]=key.split(':');if(rest.length||!grades.includes(grade))return null;const base=entries.find(e=>e.id===id);if(!base)return null;return {...base,grade,key,color:colors[grade],rank:grades.indexOf(grade),enhance:0,affixes:[]};}
 function normalize(raw){
  const items=[],used=new Set();let nextId=1;
  if(raw?.version===2&&Array.isArray(raw.items)){
   for(const x of raw.items.slice(0,100000)){if(!item(x?.key)||typeof x.uid!=='string'||!/^eq[1-9][0-9]{0,8}$/.test(x.uid)||used.has(x.uid))continue;
    used.add(x.uid);const enhance=integer(x.enhance,maxEnhance),extra=[...new Set(Array.isArray(x.affixes)?x.affixes.filter(id=>affixMap.has(id)):[])].slice(0,maxEnhance);
    items.push({uid:x.uid,key:x.key,enhance,affixes:extra,investedGold:integer(x.investedGold)});nextId=Math.max(nextId,Number(x.uid.slice(2))+1);
   }
  }else if(raw?.inventory&&typeof raw.inventory==='object'&&!Array.isArray(raw.inventory)){
   for(const [key,value] of Object.entries(raw.inventory)){if(!item(key))continue;const count=Math.min(integer(value,999999),100000-items.length);for(let i=0;i<count;i++)items.push({uid:'eq'+nextId++,key,enhance:0,affixes:[],investedGold:0});}
  }
  const inventory={},equipped={},equippedInstances={};
  for(const x of items)inventory[x.key]=(inventory[x.key]||0)+1;
  for(const slot of slots){
   const ref=raw?.equippedInstances?.[slot.id],entry=ref?items.find(x=>x.uid===ref):items.find(x=>x.key===raw?.equipped?.[slot.id]);
   if(entry&&item(entry.key).slot===slot.id){equipped[slot.id]=entry.key;equippedInstances[slot.id]=entry.uid;}
  }
  return {version:2,items,inventory,equipped,equippedInstances,nextId:Math.max(nextId,integer(raw?.nextId,999999999)),dryCount:integer(raw?.dryCount,pity-1),draws:integer(raw?.draws),merges:integer(raw?.merges),enhancements:integer(raw?.enhancements),enhancementAttempts:integer(raw?.enhancementAttempts??raw?.enhancements)};
 }
 function finish(save,data){return {...save,equipment:normalize(data)};}
 function instances(save){const data=normalize(save?.equipment);return data.items.map(x=>({...item(x.key),...x,count:1,equipped:data.equippedInstances[item(x.key).slot]===x.uid})).sort((a,b)=>b.rank-a.rank||a.slot.localeCompare(b.slot)||a.id.localeCompare(b.id)||b.enhance-a.enhance||Number(a.uid.slice(2))-Number(b.uid.slice(2)));}
 function owned(save){const data=normalize(save?.equipment);return Object.entries(data.inventory).map(([key,count])=>({...item(key),count,equipped:data.equipped[item(key).slot]===key})).sort((a,b)=>b.rank-a.rank||a.slot.localeCompare(b.slot)||a.id.localeCompare(b.id));}
 function get(save,ref){const list=instances(save);return list.find(e=>e.uid===ref)||list.find(e=>e.key===ref&&e.equipped)||list.find(e=>e.key===ref)||null;}
 function numbers(entry){const scale=gradePower[entry.rank]*(1+.04*(entry.enhance||0));return Object.fromEntries(Object.entries(entry.stats).map(([k,v])=>[k,Math.round(v[entry.rank]*scale*10000)/10000]).filter(([,v])=>v>0));}
 function describe(entry){return Object.entries(numbers(entry)).map(([key,value])=>({key,label:labels[key],value,text:'+'+(key==='hp'?Number(value.toFixed(1)):key==='immunity'?Number(value.toFixed(2))+'초':Number((value*100).toFixed(2))+(['crit','critDamage'].includes(key)?'%p':'%'))}));}
 function totals(save){const data=normalize(save?.equipment),stats=Object.fromEntries(Object.keys(labels).map(k=>[k,0])),effects=[],procs={};
  for(const ref of Object.values(data.equippedInstances)){const entry=get({equipment:data},ref);for(const [k,v] of Object.entries(numbers(entry)))stats[k]+=v;if(entry.grade==='S')effects.push(entry.effect);
   for(const id of entry.affixes.slice(0,entry.enhance)){const a=affixMap.get(id);for(const [k,v] of Object.entries(a.stats))stats[k]+=v;if(a.proc)procs[a.proc]=(procs[a.proc]||0)+1;}
  }
  for(const key of Object.keys(stats))stats[key]=Math.min(caps[key],Math.round(stats[key]*10000)/10000);
  return {...stats,effects,procs,loadout:{...data.equipped},instances:{...data.equippedInstances}};
 }
 function equip(save,ref){const data=normalize(save.equipment),entry=get({equipment:data},ref);if(!entry)return null;
  if(data.equippedInstances[entry.slot]===entry.uid){delete data.equippedInstances[entry.slot];delete data.equipped[entry.slot];}
  else{data.equippedInstances[entry.slot]=entry.uid;data.equipped[entry.slot]=entry.key;}return finish(save,data);
 }
 function mergeQuote(save,ref){const entry=get(save,ref);if(!entry||entry.grade==='S')return null;
  const rest=instances(save).filter(e=>e.uid!==entry.uid&&e.key===entry.key).sort((a,b)=>a.enhance-b.enhance||Number(a.equipped)-Number(b.equipped)||a.uid.localeCompare(b.uid));
  const materials=[entry,...rest.slice(0,2)],next={...item(entry.id+':'+grades[entry.rank+1]),uid:entry.uid,enhance:0,affixes:[],investedGold:0};
  return {entry,materials,item:next,refund:0,can:materials.length===3};
 }
 function merge(save,ref){const q=mergeQuote(save,ref);if(!q?.can)return null;const data=normalize(save.equipment),used=new Set(q.materials.map(e=>e.uid));
  data.items=data.items.filter(e=>!used.has(e.uid));data.items.push({uid:q.item.uid,key:q.item.key,enhance:0,affixes:[],investedGold:0});
  if(q.materials.some(e=>data.equippedInstances[e.slot]===e.uid)){data.equippedInstances[q.item.slot]=q.item.uid;data.equipped[q.item.slot]=q.item.key;}data.merges=integer(data.merges+1);
  return {save:finish(save,data),from:q.entry,item:q.item,materials:q.materials,refund:q.refund};
 }
 const roll=random=>{const r=random();return Number.isFinite(r)?Math.max(0,Math.min(.999999999,r)):0;};
 function add(save,key,extra={}){const data=normalize(save.equipment),base=item(key);if(!base)return null;let id=integer(data.nextId,999999999)||1;const used=new Set(data.items.map(e=>e.uid));while(used.has('eq'+id))id=id>=999999999?1:id+1;const uid='eq'+id;data.items.push({uid,key,enhance:integer(extra.enhance,maxEnhance),affixes:Array.isArray(extra.affixes)?extra.affixes:[],investedGold:integer(extra.investedGold)});data.nextId=id+1;const next=finish(save,data);return {save:next,item:get(next,uid)};}
 function drawWeights(save){return normalize(save?.equipment).dryCount>=pity-1?[0,0,100-weights[3],weights[3]]:weights.slice();}
 function grant(save,random=Math.random){const data=normalize(save.equipment),forced=data.dryCount>=pity-1,chances=drawWeights({equipment:data});let cursor=roll(random)*100,index=chances.findIndex(weight=>(cursor-=weight)<0);
  const grade=grades[index],base=entries[Math.floor(roll(random)*entries.length)],added=add({...save,equipment:data},base.id+':'+grade);
  added.save.equipment.dryCount=index>=2?0:Math.min(pity-1,data.dryCount+1);added.save.equipment.draws=integer(data.draws+1);
  return {save:added.save,reward:{type:'equipment',item:added.item,duplicate:false,count:1,guaranteed:forced,refund:0}};
 }
 function enhanceQuote(save,ref){const entry=get(save,ref);if(!entry||entry.enhance>=maxEnhance)return null;
  const material=instances(save).find(e=>e.uid!==entry.uid&&e.key===entry.key&&e.enhance===0&&!e.affixes.length&&!e.equipped);
  const cost=Math.round([100,180,320,550,900][entry.enhance]*[1,1.5,2.5,4][entry.rank]),shortfall=Math.max(0,cost-(save.gold||0));
  return {entry,material,cost,shortfall,chance:successRates[entry.enhance],failureLevel:Math.max(0,entry.enhance-1),can:!!material&&!shortfall};
 }
 function enhance(save,ref,random=Math.random){const q=enhanceQuote(save,ref);if(!q?.can)return null;
  const draw=purpose=>roll(()=>random(purpose)),data=normalize(save.equipment),entry=data.items.find(e=>e.uid===q.entry.uid),success=draw('success')*100<q.chance,before=entry.enhance;
  entry.investedGold=(entry.investedGold||0)+q.cost;let affix=null,reactivated=false,outcome='success';
  if(success){
   entry.enhance++;
   if(entry.affixes[entry.enhance-1]){affix=affixMap.get(entry.affixes[entry.enhance-1]);reactivated=true;}
   else{const pool=affixes.filter(a=>!entry.affixes.includes(a.id));affix=pool[Math.floor(draw('affix')*pool.length)];entry.affixes.push(affix.id);}
   data.enhancements=integer(data.enhancements+1);
  }else{
   const failure=draw('failure');
   outcome=failure<.10?'destroyed':failure<.40?'downgrade':'failure';
   if(outcome==='downgrade')entry.enhance=Math.max(0,before-1);
   if(outcome==='destroyed'){data.items=data.items.filter(e=>e.uid!==entry.uid);if(data.equippedInstances[q.entry.slot]===entry.uid){delete data.equippedInstances[q.entry.slot];delete data.equipped[q.entry.slot];}}
  }
  data.items=data.items.filter(e=>e.uid!==q.material.uid);data.enhancementAttempts=integer(data.enhancementAttempts+1);
  const next=finish({...save,gold:save.gold-q.cost},data);
  return {save:next,from:q.entry,item:outcome==='destroyed'?null:get(next,entry.uid),materials:[q.entry,q.material],affix,reactivated,success,outcome,cost:q.cost,chance:q.chance};
 }
 return Object.freeze({grades:Object.freeze(grades),colors:Object.freeze(colors),weights:Object.freeze(weights),slots:Object.freeze(slots.map(Object.freeze)),entries:Object.freeze(entries),labels:Object.freeze(labels),affixes:Object.freeze(affixes),successRates,pity,maxEnhance,normalize,item,get,owned,instances,numbers,describe,totals,equip,mergeQuote,merge,add,drawWeights,grant,enhanceQuote,enhance});
});
