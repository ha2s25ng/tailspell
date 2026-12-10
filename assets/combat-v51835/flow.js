(function(root){
 'use strict';
 const roles=Object.freeze({
  'swarm-crab':'blocker','swarm-beetle':'blocker','swarm-scarab':'blocker',
  'swarm-hare':'interceptor','swarm-viper':'interceptor',
  'swarm-moth':'flanker','swarm-ray':'flanker',
  'swarm-kelp':'support','swarm-jelly':'support','swarm-wisp':'support'
 });
 const roleNames=Object.freeze({blocker:'길막이',interceptor:'가로채기',flanker:'측면 추격',support:'무리 지원'});
 function opening(time){
  const ease=1-Math.max(0,Math.min(1,(Number(time)||0)/360));
  return {hp:1-.12*ease,contact:1-.08*ease,spawns:1-.10*ease};
 }
 function rankPower(id,level){
  const progress=(Math.max(1,Math.min(7,Number(level)||1))-1)/6;
  return id==='star'?1+.48*progress:id==='bell'?(83+72*progress)/83:1+.54*progress;
 }
 function rankTempo(level){return 1+.18*(Math.max(1,Math.min(7,Number(level)||1))-1)/6;}
 root.TAILSPELL_BATTLE_FLOW=Object.freeze({roles,roleNames,opening,rankPower,rankTempo,recoverySeconds:8,pickupBoost:1.35,supportRange:4.5,supportSpeed:1.10,maxConductors:2});
})(globalThis);
