(function(root){
 'use strict';
 const LIMIT=30;
 const finite=(n,max=1e9)=>Math.max(0,Math.min(max,Number(n)||0));
 function counts(values,max=32){return Object.fromEntries(Object.entries(values||{}).slice(0,max).map(([k,v])=>[String(k).slice(0,64),Math.round(finite(v)*100)/100]));}
 function frame(metrics,ms){
  if(!metrics||!Number.isFinite(ms)||ms<=0||ms>250)return;
  const frames=metrics.frames??={count:0,totalMs:0,slow:0,maxMs:0,buckets:[0,0,0,0,0]};
  frames.count++;frames.totalMs+=ms;frames.maxMs=Math.max(frames.maxMs,ms);if(ms>50)frames.slow++;
  frames.buckets[ms<=17.5?0:ms<=25?1:ms<=34?2:ms<=50?3:4]++;
 }
 function snapshot(run,version,outcome,now=Date.now()){
  if(!run||run.debugUsed||run.t<30)return null;
  const metrics=run.metrics||{},frames=metrics.frames||{};
  return {version:String(version),at:new Date(now).toISOString(),mode:run.stage?'stage':'survival',stage:run.stage?.id??0,
   outcome:['clear','defeat','exit'].includes(outcome)?outcome:'exit',seconds:Math.round(finite(run.t,86400)),level:Math.round(finite(run.player?.level,999)),
   character:String(run.runCharacter||'nemo').slice(0,16),kills:Math.round(finite(run.totalKills)),
   bloomAt:counts(metrics.bloomAt),awakeningAt:counts(metrics.awakeningAt),weaponDamage:counts(metrics.weaponDamage),weaponKills:counts(metrics.weaponKills),
   picks:counts(metrics.cardPicks,64),hitCounts:counts(run.hitReasons),hitDamage:counts(metrics.hitDamage),lastHit:String(metrics.lastHit?.reason||'').slice(0,64),
   xp:{earned:finite(run.earnedXP),collected:finite(run.totalXP),recoveryCollected:finite(metrics.recoveryXP)},
   seedGarden:counts(metrics.seedGarden,8),
   frames:{count:finite(frames.count),averageMs:frames.count?Math.round(frames.totalMs/frames.count*100)/100:0,slowOver50:finite(frames.slow),maxMs:Math.round(finite(frames.maxMs,250)*100)/100,buckets:(frames.buckets||[0,0,0,0,0]).map(n=>finite(n))},
   recoveries:Math.round(finite(metrics.recoveries)),conductorsDefeated:Math.round(finite(metrics.conductorsDefeated))};
 }
 function read(storage,key){
  try{const rows=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(r=>r&&typeof r==='object'&&typeof r.version==='string').slice(0,LIMIT):[];}catch(_){return [];}
 }
 function save(storage,key,report){
  if(!report)return false;
  try{storage.setItem(key,JSON.stringify([report,...read(storage,key)].slice(0,LIMIT)));return true;}catch(_){return false;}
 }
 root.TAILSPELL_COMBAT_REPORTS=Object.freeze({LIMIT,frame,snapshot,read,save});
})(globalThis);
