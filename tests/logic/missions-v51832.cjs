'use strict';
const assert=require('node:assert/strict'),M=require('../../assets/missions-v51832/missions.js'),B=require('../../assets/equipment-v51821/box.js'),E=require('../../assets/equipment-v51821/model.js'),{createHarness}=require('./harness.cjs');
const now=Date.parse('2026-12-09T12:00:00+09:00'),plain=x=>JSON.parse(JSON.stringify(x));
module.exports=async()=>{
 const results=[],check=async(name,fn)=>{try{await fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 await check('finite daily and weekly rewards use equipment boxes separately from capsule tickets',()=>{
  assert.equal(M.entries.daily.reduce((n,e)=>n+e.gold,0),1000);assert.equal(M.entries.daily.reduce((n,e)=>n+e.boxes,0),1);
  assert.equal(M.entries.weekly.reduce((n,e)=>n+e.gold,0),5000);assert.equal(M.entries.weekly.reduce((n,e)=>n+e.boxes,0),3);
  assert.equal(M.list({stats:{plays:999},achievements:{kills:999999}},'daily',now).filter(e=>e.complete).length,0);
 });
 await check('midnight KST daily resets and Sunday 22:00 KST weekly resets are independent',()=>{
  const daily=M.periods(Date.parse('2026-12-09T23:59:59+09:00')),after=M.periods(Date.parse('2026-12-10T00:00:00+09:00'));
  assert.notEqual(daily.daily.key,after.daily.key);assert.equal(daily.weekly.key,after.weekly.key);
  const a=M.periods(Date.parse('2026-12-13T21:59:59+09:00')),b=M.periods(Date.parse('2026-12-13T22:00:00+09:00'));
  assert.equal(a.daily.key,b.daily.key);assert.notEqual(a.weekly.key,b.weekly.key);
 });
 await check('real run deltas accumulate once across both modes and never count debug runs',()=>{
  const initial={gold:10,missions:M.normalize(null,now)},cp=M.checkpoint({},now);
  const first=M.record(initial,{time:120,kills:100,bosses:1,stage:true},cp,now);
  const second=M.record(first.save,{time:600,kills:300,bosses:2},first.checkpoint,now);
  assert.deepEqual(second.save.missions.daily.progress,{plays:1,kills:300,time:600,bosses:2});
  assert.deepEqual(M.record(second.save,{time:600,kills:300,bosses:2},second.checkpoint,now).save,second.save);
  assert.equal(M.record(second.save,{time:9999,kills:9999,bosses:99,debugUsed:true},second.checkpoint,now).save,second.save);
  const third=M.record(second.save,{time:120,kills:10,bosses:0},M.checkpoint({},now),now);assert.equal(third.save.missions.daily.progress.plays,2);
 });
 await check('reset boundaries discard expired progress while retaining a still-active week',()=>{
  const before=Date.parse('2026-12-09T23:59:00+09:00'),after=Date.parse('2026-12-10T00:00:00+09:00');
  const old=M.record({}, {time:180,kills:50,bosses:1},M.checkpoint({},before),before);
  const boundary=M.record(old.save,{time:240,kills:80,bosses:2},old.checkpoint,after);
  assert.deepEqual(boundary.save.missions.daily.progress,{plays:0,kills:0,time:0,bosses:0});assert.equal(boundary.save.missions.weekly.progress.kills,80);
  const next=M.record(boundary.save,{time:300,kills:90,bosses:2},boundary.checkpoint,after+60000);
  assert.equal(next.save.missions.daily.progress.kills,10);assert.equal(next.save.missions.daily.progress.time,60);assert.equal(next.save.missions.daily.progress.plays,0);
 });
 await check('all-goals box bonus can be claimed with the four goals, once per period',()=>{
  const missions=M.normalize(null,now);missions.daily.progress={plays:1,kills:300,time:600,bosses:2};
  const save={gold:17,capsuleTickets:4,equipmentBoxTickets:2,missions},result=M.claim(save,'daily','all',now);
  assert.equal(result.rewards.length,5);assert.equal(result.save.gold,1017);assert.equal(result.save.equipmentBoxTickets,3);assert.equal(result.save.capsuleTickets,4);
  assert.equal(M.claim(result.save,'daily','all',now),null);assert.equal(M.claim(result.save,'daily','daily-all',now+86400000),null);
  const reset=M.normalize(result.save.missions,now+86400000);assert.equal(reset.daily.claimed.length,0);assert.equal(save.missions.daily.claimed.length,0);
 });
 await check('normalization rejects invalid counters, duplicate claims and unknown missions',()=>{
  const raw=M.normalize(null,now);raw.daily.progress={plays:Infinity,kills:-100,time:NaN,bosses:1};raw.daily.claimed=['daily-play','daily-play','weekly-play','unknown'];
  const clean=M.normalize(raw,now);assert.deepEqual(clean.daily.progress,{plays:0,kills:0,time:0,bosses:1});assert.deepEqual(clean.daily.claimed,['daily-play']);
 });
 await check('free box tickets and mixed ten-draw costs consume only their own wallet with normal rarity pity',()=>{
  const save={gold:0,capsuleTickets:7,equipmentBoxTickets:1,equipment:E.normalize({dryCount:39})};
  assert.equal(B.quote(save,1).goldCost,0);assert.equal(B.quote(save,1).ticketsUsed,1);
  const single=B.purchaseMany(save,[],[],1,()=>0);assert.equal(single.save.gold,0);assert.equal(single.save.equipmentBoxTickets,0);assert.equal(single.save.capsuleTickets,7);assert(['A','S'].includes(single.rewards[0].item.grade));
  const q=B.quote({...save,gold:8100},10);assert.equal(q.goldCost,8100);assert.equal(q.ticketsUsed,1);const bulk=B.purchaseMany({...save,gold:8100},[],[],10,()=>0);assert.equal(bulk.save.gold,0);assert.equal(bulk.save.equipmentBoxTickets,0);assert.equal(bulk.rewards.length,10);
  assert.equal(B.purchaseMany({...save,equipmentBoxTickets:0},[],[],1),null);
 });
 await check('actual save reloads retain mission progress and box tickets without changing lifetime achievements',async()=>{
  const {game}=createHarness();game.begin();game.g.t=600;game.g.totalKills=300;game.g.achievementBossKills=2;game.checkpointAchievements();
  assert.equal(game.saved.missions.daily.progress.kills,300);assert.equal(game.saved.missions.daily.progress.plays,1);game.checkpointAchievements();assert.equal(game.saved.missions.daily.progress.kills,300);
  const reload=game.readSave();assert.equal(reload.missions.daily.progress.kills,300);assert.equal(reload.achievements.kills,300);
  game.openAchievements('daily');await game.claimAchievements('all');assert.equal(game.saved.equipmentBoxTickets,1);assert.equal(game.readSave().equipmentBoxTickets,1);
 });
 await check('actual concurrent claims and storage failures never duplicate gold or boxes',async()=>{
  const {game,storage,element}=createHarness();game.saved=game.normalizeSave({version:1,gold:5,missions:M.normalize(null),achievements:{legacyImported:true}});
  game.saved.missions.daily.progress={plays:1,kills:300,time:600,bosses:2};storage.set(game.DATA.saveKey,JSON.stringify(game.saved));game.openAchievements('daily');
  await Promise.all([game.claimAchievements('all'),game.claimAchievements('all')]);assert.equal(game.saved.gold,1005);assert.equal(game.saved.equipmentBoxTickets,1);
  const next=game.normalizeSave({version:1,gold:5,missions:M.normalize(null)});next.missions.daily.progress={plays:1,kills:300,time:600,bosses:2};game.saved=next;storage.set(game.DATA.saveKey,JSON.stringify(next));const set=storage.set;storage.set=()=>{throw Error('quota');};
  await game.claimAchievements('all');assert.equal(game.saved.gold,5);assert.equal(game.saved.equipmentBoxTickets,0);assert(element('achievement-status').textContent.includes('다시 받을'));storage.set=set;
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'KST resets, per-run deltas, no historic/debug credit, atomic recurring rewards, separate free box wallet and normal equipment rarity/pity'};
};
if(require.main===module)module.exports().then(r=>{console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;});
