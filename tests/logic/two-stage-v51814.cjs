'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHarness}=require('./harness.cjs');
module.exports=()=>{
 const results=[],check=(name,fn)=>{try{fn();results.push({name});}catch(error){results.push({name,error:error.stack});}};
 function setup(id='star',draw=false,still=false){const h=createHarness(51814,draw,still),{game}=h;if(id==='cannon'){game.saved.gold=2000;game.selectCharacter('dori');}game.begin();const g=game.g,p=g.player;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.weapons={[id]:{lv:1,up:[0,0,0],evo:null,break:false,clock:0}};g.passives={};p.crit=-1;p.invuln=1e9;return {...h,g,p,w:g.weapons[id],recipe:game.AWAKENING_RECIPES.find(r=>r.weapon===id)};}
 check('all fifteen real seventh-rank choices bloom immediately, without a passive or discovery grant',()=>{
  const ids=Object.keys(createHarness().game.W);
  for(const id of ids){const {game,g,w,recipe,element}=setup(id);for(let level=1;level<7;level++){const c=game.makeGrowth(id);assert.equal(c.type,'growth');assert.equal(!!c.firstBloom,level===6);g.cards=[c];game.renderCards();if(level===6){assert(element('card-options').innerHTML.includes('data-tier="bloom"'));assert(element('card-options').innerHTML.includes('1차 · 마법 개화'));}game.setScreen('cards');game.selectCard(0);assert.equal(w.lv,level+1);assert.equal(game.weaponStage(w),level===6?1:0);}
   assert.equal(game.screen,'playing');assert(!w.awakened);assert.equal(w.bloomed,recipe.id);assert(!game.saved.awakeningDiscoveries.includes(recipe.id));assert.equal(game.hasGrowth(id),false);
  }
 });
 check('all fifteen fifth-rank partners immediately offer exactly one second-stage card, preserving XP, rerolls and rank',()=>{
  for(const id of Object.keys(createHarness().game.W)){const {game,g,w,p,recipe,element}=setup(id);w.lv=7;g.passives[recipe.passive]=4;p.xp=3;const level=p.level;
   g.cards=[{type:'passive',id:recipe.passive,name:'partner'}];game.setScreen('cards');game.selectCard(0);
   assert.equal(game.screen,'cards');assert.equal(g.cardReason,'awakening');assert.equal(g.cards.length,1);assert.equal(g.cards[0].id,recipe.id);assert(!w.awakened);assert.equal(p.xp,3);assert.equal(p.level,level);assert.equal(element('reroll').hidden,true);
   const rerolls=g.rerolls;game.reroll();assert.equal(g.rerolls,rerolls);assert(element('card-options').innerHTML.includes('data-tier="awakening"'));
   game.selectCard(0);assert.equal(game.weaponStage(w),2);assert.equal(w.lv,7);assert.equal(game.screen,'playing');assert.equal(p.xp,3);assert(game.readSave().awakeningDiscoveries.includes(recipe.id));
  }
 });
 check('ready awakenings interrupt a jackpot without consuming any of its remaining choices',()=>{
  const {game,g,w,recipe}=setup();w.lv=6;g.passives[recipe.passive]=5;g.slotRewards={remaining:2,total:3,shown:1,jackpot:true};g.cardReason='slot';g.cards=[game.makeGrowth('star')];game.setScreen('cards');game.selectCard(0);
  assert.equal(g.cardReason,'awakening');assert.equal(g.slotRewards.remaining,2);game.selectCard(0);assert.equal(g.cardReason,'slot');assert.equal(g.slotRewards.shown,2);assert.equal(g.slotRewards.remaining,1);
 });
 check('simultaneous recipes resolve in a queue without extra player levels',()=>{
  const {game,g,p}=setup();g.weapons.bell={lv:7,up:[0,0,0],evo:null};g.weapons.star.lv=7;g.passives={lucky:5,leafguard:5};p.xp=0;
  assert(game.maybeCards());assert.equal(g.cards[0].weapon,'star');game.selectCard(0);assert.equal(g.cards[0].weapon,'bell');game.selectCard(0);assert.equal(game.screen,'playing');assert.equal(p.level,1);assert.equal(g.awakeningQueue.length,0);
 });
 check('stage-one and stage-two projectiles, HUD and reduced-motion art remain distinct and finite',()=>{
  for(const still of [false,true]){const {game,g,w,p,element,vectorCalls,drawCalls}=setup('star',true,still),e=game.spawn('armor',{x:p.x+3,y:p.y});e.hp=1e6;w.lv=7;game.syncBloomWeapons();game.fireWeapon('star');const first=g.shots[0];assert.equal(g.shots.length,3);assert.equal(first.chains,1);assert.equal(first.r,.33);first.trail=[{x:p.x,y:p.y}];vectorCalls.length=0;game.drawProjectile(first);assert(vectorCalls.some(c=>c.fill==='#f3ffe3'));game.updateHUD();assert(element('weapon-slots').innerHTML.includes('data-stage="1"'));assert(element('weapon-slots').innerHTML.includes('✧ 개화'));
   w.awakened='star-piercing';g.shots=[];game.fireWeapon('star');assert.equal(g.shots.length,4);assert(g.shots.every(s=>s.piercesAll&&s.chains===0&&s.r===.36));game.updateHUD();assert(element('weapon-slots').innerHTML.includes('data-stage="2"'));assert(element('pause-loadout').innerHTML.includes('✦ 각성'));for(const s of g.shots)game.drawProjectile(s);assert(drawCalls.every(c=>c.args.every(Number.isFinite)));
  }
 });
 check('all weapon HUDs have numbered stage badges and accessible names, then clear them next run',()=>{
  for(const id of Object.keys(createHarness().game.W)){
   const {game,g,w,recipe,element}=setup(id);game.updateHUD();assert(!element('weapon-slots').innerHTML.includes('weapon-tier-badge'));
   w.lv=7;game.updateHUD();let html=element('weapon-slots').innerHTML;assert(html.includes('weapon-tier-badge'));assert(html.includes('<b>1</b>'));assert(html.includes('1차 개화'));assert(!html.includes('<b>2</b>'));
   w.awakened=recipe.id;game.updateHUD();html=element('weapon-slots').innerHTML;assert(html.includes('<b>2</b>'));assert(html.includes('2차 각성'));assert(!html.includes('<b>1</b>'));assert(element('pause-loadout').innerHTML.includes('2차 · ✦ 각성'));
   game.menu();game.begin();game.updateHUD();assert(!element('weapon-slots').innerHTML.includes('weapon-tier-badge'));
  }
 });
 check('old ranking records keep their original meaning and new explicit stages persist',()=>{
  const {game}=setup();const old=game.normalizeRankLoadout({weapons:[{id:'star',level:7}]});assert(!('stage' in old.weapons[0]));const fresh=game.normalizeRankLoadout({weapons:[{id:'star',level:7,stage:1},{id:'bell',level:7,stage:2}]});assert.equal(fresh.weapons[0].stage,1);assert.equal(fresh.weapons[1].stage,2);
 });
 check('second-stage feather adds a bounded companion without weakening or redirecting its piercing main shot',()=>{
  const {game,g,w,p}=setup('feather');w.lv=7;w.awakened='feather-guided';
  const a=game.spawn('armor',{x:p.x+1,y:p.y}),b=game.spawn('armor',{x:p.x+2,y:p.y+.3});a.hp=b.hp=1e6;
  game.fireWeapon('feather');const main=g.shots[0],power=main.damage,originalTarget=main.target;g.shots=[main];main.x=a.x;main.y=a.y;main.vx=main.vy=0;
  game.updateShots(.001,false);assert.equal(main.damage,power);assert.equal(main.target,originalTarget);assert.equal(main.chains,0);
  const children=g.shots.filter(s=>s.sub);assert.equal(children.length,1);assert.equal(children[0].chains,0);assert.equal(children[0].damage,power*.40);
  children[0].life=0;game.updateShots(.001,false);assert(children[0].dead);assert(!children[0].returning);
 });
 check('slot view requires SPIN and confirmation, has bounded reels, and never auto-advances even after long waits',()=>{
  const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,dataset:{},attrs:{},classList:{remove(){},toggle(){}},setAttribute(k,v){this.attrs[k]=v;},focus(){}});return nodes.get(id);};
  const frames=new Map();let next=0,spins=0,settled=0,confirmed=0;const context={console,requestAnimationFrame:fn=>{frames.set(++next,fn);return next;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:()=>{throw Error('automatic slot advance timer');}};
  vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../../assets/slot-machine-v51815/view.js'),'utf8'),context);
  const motion=require('../../assets/slot-machine-v1/reel-motion.js');let view;const outcome={symbols:['seven','seven','seven']};view=context.TAILSPELL_SLOT_VIEW.create({document:{getElementById:get},motion,reduced:()=>false,onSpin:token=>{spins++;view.spin(token,outcome);},onSettled:token=>{settled++;view.reveal(token,{id:'jackpot',choices:3});},onContinue:()=>confirmed++});
  const tick=t=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(t));};
  view.prepare(5);tick(10000);assert.equal(spins,0);assert.equal(settled,0);get('loot-slot-spin').onclick();get('loot-slot-spin').onclick();assert.equal(spins,1);tick(0);tick(3000);assert.equal(settled,1);assert.equal(confirmed,0);tick(999999);assert.equal(confirmed,0);assert.equal(get('loot-slot-continue').textContent,'확인');get('loot-slot-continue').onclick();get('loot-slot-continue').onclick();assert.equal(confirmed,1);
  for(let i=0;i<3;i++){const t=get('loot-slot-track-'+i).attrs.transform;assert(t.endsWith('541)'));}view.cancel();tick(9999999);assert.equal(confirmed,1);
 });
 check('non-button keyboard input and held keys cannot dismiss the slot window',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../../game/runtime.js'),'utf8'),body=html.match(/\$\('slot-reward'\)\.addEventListener\('keydown',event=>\{([\s\S]*?)\n\}\);/)[1],handler=vm.runInNewContext('event=>{'+body+'}');
  for(const code of ['KeyW','Digit1','Escape','Enter','Space']){let prevented=false,stopped=false;handler({code,repeat:false,target:{closest:()=>null},preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});assert(prevented&&stopped,code);}
  let prevented=false;handler({code:'Enter',repeat:true,target:{closest:()=>({})},preventDefault(){prevented=true;},stopPropagation(){}});assert(prevented);
 });
 check('slot grants neither gold nor recovery before confirmation and cannot complete before SPIN',()=>{
  for(const id of ['gold','heal','jackpot']){const {game,g,p}=setup();p.hp=40;const item={kind:'slotMachine',x:p.x,y:p.y,r:.44,ttl:45,phase:0};g.loot.push(item);game.updateLoot(.01);const token=g.slotSpin.token;assert.equal(game.finishSlotMachine(token),false);assert.equal(game.continueSlotMachine(token),false);g.slotSpin.outcome=game.TAILSPELL_SLOT.outcomes.find(o=>o.id===id);assert(game.spinSlotMachine(token));assert.equal(game.spinSlotMachine(token),false);game.finishSlotMachine(token);assert.equal(p.hp,40);assert.equal(g.gold,0);assert.equal(g.slotRewards,null);game.continueSlotMachine(token);assert.equal(game.continueSlotMachine(token),false);if(id==='gold')assert.equal(g.gold,100);if(id==='heal')assert.equal(p.hp,100);if(id==='jackpot')assert.equal(game.screen,'cards');}
 });
 const failures=results.filter(r=>r.error);return {passed:results.length-failures.length,total:results.length,failures,detail:'15 immediate blooms and combination awakenings, jackpot-safe queue, stage colors/HUD/ranking, explicit SPIN/confirmation and held-key/reward guards'};
};
