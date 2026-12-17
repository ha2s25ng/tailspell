'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),flight=require('../../assets/moth-motion-v51816/flight.js'),{createHarness}=require('./harness.cjs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
module.exports=()=>{
 const rows=[],check=(name,fn)=>{try{fn();rows.push({name});}catch(e){rows.push({name,error:e.stack});}};
 function setup(still=false){const h=createHarness(51816,true,still),{game}=h;game.begin();const g=game.g,p=g.player;g.map={landmarks:[]};g.treeDecor=[];g.enemies=[];g.bossEncounters=4;const [kind,t,def]=game.nextBossEncounter();g.t=g.worldClock=t;const b=game.spawn(kind,{x:p.x+4,y:p.y},def);g.boss=b;b.spawnedAt=t;b.specialClock=10;b.phase=0;g.spawnClock=-1e6;g.nextForestEvent=1e6;g.milestones={first:true,second:true,mastery:true};return {...h,g,p,b};}
 check('all 32 directional wing poses use body pivots with the audited source headings',()=>{
  const png=fs.readFileSync(path.join(__dirname,'../../assets/creature-storybook-v597/moonwing-queen.webp')),w=1+(png.readUInt32LE(21)&16383),h=1+((png.readUInt32LE(21)>>>14)&16383);assert.equal(w,887);assert.equal(h,1774);const tile=w/4;
  const {game,g,b,drawCalls,vectorCalls}=setup();
  for(const [row,direction] of flight.directions.entries())for(let cell=0;cell<4;cell++){
   b.mothDirection=direction;g.worldClock=(cell+.1)/(2.1*4);drawCalls.length=0;vectorCalls.length=0;game.drawEnemy(b);
   const call=drawCalls.find(c=>c.src.endsWith('creature-storybook-v597/moonwing-queen.webp'));assert(call);const [sx,sy,sw,sh,dx,dy,dw,dh]=call.args;
   const pose=flight.pose(b,g.worldClock,direction),at=vectorCalls.find(c=>c.kind==='translate');
   near(sx,cell*tile);near(sy,pose.row*tile);near(sw,tile);near(sh,tile);assert(sx+sw<=w&&sy+sh<=h);near(dw,dh);
   near(at.args[0],b.x);near(at.args[1],b.y+pose.bob);near(dx+pose.pivotX*dw,0);near(dy+pose.pivotY*dh,0);
   assert.equal(vectorCalls.some(c=>c.kind==='scale'&&c.args[0]===-1&&c.args[1]===1),pose.flipX);
  }
 });
 check('side flight faces forwards and up-right mirrors the matching up-left silhouette',()=>{
  const expected=[4,1,2,3,0,5,6,5];
  for(let i=0;i<8;i++){
   const e={phase:0,mothDirection:flight.directions[i]},p=flight.pose(e,.2);
   assert.equal(p.row,expected[i]);assert.equal(p.flipX,i===7);
  }
  const left=flight.pose({mothDirection:'up-left'},.2),right=flight.pose({mothDirection:'up-right'},.2);
  near(left.pivotX,right.pivotX);near(left.pivotY,right.pivotY);
 });
 check('warning, firing and charge poses preserve body size instead of crouching or pumping it',()=>{
  const {game,g,b,drawCalls,vectorCalls}=setup();b.mothDirection='down';
  for(const type of [null,'survival-warn','survival-fire','dash-warn','dash-run'])for(const t of [0,.06,.13,.24,.38]){
   b.action=type?{type,aim:Math.PI/2}:null;g.worldClock=t;drawCalls.length=0;vectorCalls.length=0;game.drawEnemy(b);const c=drawCalls.find(c=>c.src.endsWith('creature-storybook-v597/moonwing-queen.webp'));near(c.args[6],6.7);near(c.args[7],6.7);assert(!vectorCalls.some(c=>c.kind==='scale'&&Math.abs(c.args[1]-1)>.001));
  }
 });
 check('direction reversal turns through adjacent rows at both 30 and 120 Hz',()=>{
  for(const fps of [30,60,120]){const e={phase:0};flight.advance(e,1/fps,1/fps,0);assert.equal(e.mothDirection,'right');let last=e.mothHeading,prior=0;
   for(let i=0;i<fps;i++){flight.advance(e,1/fps,-1/fps,0);assert(Math.abs(wrap(e.mothHeading-last))<=5.2/fps+1e-9);const row=flight.directions.indexOf(e.mothDirection),jump=Math.min((row-prior+8)%8,(prior-row+8)%8);assert(jump<=1);prior=row;last=e.mothHeading;}
   assert.equal(e.mothDirection,'left');
  }
 });
 check('small boundary jitter does not alternate side art, and warnings face the charge before takeoff',()=>{
  const e={phase:0};flight.advance(e,1/60,.1,0);
  for(let i=0;i<90;i++){const a=(i%2?.58:.53)*Math.PI/4;flight.advance(e,1/60,Math.cos(a)*.02,Math.sin(a)*.02);assert.equal(e.mothDirection,'right');}
  e.action={type:'dash-warn',aim:Math.PI};for(let i=0;i<36;i++)flight.advance(e,1/60,0,0);assert.equal(e.mothDirection,'left');e.action.type='dash-run';flight.advance(e,1/60,-.2,0);near(Math.abs(e.mothHeading),Math.PI);
 });
 check('flapping continues while hovering, keeps a two-beat cadence, and reduced motion stays still',()=>{
  const e={phase:0,mothDirection:'down',mothBank:.02},cells=new Set();for(let i=0;i<60;i++)cells.add(flight.pose(e,i/120).cell);assert.equal(cells.size,4);near(flight.pose(e,0).bob,-.16);
  const p=flight.pose(e,.1,'down',true);for(const t of [0,1,12,1000])assert.deepEqual(flight.pose(e,t,'down',true),p);assert.equal(p.lean,0);assert.equal(p.cell,0);
 });
 check('actual engine updates the moth facing without altering its pursuit speed or collision size',()=>{
  const {game,g,b}=setup(),before={x:b.x,y:b.y,r:b.r,hp:b.hp,speed:b.speed};game.update(1/60);assert(Number.isFinite(b.mothHeading));assert.equal(b.mothDirection,'left');near(Math.hypot(b.x-before.x,b.y-before.y),b.speed/60);assert.equal(b.r,before.r);assert.equal(b.hp,before.hp);assert.equal(b.speed,before.speed);
  const e={x:8,y:4,r:1.52,hp:100,speed:1.2};flight.advance(e,.1,-.1,0);assert.deepEqual([e.x,e.y,e.r,e.hp,e.speed],[8,4,1.52,100,1.2]);
 });
 const failures=rows.filter(r=>r.error);return {passed:rows.length-failures.length,total:rows.length,failures,detail:'32 directional wing poses, audited heading mapping, fixed body pivots and size, smooth eight-way turning, charge facing, idle flight and reduced motion without combat stat changes'};
};
if(require.main===module){const r=module.exports();console.log(JSON.stringify(r,null,2));process.exitCode=r.failures.length?1:0;}
