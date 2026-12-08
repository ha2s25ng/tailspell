(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_EQUIPMENT=api;})(globalThis,()=>{
 'use strict';
 const grades=['C','B','A','S'],colors={C:'#e9ece8',B:'#83bd84',A:'#78aeea',S:'#eed06b'},weights=[60,28,10,2];
 const slots=[{id:'toy',name:'장난감',icon:'bone'},{id:'harness',name:'하네스',icon:'walk'},{id:'collar',name:'목줄',icon:'star'},{id:'tag',name:'인식표',icon:'tag'}];
 const rows=[
  ['bone','별 봉제 뼈다귀','toy',{tempo:[.02,.05,.12,.20],area:[0,.04,.10,.20],attack:[0,0,.05,.10]},'bossMagnet','보스를 처치하면 필드의 경험치를 전부 회수합니다.'],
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
 const entries=rows.map(([id,name,slot,stats,effect,description])=>Object.freeze({id,name,slot,stats:Object.freeze(Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,Object.freeze(v)]))),effect,description,art:'./assets/equipment-v51821/art/'+id+'.png'}));
 const labels={attack:'공격력',crit:'치명타 확률',critDamage:'치명타 피해',boss:'보스 피해',hp:'최대 체력',guard:'받는 피해 감소',bulletGuard:'탄환 피해 감소',healing:'회복량',immunity:'피격 후 무적시간',tempo:'공격속도',area:'공격 범위',speed:'이동속도',xp:'경험치 획득',gold:'전투 골드',magnet:'보석 획득 반경'};
 const caps={attack:.50,crit:.25,critDamage:1,boss:.60,hp:200,guard:.25,bulletGuard:.25,healing:1,immunity:.50,tempo:.40,area:.60,speed:.20,xp:.40,gold:.60,magnet:2};
 const integer=(v,max=99999999)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
 function item(key){if(typeof key!=='string')return null;const [id,grade,...rest]=key.split(':');if(rest.length||!grades.includes(grade))return null;const base=entries.find(e=>e.id===id);if(!base)return null;return {...base,grade,key,color:colors[grade],rank:grades.indexOf(grade)};}
 function normalize(raw){const inventory={};if(raw?.inventory&&typeof raw.inventory==='object'&&!Array.isArray(raw.inventory))for(const [key,value] of Object.entries(raw.inventory))if(item(key)&&integer(value,999999)>0)inventory[key]=integer(value,999999);
  const equipped={};for(const slot of slots){const key=raw?.equipped?.[slot.id],entry=item(key);if(entry?.slot===slot.id&&inventory[key]>0)equipped[slot.id]=key;}
  return {version:1,inventory,equipped,dryCount:integer(raw?.dryCount,99),draws:integer(raw?.draws),merges:integer(raw?.merges)};
 }
 function owned(save){const data=normalize(save?.equipment);return Object.entries(data.inventory).map(([key,count])=>({...item(key),count,equipped:data.equipped[item(key).slot]===key})).sort((a,b)=>b.rank-a.rank||a.slot.localeCompare(b.slot)||a.id.localeCompare(b.id));}
 function numbers(entry){return Object.fromEntries(Object.entries(entry.stats).map(([k,v])=>[k,v[entry.rank]]).filter(([,v])=>v>0));}
 function describe(entry){return Object.entries(numbers(entry)).map(([key,value])=>({key,label:labels[key],value,text:'+'+(key==='hp'?value:key==='immunity'?Number(value.toFixed(2))+'초':Number((value*100).toFixed(1))+(['crit','critDamage'].includes(key)?'%p':'%'))}));}
 function totals(save){const data=normalize(save?.equipment),stats=Object.fromEntries(Object.keys(labels).map(k=>[k,0])),effects=[];
  for(const key of Object.values(data.equipped)){const entry=item(key);for(const [k,v] of Object.entries(numbers(entry)))stats[k]+=v;if(entry.grade==='S')effects.push(entry.effect);}
  for(const key of Object.keys(stats))stats[key]=Math.min(caps[key],Math.round(stats[key]*10000)/10000);
  return {...stats,effects,loadout:{...data.equipped}};
 }
 function equip(save,key){const data=normalize(save.equipment),entry=item(key);if(!entry||!data.inventory[key])return null;
  if(data.equipped[entry.slot]===key)delete data.equipped[entry.slot];else data.equipped[entry.slot]=key;
  return {...save,equipment:data};
 }
 function merge(save,key){const data=normalize(save.equipment),entry=item(key);if(!entry||entry.grade==='S'||(data.inventory[key]||0)<3)return null;
  const resultKey=entry.id+':'+grades[entry.rank+1];data.inventory[key]-=3;if(!data.inventory[key])delete data.inventory[key];data.inventory[resultKey]=(data.inventory[resultKey]||0)+1;
  if(data.equipped[entry.slot]===key)data.equipped[entry.slot]=resultKey;data.merges=integer(data.merges+1);
  return {save:{...save,equipment:data},from:entry,item:item(resultKey)};
 }
 const roll=random=>{const r=random();return Number.isFinite(r)?Math.max(0,Math.min(.999999999,r)):0;};
 function grant(save,random=Math.random){const data=normalize(save.equipment),forced=data.dryCount>=99;let index=3;
  if(!forced){let cursor=roll(random)*100;index=weights.findIndex(weight=>(cursor-=weight)<0);}
  const grade=grades[index],base=entries[Math.floor(roll(random)*entries.length)],key=base.id+':'+grade;
  data.inventory[key]=integer((data.inventory[key]||0)+1,999999);data.dryCount=grade==='S'?0:Math.min(99,data.dryCount+1);data.draws=integer(data.draws+1);
  return {save:{...save,equipment:data},reward:{type:'equipment',item:item(key),duplicate:false,count:data.inventory[key],guaranteed:forced,refund:0}};
 }
 return Object.freeze({grades:Object.freeze(grades),colors:Object.freeze(colors),weights:Object.freeze(weights),slots:Object.freeze(slots.map(Object.freeze)),entries:Object.freeze(entries),labels:Object.freeze(labels),normalize,item,owned,numbers,describe,totals,equip,merge,grant});
});
