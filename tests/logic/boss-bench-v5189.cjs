'use strict';
// Actual movement, projectiles and boss AI; no invulnerability or equipment bonuses.
// Fixed pick budgets isolate encounter tuning from random level-up choices. This is not a human playtest.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const repo=path.resolve(__dirname,'../..'),file=path.join(__dirname,'harness.cjs');
let source=fs.readFileSync(file,'utf8').replace('globalThis.__logicGame = {',`updateEncounters=dt=>{updateBossEncounter(dt);return true;};
globalThis.__logicGame = {bossPhase, bossPressure, difficulty,calcCamera,`);
if(process.argv.includes('--baseline')){
 const {execFileSync}=require('node:child_process');
 const original=name=>execFileSync('git',['show','89dae71:'+name],{cwd:repo,encoding:'utf8',maxBuffer:10e6});
 source=source.replace("fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')",JSON.stringify(original('index.html')))
  .replace("code = fs.readFileSync(absolute, 'utf8');","code = within.replaceAll('\\\\','/')==='assets/survival-v594/bosses.js'?"+JSON.stringify(original('assets/survival-v594/bosses.js'))+":fs.readFileSync(absolute,'utf8');");
}
const loader=new Module(file,module);loader.filename=file;loader.paths=Module._nodeModulePaths(path.dirname(file));loader._compile(source,file);
const {createHarness}=loader.exports,dt=1/60,rows=[];
function run(character,encounter,style){
 const {game}=createHarness(0x5189+encounter);if(character==='dori'){game.saved.gold=2000;game.selectCharacter('dori');}game.begin();
 const g=game.g,p=g.player,starter=character==='nemo'?'star':'cannon';
 g.map={landmarks:[]};g.treeDecor=[];
 const first=encounter===0;
 const loadout=style==='runner'?(first?{[starter]:4,moon:1}:{[starter]:7,moon:2}):(first?{[starter]:4,moon:2,cloud:2}:{[starter]:7,moon:3,cloud:3});
 const passives=style==='runner'?(first?{shoes:5,magnet:1}:{shoes:5,magnet:3,cloak:1}):(first?{magic:2,cloak:1}:{magic:3,cloak:2});
 g.weapons=Object.fromEntries(Object.entries(loadout).map(([id,lv])=>[id,{lv,up:[0,0,0],evo:null,clock:0}]));g.passives=passives;
 p.maxHp+=game.passiveValue('cloak');p.hp=p.maxHp;
 g.bossEncounters=encounter;const [,at]=game.nextBossEncounter();g.t=g.worldClock=at;game.updateBossEncounter(0);
 const boss=g.boss,initialHp=boss.maxHp;g.enemies=[boss];let time=0,maxShots=0,phase=0;const patterns=new Set();
 // Start in a reachable clearing rather than depending on a random edge spawn.
 const center=80;
 p.x=center;p.y=center;boss.x=center+7;boss.y=center;g.camera={x:p.x,y:p.y};
 for(let frame=0;frame<90/dt&&game.screen==='playing'&&!boss.dead;frame++){
  const t=frame*dt,dx=p.x-boss.x,dy=p.y-boss.y,L=Math.hypot(dx,dy)||1;
  let vx,vy;
  if(style==='runner'){
   const angle=Math.atan2(p.y-center,p.x-center)||0,radius=Math.hypot(p.x-center,p.y-center);
   vx=-Math.sin(angle)+(24-radius)*Math.cos(angle)*.5;vy=Math.cos(angle)+(24-radius)*Math.sin(angle)*.5;
  }else{
   // Orbit while holding firing distance, with a short local projectile dodge.
   vx=-dy/L+(4.8-L)*dx/L*.8;vy=dx/L+(4.8-L)*dy/L*.8;
   for(const s of g.enemyShots){
    const sx=p.x-s.x,sy=p.y-.1-s.y,v2=s.vx*s.vx+s.vy*s.vy;
    const ahead=Math.max(0,Math.min(.48,(sx*s.vx+sy*s.vy)/(v2||1)));
    const gap=Math.hypot(sx-s.vx*ahead,sy-s.vy*ahead);
    if(gap<.85&&Math.hypot(sx,sy)<3.8){const side=Math.sign(s.vx*sy-s.vy*sx)||1;vx+=-s.vy/Math.sqrt(v2)*side*2.4;vy+=s.vx/Math.sqrt(v2)*side*2.4;}
   }
   if(L<2.2){vx+=dx/L*3;vy+=dy/L*3;}
   if(boss.action?.type==='dash-warn'){
    const a=boss.action.aim,side=Math.sign(Math.cos(a)*dy-Math.sin(a)*dx)||1;
    vx=-Math.sin(a)*side*3;vy=Math.cos(a)*side*3;
   }
   const wish=Math.hypot(vx,vy)||1,pace=p.speed*(1+game.passiveValue('shoes'));
   let best=-Infinity,chosen=[vx,vy];
   for(let direction=0;direction<8;direction++){
    const a=direction*Math.PI/4,ux=Math.cos(a),uy=Math.sin(a);
    let score=(ux*vx+uy*vy)/wish;
    for(const s of g.enemyShots){
     const sx=s.x-p.x,sy=s.y-(p.y-.1);if(Math.hypot(sx,sy)>7)continue;
     const rx=s.vx-ux*pace,ry=s.vy-uy*pace;
     const ahead=Math.max(0,Math.min(.7,s.life,-(sx*rx+sy*ry)/(rx*rx+ry*ry||1)));
     const gap=Math.hypot(sx+rx*ahead,sy+ry*ahead);
     score-=25*Math.exp(-gap*gap/.40);
    }
    if(game.blockedByTree(p.x+ux*.8,p.y+uy*.8,p.r))score-=100;
    if(score>best){best=score;chosen=[ux,uy];}
   }
   [vx,vy]=chosen;
  }
  // Input direction with terrain lookahead, not direct coordinate movement.
  const norm=Math.hypot(vx,vy)||1;vx/=norm;vy/=norm;
  if(game.blockedByTree(p.x+vx*.8,p.y+vy*.8,p.r)){const ox=vx;vx=-vy;vy=ox;}
  game.keys.clear();if(vx>.3)game.keys.add('KeyD');if(vx<-.3)game.keys.add('KeyA');if(vy>.3)game.keys.add('KeyS');if(vy<-.3)game.keys.add('KeyW');
  if(boss.action)patterns.add(boss.action.kind||boss.action.type);
  phase=Math.max(phase,game.bossPhase(boss));maxShots=Math.max(maxShots,g.enemyShots.length);
  p.xp=0;g.freeCards=0;g.loot=[];g.particles=[];g.numbers=[];g.effects=[];
  g.camera=game.calcCamera();game.update(dt);time+=dt;
 }
 const row={character,encounter:encounter+1,style,picks:first?10:17,hp:initialHp,seconds:+time.toFixed(1),killed:!!boss.dead,playerHp:+p.hp.toFixed(1),bossRemaining:Math.round(boss.hp),hits:g.hitCount,hitReasons:g.hitReasons,phase,maxShots,patterns:[...patterns]};console.error(character,encounter+1,style,time.toFixed(1));return row;
}
for(const character of ['nemo','dori'])for(const encounter of [0,1])for(const style of ['combat','runner'])rows.push(run(character,encounter,style));
console.log(JSON.stringify({seed:'0x5189 + encounter',duration:90,terrain:'open clearing, boss only',fixedPickBudgets:[10,17],upgrades:0,costume:'default',rows},null,2));
