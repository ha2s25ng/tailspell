const {createHarness}=require('./harness.cjs'),assert=require('node:assert/strict');
const {game:q,element}=createHarness(51839);
function report(){return element('weapon-report').innerHTML}
q.begin();q.finish(false);
assert(report().includes('0%')&&!/NaN|Infinity/.test(report()));
q.begin(1);
const g=q.g;g.weapons.seed={lv:1};g.weapons.bell={lv:1};
for(const id of ['seed','star','bell']){
 const e=q.spawn('green',{x:50,y:50});e.hp=10;
 q.deal(e,1000,id,{finalDamage:true});
}
g.totalKills++;q.finish(true);
assert.equal(g.totalDamage,30);
assert.equal((report().match(/1마리<\/span>/g)||[]).length,3);
assert(report().includes('무기 외 처치 1마리'));
assert.deepEqual([...report().matchAll(/<b>([\d.]+)%/g)].map(m=>+m[1]),[33.4,33.3,33.3]);
q.begin();q.g.metrics.weaponDamage={star:10,seed:90};q.finish(false);
assert(report().indexOf('90%')<report().indexOf('10%'));
assert(!report().includes('무기 외 처치'));
console.log('PASS actual hits, overkill, kills, zero damage, rounding, stage and survival reports');
