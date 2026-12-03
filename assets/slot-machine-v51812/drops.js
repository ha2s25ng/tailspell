(function(root){
 'use strict';
 const rules=Object.freeze({unlock:90,normal:.0015,boss:.35,cooldown:75,life:45});
 function eligible(run,enemy,allow=true){return !!run&&!run.done&&allow&&enemy.kind!=='petal'&&run.t>=rules.unlock&&run.worldClock>=(run.nextSlotDrop||0)&&!run.slotSpin&&!run.slotRewards?.remaining&&!run.loot.some(item=>item.kind==='slotMachine'&&!item.dead&&item.ttl>0);}
 function roll(run,enemy,allow,random=Math.random){
  if(!eligible(run,enemy,allow))return false;
  const boss=enemy.isBoss||enemy.kind==='boss'||enemy.kind==='flower'||enemy.kind==='horn';
  if(random()>=(boss?rules.boss:rules.normal))return false;
  run.nextSlotDrop=run.worldClock+rules.cooldown;run.slotDropCount=(run.slotDropCount||0)+1;return true;
 }
 root.TAILSPELL_SLOT_DROPS=Object.freeze({rules,eligible,roll});
 if(typeof module==='object'&&module.exports)module.exports=root.TAILSPELL_SLOT_DROPS;
})(globalThis);
