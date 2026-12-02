const NEMO_SURVIVAL_BOSSES = (() => {
 const TAU=2*Math.PI;
 const openingOrder=['flower','horn','crown','thorn','moon'];
 const openingHp=[5460,11540,48000,62000,75000];
 const returnOrder=['owl','crown','thorn','moon'];
 const cycles={
  flower:[
   ['flower-pollen','flower-bloom','flower-sweep'],
   ['flower-bloom','flower-sweep','flower-pollen'],
   ['flower-sweep','flower-pollen','flower-bloom']
  ],
  horn:[
   ['horn-cut','horn-skewer','horn-sparks'],
   ['horn-skewer','horn-cut','horn-sparks'],
   ['horn-cut','horn-sparks','horn-skewer']
  ],
  owl:[
   ['wind-shear','wing','dash'],
   ['gust-vortex','wind-shear','dash'],
   ['wind-shear','gust-vortex','wing','dash']
  ],
  crown:[
   ['crown-prism','dash','fan'],
   ['crown-step','crown-prism','dash'],
   ['crown-prism','crown-step','dash','ring']
  ],
  thorn:[
   ['split-vine','thorn-barrage','dash'],
   ['seed-bloom','split-vine','thorn-barrage'],
   ['split-vine','seed-bloom','dash','thorn-barrage']
  ],
  moon:[
   ['lunar-scythe','cross','dash'],
   ['lunar-lanes','lunar-scythe','ring'],
   ['lunar-scythe','lunar-lanes','cross','dash']
  ]
 };

 function definition(count,forms){
  const index=Math.max(0,count-openingOrder.length);
  const round=Math.floor(index/returnOrder.length);
  const form=openingOrder[count]??returnOrder[index%returnOrder.length];
  const base=forms[form];
  const speedBonus=[.14,.09,.08,.06,.06][count]??Math.min(.12,.04+.02*round);
  const projectileTempo=[1.27,1.32,1.37,1.40,1.43][count]??1.46+Math.min(.07,.02*round);
  const projectileDamage=[1.13,1.17,1.22,1.24,1.26][count]??1.28+Math.min(.1,.025*round);
  return {
   ...base,
   art:base.art??(count<2?form:'boss'),
   renderArt:form==='thorn'?'endless-thorn-guardian':base.art,
   endless:true,endlessForm:form,
   cycles:cycles[form],
   hp:openingHp[count]??89000+7500*index+2600*round,
   speed:base.speed*(1+speedBonus),
   tier:base.tier??1,
   chargeWake:false,contact:true,
   projectileTempo,projectileDamage
  };
 }

 function spray(action,fire,angles,speed,offset=0){
  const {aim,x,y,rule}=action;
  const ox=x-Math.sin(aim)*offset,oy=y+Math.cos(aim)*offset;
  for(const angle of angles){
   const forward=Math.cos(angle-aim);
   if(forward<=.12)continue;
   fire(ox,oy,angle,speed,rule.damage,4.7,rule.name,rule.paint);
  }
 }
 function prongs(angle,count,spacing){
  return Array.from({length:count},(_,i)=>angle+(i-(count-1)/2)*spacing);
 }
 function openWheel(angle,count,open){
  return Array.from({length:count-open*2},(_,i)=>angle-1.28+i*2.56/(count-open*2-1));
 }
 function lockedAim(boss,player,lead=0){
  const dx=player.x-boss.x,dy=player.y-boss.y;
  const ahead=Math.min(lead,Math.hypot(dx,dy)/8);
  return Math.atan2(dy+(player.velocityY||0)*ahead,dx+(player.velocityX||0)*ahead);
 }

 const patterns={
  'flower-pollen':{
   name:'꽃모자 버섯 엇갈린 꽃잎',color:'#ffc78d',paint:'moth',windup:.86,interval:.58,volleys:[3,3,4],damage:8,retarget:true,
   fire(a,shot){
    const side=a.index%2?1:-1;
    spray(a,shot,prongs(a.aim+side*.34,4,.23),3.10+.16*a.phase);
   }
  },
  'flower-bloom':{
   name:'꽃모자 버섯 꽃잎 커튼',color:'#f4afb8',paint:'petal',windup:.92,interval:.70,volleys:[3,3,4],damage:8,
   fire(a,shot){
    // Every petal starts at the caster; a three-ray opening shifts across each row.
    const safe=a.index%2?1:-1;
    for(let lane=-5;lane<=5;lane++){
     if(Math.abs(lane-safe)<=1)continue;
     spray(a,shot,[a.aim+lane*.22],3.10+.14*a.phase);
    }
   }
  },
  'flower-sweep':{
   name:'꽃모자 버섯 꽃잎 부채',color:'#ffd3a5',paint:'petal',windup:.88,interval:.47,volleys:[4,5,6],damage:8,
   fire(a,shot){
    const turn=-.82+1.64*a.index/Math.max(1,a.volleys-1);
    spray(a,shot,prongs(a.aim+turn,2,.19),3.35+.14*a.phase);
   }
  },
  'horn-skewer':{
   name:'별뿔 슬라임 조이는 별뿔',color:'#ffd187',paint:'fan',windup:.88,interval:.62,volleys:[2,3,3],damage:9,retarget:true,lead:.32,
   fire(a,shot){
    const spread=[.27,.13,.34][a.index%3];
    for(const side of [-1,1]){
     const angles=prongs(a.aim-side*spread,3,.20);
     spray(a,shot,angles,3.35+.18*a.phase,side*1.12);
    }
   }
  },
  'horn-sparks':{
   name:'별뿔 슬라임 추격 별탄',color:'#f4aedf',paint:'shard',windup:.85,interval:.56,volleys:[3,3,4],damage:8,retarget:true,lead:.38,
   fire(a,shot){
    const side=a.index%2?1:-1;
    spray(a,shot,prongs(a.aim+side*.12,3,.24),3.75+.12*a.phase,side*.48);
   }
  },
  'horn-brake':{
   name:'별뿔 슬라임 제동 별탄',color:'#ffe3a3',paint:'fan',windup:.68,interval:.57,volleys:[1,2,2],damage:9,retarget:true,
   fire(a,shot){
    spray(a,shot,prongs(a.aim,5,.23),3.55+.15*a.phase);
   }
  },
  'wind-shear':{
   name:'폭풍 부엉이 바람 칼날',color:'#a3e9ff',paint:'shard',windup:.86,interval:.56,volleys:[2,3,4],damage:8,
   fire(a,shot){
    // Two parallel banks, with a lane along the owl's initial heading.
    const slide=a.index%2?.66:-.66;
    for(const lane of [-3,-2,-1,1,2,3]){
     spray(a,shot,[a.aim],3.05+.18*a.phase,lane*.91+slide);
    }
   }
  },
  'gust-vortex':{
   name:'폭풍 부엉이 돌개바람',color:'#ace7d2',paint:'shard',windup:.91,interval:.58,volleys:[2,3,3],damage:8,
   fire(a,shot){
    const rotation=a.index*.28;
    for(const side of [-1,1]){
     const arm=a.aim+side*(.83+rotation);
     spray(a,shot,prongs(arm,4,.27),3.15+.14*a.phase,side*1.04);
    }
   }
  },
  'crown-prism':{
   name:'왕관 슬라임 프리즘 고리',color:'#f8dc8e',paint:'ring',windup:.88,interval:.61,volleys:[2,2,3],damage:8,
   fire(a,shot){
    const count=12+a.phase*2;
    const safe=a.index===2?a.aim+.66:a.aim;
    spray(a,shot,openWheel(safe,count,2),2.85+.20*a.phase);
   }
  },
  'crown-step':{
   name:'왕관 슬라임 엇박 보석탄',color:'#ffbc84',paint:'fan',windup:.84,interval:.55,volleys:[2,3,4],damage:8,
   fire(a,shot){
    const turn=(a.index%2?1:-1)*(.38+(a.index>=2?.15:0));
    const angles=prongs(a.aim+turn,5,.29);
    spray(a,shot,angles,3.35-.13*a.index);
   }
  },
  'split-vine':{
   name:'가시숲 수호자 갈라진 가시벽',color:'#bfe891',paint:'thorn-wall',windup:.92,interval:.62,volleys:[2,3,3],damage:8,
   fire(a,shot){
    const safe=[-2,2,0][a.index%3];
    for(let lane=-4;lane<=4;lane++){
     if(Math.abs(lane-safe)<=1)continue;
     spray(a,shot,[a.aim],2.90+.12*a.phase,lane*.91);
    }
   }
  },
  'seed-bloom':{
   name:'가시숲 수호자 가시 씨앗',color:'#f0d998',paint:'thorn-pincer',windup:.91,interval:.64,volleys:[2,3,4],damage:8,
   fire(a,shot){
    const side=a.index%2?1:-1;
    const bearing=a.aim+side*.39;
    spray(a,shot,prongs(bearing,5,.31),2.98+.18*a.phase,side*1.85);
   }
  },
  'lunar-scythe':{
   name:'달날개 여왕 초승달 낫',color:'#edb7ff',paint:'petal',windup:.87,interval:.56,volleys:[2,3,4],damage:8,
   fire(a,shot){
    const bearing=a.aim+(a.index%2?.79:-.79);
    spray(a,shot,prongs(bearing,5,.25),3.12+.16*a.phase);
    spray(a,shot,prongs(a.aim-(a.index%2?.48:-.48),3,.26),2.84+.16*a.phase);
   }
  },
  'lunar-lanes':{
   name:'달날개 여왕 은빛 십자탄',color:'#c5d6ff',paint:'spiral',windup:.93,interval:.60,volleys:[2,3,3],damage:9,
   fire(a,shot){
    const bearing=a.aim+.48+a.index*.26;
    for(let arm=0;arm<4;arm++){
     const direction=bearing+arm*TAU/4;
     spray(a,shot,prongs(direction,2,.22),3.18+.17*a.phase);
    }
   }
  }
 };

 function start(kind,boss,player,phase,pressure=1){
  if(kind==='horn-cut')return {
   type:'dash-warn',kind,timer:.86,aim:lockedAim(boss,player,.38),
   reach:Math.min(10.5,Math.max(5.5,Math.hypot(player.x-boss.x,player.y-boss.y)+1.1)),
   remaining:1,followup:'horn-brake',color:'#ffe3a3'
  };
  const rule=patterns[kind];
  if(!rule)return null;
  return {
   type:'survival-warn',kind,rule,phase,pressure,volleys:rule.volleys[phase]+(kind==='horn-brake'?0:Math.floor((pressure-1)*3)),x:boss.x,y:boss.y,
   target:rule.retarget?player:null,
   aim:lockedAim(boss,player,rule.lead),color:rule.color,index:0,timer:Math.max(kind==='horn-brake'?.62:.75,rule.windup-.045*phase)
  };
 }

 function advance(action,dt,fire,onDone){
  action.timer-=dt;
  if(action.timer>0)return;
  action.rule.fire(action,fire);
  action.index++;
  if(action.index>=action.volleys){
   onDone();
   return;
  }
  // Lock each aimed volley at the beginning of its warning; fired bullets never steer.
  if(action.target)action.aim=lockedAim(action,action.target,action.rule.lead);
  action.type=action.target?'survival-warn':'survival-fire';
  action.timer=Math.max(.40,(action.rule.interval-.04*action.phase)/action.pressure);
 }

 return {definition,start,advance};
})();
