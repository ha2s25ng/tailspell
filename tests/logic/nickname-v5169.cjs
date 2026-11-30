'use strict';
const assert=require('node:assert/strict'),{createHarness}=require('./harness.cjs');
module.exports=async()=>{
 const results=[],check=async(name,fn)=>{try{await fn();results.push({name});}catch(e){results.push({name,error:e.stack});}};
 await check('forbidden word cannot be bypassed by spaces, punctuation, zero-width text or NFD',()=>{
  const {game}=createHarness();for(const value of ['해성','해성짱','슈퍼해성','해 성','해.성','해\u200b성','해성'.normalize('NFD')])assert(game.rankNameBlocked(value),value);
  for(const value of ['지존성구','성구','혜성','바다와별'])assert(!game.rankNameBlocked(value),value);
 });
 await check('nickname form, leaderboard settings and upload guard reject the forbidden word',async()=>{
  const {game,element,storage}=createHarness();game.rankCfg={url:'',key:'',nickname:'지존성구'};element('nemo-name-input').value='해성짱';game.confirmNickname();assert.equal(game.rankCfg.nickname,'지존성구');assert(element('nemo-name-error').textContent.includes('사용할 수 없는'));
  element('rank-nickname').value='해 성';assert.equal(game.rankPersist(),false);assert.equal(game.rankCfg.nickname,'지존성구');
  game.rankCfg={url:'https://example.supabase.co',key:'sb_publishable_testing',nickname:'해성짱'};storage.set('nemo_forest_nickname_confirmed_v1','1');assert.equal(game.nicknameConfirmed(),false);
  assert.equal(await game.rankUpload({run_id:'test',uploaded:false,debug_used:false}),false);assert(element('rank-status').textContent.includes('사용할 수 없는'));
 });
 await check('verified player aliases migrate locally without changing IDs or score data',()=>{
  const {game}=createHarness(),id='06bbfe51-22da-41af-8397-7ce485807a74',config={nickname:'해성짱'},runs=[{nickname:'해성짱',run_id:'a',survival_seconds:400,kills:50},{nickname:'성구짱짱맨',run_id:'b',survival_seconds:600,kills:80}];
  assert(game.rankMigrateLegacyNickname(config,runs,id));assert.equal(config.nickname,'지존성구');assert(runs.every(run=>run.nickname==='지존성구'));assert.deepEqual(runs.map(r=>[r.run_id,r.survival_seconds,r.kills]),[['a',400,50],['b',600,80]]);
  const other={nickname:'해성짱'};assert.equal(game.rankMigrateLegacyNickname(other,[],'other'),false);assert.equal(other.nickname,'해성짱');
  const valid={nickname:'다른이름'};assert.equal(game.rankMigrateLegacyNickname(valid,[],id),false);assert.equal(valid.nickname,'다른이름');
 });
 const failures=results.filter(r=>r.error);return{passed:results.length-failures.length,total:results.length,failures,detail:'normalized forbidden word, all nickname entry points, upload guard and targeted legacy alias migration'};
};
if(require.main===module)module.exports().then(r=>{console.log(r.passed+'/'+r.total);for(const f of r.failures)console.error(f.error);process.exitCode=r.failures.length?1:0;});
