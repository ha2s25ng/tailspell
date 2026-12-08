// Existing purchases keep their costs; higher ranks form the long-term gold sink.
const TAILSPELL_PERMANENT=(()=>{
 'use strict';
 const limits=Object.freeze({attack:50,hp:50,speed:10,pickup:15,crit:10,tempo:10,guard:10,reroll:1});
 for(const [key,max] of Object.entries(limits)){
  const row=DATA.economy.upgrades[key],costs=DATA.economy.costs[key],oldLength=costs.length,last=costs.at(-1);row[2]=max;
  for(let lv=oldLength;lv<max;lv++){const step=lv-oldLength+1;costs.push(Math.round(last*(1+.16*step+.012*step*step)/10)*10);}
 }
 DATA.economy.upgrades.attack[1]='공격력 +2';
 DATA.economy.upgrades.tempo[1]='공격속도 +3%';
 return Object.freeze({limits,cost:(key,level)=>DATA.economy.costs[key]?.[level]??null});
})();
