(function(root){
 'use strict';
 // Ordinary pursuers reuse the animated creature atlases. Ranged visitors keep
 // their separate, capped attack rules; a horde never adds a wall of shooters.
 const swarms=Object.freeze({
  'swarm-crab':{art:'crystal-crab',name:'이끼집게 게',hp:50,dmg:9,speed:1.05,r:.45,xp:'blue'},
  'swarm-kelp':{art:'kelp-spirit',name:'잎새 정령',hp:40,dmg:8,speed:1.24,r:.39,xp:'blue'},
  'swarm-hare':{art:'frost-hare',name:'서리뜀 토끼 무리',hp:39,dmg:8,speed:1.65,r:.36,xp:'blue'},
  'swarm-moth':{art:'snow-moth',name:'눈송이 나방 무리',hp:43,dmg:8,speed:1.32,r:.37,xp:'blue'},
  'swarm-beetle':{art:'ember-beetle',name:'불씨등 딱정벌레 무리',hp:57,dmg:10,speed:1.19,r:.46,xp:'fat'},
  'swarm-viper':{art:'ash-viper',name:'잿결 뱀 무리',hp:41,dmg:9,speed:1.60,r:.35,xp:'blue'},
  'swarm-jelly':{art:'star-jelly',name:'별무리 해파리 떼',hp:49,dmg:9,speed:1.32,r:.40,xp:'blue'},
  'swarm-ray':{art:'tide-ray',name:'조수 가오리 떼',hp:43,dmg:9,speed:1.66,r:.39,xp:'blue'},
  'swarm-scarab':{art:'clock-scarab',name:'태엽 풍뎅이 무리',hp:61,dmg:10,speed:1.22,r:.46,xp:'fat'},
  'swarm-wisp':{art:'prism-wisp',name:'프리즘 불씨 무리',hp:42,dmg:9,speed:1.56,r:.34,xp:'blue'}
 });
 const bands=Object.freeze([
  {at:0,name:'새싹 무리',weights:{green:68,blue:20,bramble:12}},
  {at:180,name:'이끼숲 무리',weights:{green:18,blue:12,bramble:8,'swarm-crab':32,'swarm-kelp':30}},
  {at:360,name:'서리 무리',weights:{green:6,blue:8,'swarm-crab':12,'swarm-kelp':10,'swarm-hare':36,'swarm-moth':28}},
  {at:600,name:'불씨 무리',weights:{blue:6,'swarm-hare':12,'swarm-moth':10,'swarm-beetle':38,'swarm-viper':34}},
  {at:900,name:'별무리 떼',weights:{'swarm-beetle':12,'swarm-viper':12,'swarm-moth':6,'swarm-jelly':38,'swarm-ray':32}},
  {at:1200,name:'태엽 무리',weights:{'swarm-jelly':14,'swarm-ray':14,'swarm-viper':6,'swarm-scarab':36,'swarm-wisp':30}}
 ].map(b=>Object.freeze({...b,weights:Object.freeze(b.weights)})));
 function bandIndex(time){let n=0;while(n+1<bands.length&&time>=bands[n+1].at)n++;return n;}
 function weights(time,opening){
  const index=bandIndex(time);if(!index)return {...opening};
  const current=bands[index],previous=bands[index-1];
  const blend=Math.max(0,Math.min(1,(time-current.at)/45));
  const out={};
  for(const id of new Set([...Object.keys(previous.weights),...Object.keys(current.weights)])){
   const value=(previous.weights[id]||0)*(1-blend)+(current.weights[id]||0)*blend;
   if(value>0)out[id]=value;
  }
  return out;
 }
 function horde(time,kind='horde'){
  const wave=bands[bandIndex(time)],roster=Object.entries(wave.weights)
   .filter(([id])=>swarms[id]||['green','blue','bramble'].includes(id));
  return {kind,roster,waves:4,perWave:Math.min(6,3+Math.floor(time/300)),warning:1.4,spacing:1.05,
   speed:kind==='stampede'?1.18:1,
   name:kind==='stampede'?'빠른 무리가 몰려와요!':kind==='flank'?'양옆에서 무리가 다가와요!':'큰 무리가 다가와요!'};
 }
 const artSources=Object.freeze(Object.fromEntries(Object.values(swarms).map(({art})=>[art,'./assets/survival-v51834/creatures/'+art+'.webp'])));
 root.TAILSPELL_SURVIVAL_ENCOUNTERS=Object.freeze({swarms,bands,bandIndex,weights,horde,artSources});
})(globalThis);
