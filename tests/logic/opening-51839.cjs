'use strict';
const assert=require('node:assert/strict');
const {createHarness}=require('./harness.cjs');
const {game:q}=createHarness(51839);
q.begin();
const g=q.g;
g.map={landmarks:[]};g.treeDecor=[];g.camera={x:80,y:80};
Object.assign(g.player,g.camera);
const expected=[[2,1,20],[2,2,36],[3,4,50],[3,6,60],[4,6,66],[4,7,72]];
for(const [i,[base,kinds,cap]] of expected.entries()){
 const from=i*30,counts=[],intervals=[],health=[],greens=[];
 for(let t=from;t<from+30;t+=.5){
  g.t=t;
  const row=q.spawnRow(),weights=q.waveWeights(row[5]);
  assert.equal(row[3],base);assert.equal(row[4],cap);
  if(t===from)assert.equal(Object.keys(weights).length,kinds);
  if(t<30)assert.deepEqual(Object.keys(weights),['green']);
  if(t>=60&&t<90)assert.equal(!!weights.spark,t>=75);
  const pace=q.wavePace();
  intervals.push(row[2]*pace.interval*.88/1.08/(1+t/6000));
  g.enemies=[];q.spawnGroup();
  assert(g.enemies.every(e=>weights[e.kind]>0));
  counts.push(g.enemies.length);
  for(const kind of Object.keys(weights)){
   const hp=q.spawn(kind,{x:30,y:30}).hp;
   health.push(hp);if(kind==='green')greens.push(hp);
  }
 }
 const range=(xs,digits=0)=>[Math.min(...xs),Math.max(...xs)].map(x=>x.toFixed(digits)).join('-');
 console.log(from,range(counts),range(health),range(greens),range(intervals,2));
}
g.t=0;g.enemies=[];
for(let n=0;n<24;n++)q.spawnGroup();
assert.equal(g.enemies.length,20);
for(const t of [150,179.99,180,209,210,350,900,1500]){
 g.t=t;assert.equal(q.spawnRow(),q.DATA.spawns.find(r=>r[0]<=t&&r[1]>t)||q.DATA.spawns.at(-1));
}
q.begin(1);
for(const t of [0,30,60,120,179]){
 q.g.t=t;assert.equal(q.spawnRow(),q.DATA.spawns.find(r=>r[0]<=t*1.24&&r[1]>t*1.24));
}
console.log('PASS opening roster, packs, HP, cap, campaign isolation and original late waves');
// Exercise the real 60 Hz clock. Remove each wave so living caps and AI do
// not bias the production schedule. Forest special events are tested separately.
{
 const {game:q}=createHarness(51839);
 q.begin();const g=q.g;g.nextForestEvent=Infinity;g.player.invuln=1e5;g.weapons.star.clock=1e6;
 const rows=Array.from({length:6},()=>({waves:0,count:0}));
 for(let i=0;i<10799;i++){
  const idx=g.waveIndex;q.update(1/60);
  if(idx===g.waveIndex)continue;
  const row=rows[Math.floor(g.t/30)];
  row.waves++;row.count+=g.enemies.length;g.enemies=[];
 }
 assert(rows[0].count<rows[2].count&&rows[3].count<rows[4].count);
 console.log('60 Hz baseline',rows);
}
