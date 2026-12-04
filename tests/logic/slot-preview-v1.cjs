'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const api=require('../../assets/slot-machine-v1/model.js'),root=path.resolve(__dirname,'../..'),sandbox={window:{}};
const motion=require('../../assets/slot-machine-v1/reel-motion.js');
vm.runInNewContext(fs.readFileSync(path.join(root,'assets/slot-machine-v1/catalog.js'),'utf8'),sandbox);
const catalog=sandbox.window.TAILSPELL_SLOT_CATALOG;
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 check('disclosed random weights have exact boundaries and deterministic frequency',()=>{
  assert.equal(api.outcomes.reduce((n,o)=>n+o.weight,0),100);
  for(const [value,id] of [[0,'jackpot'],[.099999,'jackpot'],[.10,'skill'],[.449999,'skill'],[.45,'heal'],[.799999,'heal'],[.80,'gold'],[.999999,'gold']])assert.equal(api.roll(()=>value).id,id);
  let seed=51811;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},counts={};
  for(let i=0;i<100000;i++){const id=api.roll(random).id;counts[id]=(counts[id]||0)+1;}
  for(const o of api.outcomes)assert(Math.abs(counts[o.id]/1000-o.weight)<.5,o.id+' frequency');
 });
 check('777 grants exactly three sequential valid choices, without a character level or XP grant',()=>{
  const m=api.create(catalog,()=>.25),spin=m.start('jackpot');assert(!m.start('gold'));assert.equal(m.finish(spin).choices,3);assert.equal(m.state.pending,3);assert.equal(m.finish(spin),null);
  for(let i=0;i<3;i++){
   const offers=m.getOffers();assert.equal(new Set(offers.map(c=>c.id)).size,3);const before=m.state;
   assert.equal(m.choose('not-an-offer'),false);assert.equal(m.state.pending,before.pending);
   assert(m.choose(offers[0].id));assert.equal(m.state.pending,2-i);
  }
  assert.equal(m.state.bonusChoices,3);assert.equal(m.state.gold,0);assert.equal(m.state.hp,58);assert.equal(m.state.phase,'ready');assert(!('xp' in m.state));
 });
 check('a paw reward gives one selection and test presets do not affect random-spin counts',()=>{
  const m=api.create(catalog,()=>.2);m.finish(m.start('skill'));assert.equal(m.state.pending,1);assert.equal(m.state.randomSpins,0);m.choose(m.getOffers()[0].id);assert.equal(m.state.pending,0);
  m.finish(m.start());assert.equal(m.state.randomSpins,1);assert.equal(m.state.pending,1);
 });
 check('healing clamps to maximum and full health converts to the disclosed gold reward',()=>{
  const m=api.create(catalog);let r=m.finish(m.start('heal'));assert.equal(r.healed,25);assert.equal(m.state.hp,83);
  r=m.finish(m.start('heal'));assert.equal(r.healed,17);assert.equal(m.state.hp,100);
  r=m.finish(m.start('heal'));assert(r.fallback);assert.equal(r.gold,100);assert.equal(m.state.hp,100);
  m.finish(m.start('gold'));assert.equal(m.state.gold,200);for(let i=0;i<9;i++)m.hurt();assert.equal(m.state.hp,1);
 });
 check('reset invalidates an in-flight award and clears all demo rewards',()=>{
  const m=api.create(catalog),old=m.start('jackpot');m.reset();assert.equal(m.finish(old),null);assert.equal(m.state.pending,0);assert.equal(m.state.spins,0);
  m.finish(m.start('gold'));assert.equal(m.state.gold,100);m.reset();assert.equal(m.state.gold,0);assert.equal(m.state.hp,58);
 });
 check('collecting an item locks duplicates, activates one automatic spin and cannot award before activation',()=>{
  const m=api.create(catalog),ticket=m.collect('jackpot');assert.equal(m.state.phase,'collecting');
  assert.equal(m.collect('gold'),null);assert.equal(m.start('gold'),null);assert.equal(m.hurt(),false);
  assert.equal(m.finish(ticket),null);assert(m.activate(ticket));assert.equal(m.state.phase,'spinning');assert.equal(m.activate(ticket),false);
  assert.equal(m.finish(ticket).choices,3);assert.equal(m.finish(ticket),null);
  m.reset();const cancelled=m.collect('skill');m.reset();assert.equal(m.activate(cancelled),false);assert.equal(m.state.pending,0);
 });
 check('each reel recycles only three local cells, remains bounded and lands exactly on the chosen symbol',()=>{
  for(const column of [0,1,2])for(const symbol of ['paw','bone','ball','coin','seven']){
   const plan=motion.sequence('paw',symbol,column);assert.equal(motion.frame(plan,0).items[1],'paw');
   for(let frame=0;frame<=1200;frame++){
    const pose=motion.frame(plan,frame/1200);assert.equal(pose.items.length,3);assert(Number.isFinite(pose.offset));assert(pose.offset>=-280&&pose.offset<=0);assert(pose.items.every(Boolean));
   }
   const end=motion.frame(plan,1);assert.equal(end.items[1],symbol);assert.equal(end.offset,0);
  }
 });
 check('repeat rewards respect five slots per kind and skill caps, and exhausted choices do not trap the dialog',()=>{
  const m=api.create(catalog,()=>.1);
  for(let i=0;i<40;i++){
   m.finish(m.start('jackpot'));
   while(m.state.pending){const offers=m.getOffers();if(offers.length)assert(m.choose(offers[0].id));}
   const state=m.state;
   for(const kind of ['attack','passive'])assert(catalog.filter(c=>c.kind===kind&&state.levels[c.id]>0).length<=5);
   for(const c of catalog)assert((state.levels[c.id]||0)<=c.max);
   assert.equal(state.phase,'ready');
  }
  assert(m.state.gold>0,'all-capped fallback');
 });
 check('preview assets exist, descriptions stay qualitative, and the main game has no demo hooks',()=>{
  for(const c of catalog){assert(fs.existsSync(path.join(root,c.icon)));assert(!/%|\+\d|→/.test(c.description),c.id+' detailed stats');}
  const source=fs.readFileSync(path.join(root,'assets/slot-machine-v1/slot.js'),'utf8');assert(!/localStorage|sessionStorage|fetch\(|rankUpload/.test(source));
  const production=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(production.includes('slot-machine-v51815/model.js'));assert(!production.includes('slot-machine-v1/slot.js'));assert(!production.includes('TAILSPELL_SLOT_CATALOG'));
  const art=path.join(root,'assets/slot-machine-v1/machine.png');assert(fs.statSync(art).size>100000);
 });
 check('SVG paint servers cannot shadow the visible gold counter or any other UI ID',()=>{
  const html=fs.readFileSync(path.join(root,'slot-machine-preview-v4.html'),'utf8');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'duplicate SVG/HTML id');
  assert(html.includes('<strong id="gold">'));assert(html.includes('id="slot-gold-fill"'));
  for(const m of html.matchAll(/url\(#([^)]*)\)/g))assert(ids.includes(m[1]),'unresolved paint server '+m[1]);
 });
 check('blank reel art supplies the only paper surface, with no painted overlay or manual lever controls',()=>{
  const html=fs.readFileSync(path.join(root,'slot-machine-preview-v4.html'),'utf8');
  assert(html.includes('machine-blank.png'));assert(!html.includes('reel-paper'));assert(!html.includes('reel-shade'));
  assert(!html.includes('paw-trigger'));assert(!html.includes('lever-trigger'));assert(html.includes('id="collect-item"'));
  for(const group of html.matchAll(/<g class="reel"[^\n]+/g))assert(!group[0].includes('<rect'),'reel paper must not be painted twice');
  const source=fs.readFileSync(path.join(root,'assets/slot-machine-v1/slot.js'),'utf8');
  assert(source.includes('model.collect(force)'));assert(source.includes('model.activate(ticket)'));assert(!source.includes('541-distance'));
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'100000 random draws, sequential skill picks, reward locks, heal/gold fallback, cancellation, caps and isolated real-game labels'};
};
if(require.main===module){const r=module.exports();console.log(`${r.passed}/${r.total} slot preview checks passed`);for(const f of r.failures)console.error(f.name+'\n'+f.error);process.exitCode=r.failures.length?1:0;}
